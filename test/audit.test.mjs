import test from 'node:test'
import assert from 'node:assert/strict'
import { audit, replay, LOAD, validate } from '../src/audit.mjs'
import { mail, scenarios } from '../src/mail.mjs'

for (const scenario of scenarios) {
  test('Midnight Mail / ' + scenario.label, () => {
    const model = mail(scenario.key)
    const r = audit(model, scenario)
    assert.equal(r.code, scenario.code)
    if (r.verdict === 'FAIL') {
      const rows = replay(model, r.tape)
      assert.ok(r.shortest)
      assert.ok(rows.slice(0, -1).every(row => !row.difference))
      assert.equal(rows.at(-1).difference, r.difference)
      assert.deepEqual([rows.at(-1).before.id, rows.at(-1).after.id], r.states)
    }
  })
}
test('the two runs agree until the exact last input', () => {
  const model = mail('lost')
  const r = audit(model)
  assert.deepEqual(r.tape, ['stamp', 'ride', LOAD, 'ride', 'ride', 'deliver'])
  const { before, after } = replay(model, r.tape).at(-1)
  assert.deepEqual([before.view, after.view], ['Delivered', 'Refused'])
})
test('one round trip is insufficient', () => {
  const model = mail('again')
  assert.equal(audit(model, { mode: 'single' }).verdict, 'PASS')
  assert.deepEqual(audit(model).tape, ['stamp', 'ride', LOAD, LOAD, 'ride', 'ride', 'deliver'])
})
test('different state IDs can have the same future, including in a cycle', () => {
  const m = { start: 'a', actions: ['tick'], states: {
    a: { view: 'sun', next: ['a'], restore: 'b' }, b: { view: 'sun', next: ['b'], restore: 'a' }
  } }
  assert.equal(audit(m).verdict, 'PASS')
  m.states.b.restore = null
  assert.equal(audit(m).code, 'controls')
})
test('shorter full tape beats checking the first checkpoint in isolation', () => {
  const m = { start: 'a', actions: ['tick'], states: {
    a: { view: 'sun', next: ['b'], restore: 'x' },
    b: { view: 'sun', next: ['c'], restore: 'c' },
    c: { view: 'moon', next: [null], restore: null },
    x: { view: 'sun', next: ['y'], restore: 'x' },
    y: { view: 'sun', next: ['y'], restore: 'y' }
  } }
  assert.deepEqual(audit(m).tape, ['tick', LOAD])
})
test('an unreachable booth cannot earn a pass', () => {
  const m = mail('closed')
  m.states.bonus = { view: 'shine', next: [null, null, null], restore: 'bonus' }
  assert.equal(audit(m).code, 'absent')
})
test('cap, syntax and invalid replay produce no spurious assurance', () => {
  const m = mail('fixed')
  assert.equal(audit(m, { budget: 1 }).verdict, 'UNKNOWN')
  assert.throws(() => audit(m, { mode: 'none' }))
  assert.throws(() => audit(m, { budget: 0 }))
  assert.throws(() => replay(m, [LOAD]))
  assert.throws(() => replay(m, ['sleep']))
  for (const start of ['toString', 'missing', ['m0000']]) assert.throws(() => validate({ ...m, start }))
  for (const actions of [['one', 'one'], ['/', 'a'], [LOAD]]) assert.throws(() => validate({ ...m, actions }))
  for (const change of [{ restore: 'none' }, { next: [null] }, { next: [null, 'b', null] }, { view: 2 }]) {
    assert.throws(() => validate({ ...m, states: { ...m.states, [m.start]: { ...m.states[m.start], ...change } } }))
  }
})

// Independent fixed point: label states by observable features, then split
// any class whose same-input successors belong to different classes.
function reference(model, mode) {
  const { start, states } = model
  const ids = Object.keys(states)
  const reachable = new Set([start])
  for (const x of reachable) {
    const moves = [...states[x].next]
    if (mode === 'repeated') moves.push(states[x].restore)
    for (const y of moves) if (y !== null) reachable.add(y)
  }
  let cls = Object.fromEntries(ids.map(x => [x, 0]))
  for (let k = 0; k < ids.length; k++) {
    const labels = new Map(), next = {}
    for (const x of ids) {
      const s = states[x]
      const label = JSON.stringify([s.view, s.restore !== null, s.next.map(y => y === null ? -1 : cls[y])])
      if (!labels.has(label)) labels.set(label, labels.size)
      next[x] = labels.get(label)
    }
    cls = next
  }
  const booths = [...reachable].filter(x => states[x].restore !== null)
  if (!booths.length) return 'UNKNOWN'
  return booths.every(x => cls[x] === cls[states[x].restore]) ? 'PASS' : 'FAIL'
}
test('all 2,916 labelled two-state, two-input tables, in both modes', () => {
  let count = 0, fail = 0
  for (let n = 0; n < 4 * 3 ** 6; n++) {
    let q = n
    const take = base => { const v = q % base; q = Math.floor(q / base); return v }
    const view = () => String(take(2))
    const target = () => [null, 'a', 'b'][take(3)]
    const state = () => ({ view: view(), next: [target(), target()], restore: target() })
    const model = { start: 'a', actions: ['L', 'R'], states: { a: state(), b: state() } }
    for (const mode of ['single', 'repeated']) {
      const r = audit(model, { mode })
      assert.equal(r.verdict, reference(model, mode), JSON.stringify({ model, mode }))
      if (r.verdict === 'FAIL') {
        const rows = replay(model, r.tape)
        assert.ok(rows.slice(0, -1).every(row => !row.difference))
        assert.ok(rows.at(-1).difference)
        fail++
      }
      count++
    }
  }
  assert.equal(count, 5832)
  assert.ok(fail > 1000)
})
test('larger random tables also agree with the partition oracle', () => {
  let seed = 187
  const take = n => { seed = Math.imul(seed, 1664525) + 1013904223 >>> 0; return Math.floor(n * seed / 2 ** 32) }
  for (let trial = 0; trial < 400; trial++) {
    const ids = Array.from({ length: 3 + take(12) }, (_, i) => 's' + i)
    const target = () => ids[take(ids.length + 1)] ?? null
    const states = {}
    for (const x of ids) states[x] = { view: String(take(2)), next: [target(), target()], restore: target() }
    const m = { start: ids[0], actions: ['X', 'Y'], states }
    for (const mode of ['single', 'repeated']) assert.equal(audit(m, { mode }).verdict, reference(m, mode))
  }
})
