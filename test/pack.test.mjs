import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { root, frozen, card, json } from '../scripts/tooling.mjs'
import { checkBinding } from '../scripts/lookup.mjs'
import { mail, scenarios } from '../src/mail.mjs'
import { audit } from '../src/audit.mjs'
import { follow } from '../src/probe.mjs'

const pin = json(join(frozen, 'pin.json'))
function fixture(code, file) { return json(join(frozen, code, file + '.json')) }

test('recorded notes reproduce every diagnosis and each follow-up', () => {
  for (const s of scenarios) {
    const record = fixture(s.code, 'diagnosis')
    const model = mail(s.key)
    const report = audit(model, s)
    assert.deepEqual(report, record.report)
    assert.deepEqual(follow(model, report, card(report.code)), record.probe)
    checkBinding(fixture(s.code, 'receipt'), pin, record)
  }
})
test('a valid receipt for another symptom is inadmissible', () => {
  const ref = fixture('delayed', 'diagnosis')
  assert.throws(() => checkBinding(fixture('repeat', 'receipt'), pin, ref))
  const m = mail('lost'), r = audit(m)
  assert.throws(() => follow(m, r, card('equivalent')))
  assert.throws(() => follow(m, r, '{"rule":"delayed","probe":"unknown"}'))
})
test('same clipped lookup, opposite outcomes after expanding the search', () => {
  const d = fixture('budget', 'diagnosis')
  assert.equal(d.report.verdict, 'UNKNOWN')
  assert.equal(d.probe.retry.verdict, 'PASS')
  const other = mail('lost')
  const partial = audit(other, { budget: 5 })
  assert.deepEqual(partial, d.report)
  const probe = follow(other, partial, card('budget'))
  assert.equal(probe.retry.verdict, 'FAIL')
  assert.equal(probe.retry.code, 'delayed')
})
test('saved tables reproduce the actual serializer transitions', () => {
  for (const key of ['lost', 'fixed', 'again']) assert.deepEqual(
    json(join(root, 'examples', key + '.json')), mail(key))
})
function run(...args) {
  return spawnSync(process.execPath, ['scripts/audit.mjs', ...args, '--gate'], {
    cwd: root, encoding: 'utf8', timeout: 5000, windowsHide: true
  })
}
test('CLI handles CI gates, traces and invalid invocations', () => {
  assert.equal(run('examples/again.json', '--single').status, 0)
  const result = run('examples/again.json', '--trace')
  assert.equal(result.status, 1)
  assert.equal(JSON.parse(result.stdout).rows.at(-1).after.view, 'Refused')
  assert.equal(run('fixed').status, 0)
  assert.equal(run('closed').status, 2)
  assert.equal(run('lost', '--budget=5').status, 2)
  assert.notEqual(run('fixed', '--typo').status, 0)
})
test('example lab contains current checker, drill and receipt data', () => {
  const run = spawnSync(process.execPath, ['scripts/lab.mjs', '--check'], { cwd: root, encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
})
