import { join } from 'node:path'
import { statSync } from 'node:fs'
import { audit, replay } from '../src/audit.mjs'
import { mail, scenarios } from '../src/mail.mjs'
import { sandbox, withReader, frozen, json } from './tooling.mjs'
import { lookup, checkBinding } from './lookup.mjs'

const opts = process.argv.slice(2)
const args = opts.filter(x => !x.startsWith('--'))
const flags = opts.filter(x => x.startsWith('--'))
if (args.length > 1 || flags.filter(x => x.startsWith('--budget=')).length > 1 ||
    flags.some(x => !['--single', '--trace', '--knolo', '--gate'].includes(x) && !/^--budget=[1-9]\d*$/.test(x))) {
  throw Error('Expected [sample|file.json] [--single] [--trace] [--budget=N] [--knolo] [--gate]')
}
const arg = args[0] ?? 'lost'
const sample = scenarios.find(s => s.key === arg)
if (!sample && statSync(arg).size > 4 * 1024 * 1024) throw Error('Tables are limited to 4 MiB')
const model = sample ? mail(arg) : json(arg)
const budget = opts.find(x => x.startsWith('--budget='))?.slice(9)
const report = audit(model, {
  mode: opts.includes('--single') ? 'single' : 'repeated',
  budget: budget === undefined ? sample?.budget : Number(budget)
})
const result = { report }
if (report.tape && opts.includes('--trace')) result.rows = replay(model, report.tape)
if (opts.includes('--knolo')) {
  const box = sandbox()
  try {
    box.mount(frozen)
    const pin = json(join(frozen, 'pin.json'))
    const ref = await withReader(box, call => lookup(call, pin, model, report))
    const receipt = join(frozen, report.code, 'receipt.json')
    checkBinding(json(receipt), pin, ref)
    const image = join(frozen, 'mail.v5')
    const verified = JSON.parse(box.cli('receipt', 'verify', receipt, '--pack', image))
    if (!verified.ok || verified.decision !== 'allow') throw Error('Verification failed')
    const citation = JSON.parse(box.cli('receipt', 'cite', receipt, '--pack', image))
    result.guidance = { note: ref.body, followUp: ref.probe, objectId: ref.objectId,
      referenceReceipt: verified.receiptId, citation }
  } finally { box.dispose() }
}
console.log(JSON.stringify(result, null, 2))
if (opts.includes('--gate')) process.exitCode = { PASS: 0, FAIL: 1, UNKNOWN: 2 }[report.verdict]
