// Total deterministic transitions over enabled actions. null means unavailable.
// The literal @load marks a complete write, teardown and cold read of one slot.
export const LOAD = '@load'
const idPattern = /^[a-zA-Z0-9_.-]{1,64}$/
function expect(ok, message) {
  if (!ok) throw new TypeError(message)
}
function record(x) {
  return x !== null && typeof x === 'object' && !Array.isArray(x)
}
export function validate(model) {
  expect(record(model) && record(model.states), 'Expected a finite states object')
  const { states, start, actions } = model
  const names = Object.keys(states)
  expect(names.length > 0 && names.length <= 4096, 'Expected 1..4096 states')
  expect(Array.isArray(actions) && actions.length <= 32 &&
    actions.length === new Set(actions).size, 'Expected 0..32 distinct input names')
  for (const a of actions) expect(typeof a === 'string' && idPattern.test(a), 'Invalid input name')
  const target = x => typeof x === 'string' && Object.hasOwn(states, x)
  expect(target(start), 'Unknown start')
  for (const name of names) {
    const s = states[name]
    expect(idPattern.test(name) && record(s), 'Invalid state')
    expect(typeof s.view === 'string' && s.view.length <= 4096, 'Expected short view label at ' + name)
    expect(Array.isArray(s.next) && s.next.length === actions.length, 'Wrong action width at ' + name)
    for (const next of s.next) expect(next === null || target(next), 'Unknown transition at ' + name)
    expect(s.restore === null || target(s.restore), 'Unknown restore target at ' + name)
  }
  return model
}

function observe({ states, actions }, id) {
  const s = states[id]
  return { id, view: s.view, inputs: actions.filter((_, i) => s.next[i] !== null), saves: s.restore !== null }
}
function difference(l, r) {
  if (l.view !== r.view) return 'screen'
  if (l.saves !== r.saves || l.inputs.join('/') !== r.inputs.join('/')) return 'controls'
  return null
}
export function replay(model, tape) {
  validate(model)
  let left = model.start, right = left
  const pivot = tape.lastIndexOf(LOAD)
  const rows = []
  const add = input => {
    const before = observe(model, left), after = observe(model, right)
    rows.push({ input, before, after, difference: difference(before, after) })
  }
  add('start')
  for (const [i, input] of tape.entries()) {
    const s = model.states[left], t = model.states[right]
    if (input === LOAD) {
      // The last @load is the experiment. Earlier loads prepare both copies.
      if (i !== pivot) left = s.restore
      right = t.restore
    } else {
      const index = model.actions.indexOf(input)
      expect(index >= 0, 'Unknown input')
      left = s.next[index]
      right = t.next[index]
    }
    expect(left !== null && right !== null, 'Unavailable input')
    add(input)
  }
  return rows
}

function unwind(node) {
  const tape = []
  for (; node.parent; node = node.parent) tape.push(node.via)
  return tape.reverse()
}

// One unweighted graph, two phases. Reach a checkpoint, then search
// ordered pairs for a distinguishing input suffix. The first failure
// minimizes total inputs including earlier reloads and the final fork.
export function audit(model, { mode = 'repeated', budget = 50000 } = {}) {
  validate(model)
  expect(['single', 'repeated'].includes(mode), 'Invalid mode')
  expect(Number.isInteger(budget) && budget >= 1 && budget <= 100000, 'Invalid node budget')
  const { start, actions, states } = model
  const queue = [], seen = new Set()
  let checkpoints = 0, checked = 0, clipped = false
  function push(l, r, parent, via) {
    const key = r === null ? l : l + '/' + r
    if (seen.has(key)) return
    if (seen.size >= budget) { clipped = true; return }
    seen.add(key)
    queue.push({ l, r, parent, via })
  }
  function result(verdict, code, fields = {}) {
    return { verdict, code, mode, budget, explored: checked, checkpoints, ...fields }
  }
  push(start, null, null, null)
  for (const node of queue) {
    checked++
    const { l, r } = node, s = states[l]
    if (r === null) {
      if (s.restore !== null) {
        checkpoints++
        push(l, s.restore, node, LOAD)
        if (mode === 'repeated') push(s.restore, null, node, LOAD)
      }
      s.next.forEach((next, i) => {
        if (next !== null) push(next, null, node, actions[i])
      })
      continue
    }
    if (l === r) continue // Same deterministic state implies identical continuations.
    const what = difference(observe(model, l), observe(model, r))
    if (what) {
      const tape = unwind(node), cut = tape.lastIndexOf(LOAD)
      const code = cut !== tape.indexOf(LOAD) ? 'repeat'
        : cut < tape.length - 1 ? 'delayed' : what
      return result('FAIL', code, { tape, cut, difference: what, shortest: !clipped,
        states: [l, r] })
    }
    s.next.forEach((next, i) => {
      if (next !== null) push(next, states[r].next[i], node, actions[i])
    })
  }
  if (clipped) return result('UNKNOWN', 'budget')
  if (checkpoints === 0) return result('UNKNOWN', 'absent')
  return result('PASS', 'equivalent')
}
