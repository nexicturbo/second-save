const by = id => document.getElementById(id)
const say = (id, value) => { by(id).textContent = value }
const names = { stamp: 'Stamp', ride: 'Ride', deliver: 'Deliver', [LOAD]: 'Reload', start: 'Start' }
const summaries = {
  delayed: 'The order disappears in transit.', repeat: 'Only the second reload breaks delivery.',
  equivalent: 'All reachable saves preserve play.', controls: 'The throttle stops working.',
  screen: 'The restored train arrives one stop ahead.', absent: 'There is no open save booth.',
  budget: 'The search stops before a verdict.'
}
let active, rows, report, at, timer, pivot
for (const s of scenarios) by('build').add(new Option(s.label, s.key))
function select(key, keep = false) {
  stop()
  const old = at
  by('build').value = key
  active = scenarios.find(s => s.key === key)
  const model = mail(key)
  report = audit(model, active)
  const proof = evidence[report.code]
  const sample = ['stamp', 'ride', ...(key === 'closed' ? [] : [LOAD]), 'ride', 'ride', 'deliver']
  // Never use an unexamined continuation to imply a successful search.
  const tape = report.tape ?? (key === 'shallow' ? sample.slice(0, 3) : sample)
  rows = replay(model, tape)
  pivot = tape.lastIndexOf(LOAD) < 0 ? -1 : tape.lastIndexOf(LOAD) + 1
  at = keep ? Math.min(old, rows.length - 1) : rows.length - 1
  say('verdict', report.verdict)
  by('verdict').className = report.verdict
  say('summary', summaries[report.code])
  say('count', report.explored + ' nodes')
  say('tag', report.code)
  const [heading, , diagnosis, advice] = proof.note.split('\n\n')
  say('title', heading.slice(2))
  say('diagnosis', diagnosis)
  say('advice', advice)
  say('topic', proof.query)
  say('receipt', JSON.stringify({ recorded: proof.verify, citation: proof.cite,
    localReport: report, localProbe: follow(model, report, proof.note) }, null, 2))
  by('tape').replaceChildren(...rows.map((row,i) => {
    const b = document.createElement('button')
    b.textContent = i + ' ' + names[row.input]
    b.className = i === pivot ? 'pivot' : ''
    b.onclick = () => { stop(); at = i; draw() }
    return b
  }))
  say('repair', key === 'fixed' ? 'Break save ↗' : 'Try repair ↗')
  draw()
}
function stripe(state, label, subtitle) {
  const moves = state.inputs.map(k => names[k]).concat(state.saves ? ['Save'] : [])
  const view = state.view
  return '<div class="ride"><div class="stamp"><small>' + subtitle + '</small><b>'+label+'</b></div>' +
    panorama(view) + '<div class="stats" data-status="' + view.toLowerCase() + '"><b>' + view +
    '</b><small>' + (moves.join(' / ') || 'No inputs') + '</small></div></div>'
}
function draw() {
  const row = rows[at], split = pivot !== -1 && at >= pivot
  by('tracks').innerHTML = stripe(row.before, 'Original', 'TRAIN 01') +
    stripe(row.after, split ? 'Reloaded' : 'Copy', 'TRAIN 02')
  say('step', at + ' / ' + (rows.length - 1))
  by('back').disabled = at === 0
  by('next').disabled = at === rows.length - 1
  Array.from(by('tape').children).forEach((b,i) => b.setAttribute('aria-pressed', String(at === i)))
  let info = 'Both trains show ' + row.before.view + ' and offer the same controls.'
  if (row.difference === 'screen') info = 'The first train shows ' + row.before.view + '. The second shows ' + row.after.view + '.'
  if (row.difference === 'controls') info = 'Both show Pine. Only the first train can ride.'
  if (row.input === LOAD && !row.difference) info = split
    ? 'Only the lower train reloads. The screen and controls still match.'
    : 'Both trains reload once before the test. They still match.'
  if (report.code === 'budget') info += ' The search cap leaves later moves unchecked.'
  if (report.code === 'absent') info += ' Neither train can save anywhere.'
  say('change', 'Step ' + at + ' · ' + names[row.input] + '. ' + info)
}
function stop() { clearInterval(timer); timer = undefined; say('play', 'Replay') }
by('build').onchange = e => select(e.target.value)
by('back').onclick = () => { stop(); if (at > 0) { at--; draw() } }
by('next').onclick = () => { stop(); if (at < rows.length - 1) { at++; draw() } }
by('repair').onclick = () => select(active.key === 'fixed' ? 'lost' : 'fixed', at === rows.length - 1 && rows.length === 7)
by('play').onclick = () => {
  if (timer) { stop(); say('play', 'Continue'); return }
  if (at === rows.length - 1) at = 0
  draw()
  say('play', 'Pause')
  timer = setInterval(() => {
    at++
    draw()
    if (at === rows.length - 1) stop()
  }, 1100)
}
select('lost')
