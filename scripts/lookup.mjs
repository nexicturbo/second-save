import assert from 'node:assert/strict'
import { card } from './tooling.mjs'
import { topics } from '../src/topics.mjs'
import { follow } from '../src/probe.mjs'

// Only public topic names enter the search, never the user's model or tape.
export async function lookup(call, pin, model, report) {
  const query = topics[report.code]
  assert.equal(typeof query, 'string')
  const { hits } = await call('knolo_search', { query, limit: 1 })
  assert.equal(hits.length, 1, 'No diagnostic card found')
  const { imageId, objectId, stateRoot, receiptId } = hits[0]
  assert.equal(imageId, 'mail')
  assert.equal(stateRoot, pin.stateRoot)
  const result = await call('knolo_get', { imageId, objectId, stateRoot })
  assert.equal(result.stateRoot, stateRoot)
  assert.equal(result.objectId, objectId)
  const body = result.content.slice(result.content.indexOf('\n\n') + 2)
  assert.equal(body, card(report.code).trimEnd(), 'Wrong or stale card')
  const probe = follow(model, report, body)
  return { receiptId, objectId, query, probe, body }
}
export function checkBinding(bundle, pin, ref) {
  assert.equal(bundle.pack.byteSha256, pin.sha256)
  assert.equal(bundle.pack.stateRoot, pin.stateRoot)
  assert.equal(bundle.redacted.caller, true)
  const r = bundle.receipt
  assert.equal(r.imageId, 'mail')
  assert.equal(r.query, ref.query)
  assert.equal(r.authorization.decision, 'allow')
  assert.equal(r.queryResult.plan.textQuery.mode, 'all')
  assert.deepEqual(r.queryResult.plan.textQuery.terms.map(t => t.text), ref.query.split(' '))
  for (const list of [r.returned, r.queryResult.hits, r.authorization.allowedHits]) {
    assert.deepEqual(list.map(h => h.objectId), [ref.objectId])
  }
}
