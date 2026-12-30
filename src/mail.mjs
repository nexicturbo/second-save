// Small complete game. Every checkpoint is a real JSON round trip.
// A paper dispatch order is shown at Mill, stowed in transit and
// inspected at the final station. Only Pine has a save booth.
export const scenarios = [
  { key: 'lost', label: 'Lost order', code: 'delayed' },
  { key: 'fixed', label: 'Repair', code: 'equivalent' },
  { key: 'again', label: 'Second load', code: 'repeat' },
  { key: 'place', label: 'Wrong stop', code: 'screen' },
  { key: 'button', label: 'No throttle', code: 'controls' },
  { key: 'closed', label: 'Booth shut', code: 'absent' },
  { key: 'shallow', label: 'Small budget', code: 'budget', budget: 5 }
]
export const stations = ['Mill', 'Pine', 'Lake', 'Summit', 'Delivered', 'Refused']
export const controls = ['stamp', 'ride', 'deliver']
const initial = { at: 0, order: false, loaded: false, jam: false }
const id = s => 'm' + s.at + Number(s.order) + Number(s.loaded) + Number(s.jam)
const screen = s => stations[s.at] + (s.at === 0 && s.order ? ' stamped' : '')
function step(s, input) {
  if (s.at === 0 && !s.order && input === 'stamp') return { ...s, order: true }
  if (s.at < 3 && (s.at > 0 || s.order) && !s.jam && input === 'ride') {
    return { ...s, at: s.at + 1 }
  }
  if (s.at === 3 && input === 'deliver') return { ...s, at: s.order ? 4 : 5 }
  return null
}
export function write(s, variant) {
  if (s.at !== 1 || variant === 'closed') return null
  const data = { at: s.at }
  if (variant !== 'lost' && !(variant === 'again' && s.loaded)) data.order = s.order
  return JSON.stringify(data)
}
export function read(bytes, variant) {
  const data = JSON.parse(bytes)
  return { at: variant === 'place' ? 2 : data.at, order: data.order ?? false,
    loaded: true, jam: variant === 'button' }
}

export function mail(key) {
  if (!scenarios.some(v => v.key === key)) throw new RangeError('Unknown mail build')
  const states = {}, queue = [initial]
  function enqueue(s) {
    if (s === null) return null
    if (!Object.hasOwn(states, id(s))) queue.push(s)
    return id(s)
  }
  for (const s of queue) {
    if (Object.hasOwn(states, id(s))) continue
    const bytes = write(s, key)
    states[id(s)] = { view: screen(s), next: controls.map(a => enqueue(step(s, a))),
      restore: bytes === null ? null : enqueue(read(bytes, key)) }
  }
  return { start: id(initial), actions: controls, states }
}
