import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { mail, scenarios } from '../src/mail.mjs'
import { audit } from '../src/audit.mjs'
import { sandbox, withReader, frozen, json, write, codes } from './tooling.mjs'
import { lookup, checkBinding } from './lookup.mjs'

const task = process.argv[2]
assert.ok(['build', 'check', 'replay', 'record'].includes(task))
const record = task === 'record'
if (record) assert.ok(!existsSync(frozen), 'Move the previous snapshot before recording a new one')
const box = sandbox()
try {
  const fresh = join(box.home, 'build')
  if (task === 'build' || record || task === 'replay') {
    box.build(record ? frozen : fresh)
    if (!record) {
      for (const name of ['mail.v5', 'pin.json', 'policy.json']) {
        assert.ok(readFileSync(join(fresh, name)).equals(readFileSync(join(frozen, name))),
          'Rebuild differs from ' + name)
      }
      console.log('Rebuilt from seven notes. Image, pin and policy are identical.')
    }
  }
  const dir = task === 'replay' ? fresh : frozen
  const pin = json(join(dir, 'pin.json'))
  const image = join(dir, 'mail.v5')
  box.cli('verify', image)
  console.log(pin)
  if (task !== 'build') {
    box.mount(dir)
    assert.deepEqual(scenarios.map(s => s.code).sort(), [...codes].sort())
    await withReader(box, async call => {
      for (const s of scenarios) {
        const model = mail(s.key), report = audit(model, s)
        assert.equal(report.code, s.code)
        const ref = await lookup(call, pin, model, report)
        const at = name => join(frozen, s.code, name + '.json')
        const metadata = { sample: s.key, query: ref.query, objectId: ref.objectId, report, probe: ref.probe }
        function capture(name, value) {
          if (record) write(at(name), value)
          assert.deepEqual(json(at(name)), value, 'Stale ' + s.code + '/' + name)
        }
        if (record) mkdirSync(join(frozen, s.code))
        capture('diagnosis', metadata)
        const original = at('receipt')
        const live = record ? original : join(box.home, s.code + '-new.json')
        if (record || task === 'replay') {
          box.cli('receipt', 'export', ref.receiptId, '--config', box.config, '--out', live, '--redact')
        }
        for (const file of task === 'replay' ? [original, live] : [original]) {
          const bundle = json(file)
          checkBinding(bundle, pin, ref)
          const run = cmd => JSON.parse(box.cli('receipt', cmd, file, '--pack', image))
          const verify = run('verify'), cite = run('cite')
          assert.equal(verify.ok, true)
          assert.equal(verify.receiptId, bundle.receipt.receiptId)
          assert.equal(verify.decision, 'allow')
          assert.equal(verify.redactedCaller, true)
          assert.equal(cite.pack.stateRoot, pin.stateRoot)
          if (file === original) {
            capture('verify', verify)
            capture('cite', cite)
          } else assert.equal(verify.receiptId, ref.receiptId)
        }
        console.log(s.code.padEnd(12), report.verdict.padEnd(7), ref.probe.probe, 'verified')
      }
    })
  }
} finally { box.dispose() }
