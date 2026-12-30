import { audit, replay, LOAD } from './audit.mjs'

// Only this fixed vocabulary is supported. The retrieved note is data.
function choices(o) { return o.saves ? [...o.inputs, LOAD] : o.inputs }
export function follow(model, report, note) {
  const literal = note.trim().split('\n').at(-1)
  const { rule, probe } = JSON.parse(literal)
  if (rule !== report.code) throw Error('Wrong rule for this report')
  const rows = report.tape ? replay(model, report.tape) : []
  const last = rows.at(-1)
  switch (probe) {
    case 'before-last':
      if (!last?.difference || rows.at(-2)?.difference || report.cut >= report.tape.length - 1) break
      return { probe, equalUntil: rows.at(-2).before.view, firstSplit: last }
    case 'input-delta': {
      if (last?.difference !== 'controls') break
      const a = choices(last.before), b = choices(last.after)
      return { probe, lost: a.filter(x => !b.includes(x)), gained: b.filter(x => !a.includes(x)) }
    }
    case 'same-tick':
      if (last?.difference !== 'screen' || last.input !== LOAD) break
      return { probe, expected: last.before.view, actual: last.after.view }
    case 'single-control': {
      if (report.cut === report.tape.indexOf(LOAD)) break
      const control = audit(model, { mode: 'single', budget: report.budget })
      return { probe, control }
    }
    case 'coverage':
      if (report.verdict !== 'UNKNOWN' || report.checkpoints) break
      return { probe, declared: Object.values(model.states).filter(s => s.restore !== null).length,
        reached: report.checkpoints }
    case 'scope':
      if (report.verdict !== 'PASS' || !report.checkpoints) break
      return { probe, checkpoints: report.checkpoints, mode: report.mode,
        observed: ['view', 'enabled inputs', 'save availability'] }
    case 'raise-cap': {
      if (report.verdict !== 'UNKNOWN' || report.explored < report.budget) break
      const budget = Math.min(report.budget * 10, 100000)
      return { probe, retry: budget > report.budget ? audit(model, { mode: report.mode, budget }) : null }
    }
  }
  throw Error('Unknown or inapplicable probe')
}
