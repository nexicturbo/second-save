import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import { root, frozen, read, json, card, codes } from './tooling.mjs'

const file = name => read(join(root, name)).replaceAll('\r\n', '\n')
const data = {}
for (const key of codes) {
  const load = name => json(join(frozen, key, name + '.json'))
  data[key] = { note: card(key), verify: load('verify'), cite: load('cite'), query: load('diagnosis').query }
}
const script = ['src/audit.mjs','src/mail.mjs','src/probe.mjs','web/scene.js','web/play.js']
  .map(name => file(name).replace(/^import .*$/gm, '').replace(/^export /gm, '')).join('\n')
const bundle = "'use strict'\nconst evidence = " + JSON.stringify(data).replaceAll('<', '\\u003c') + '\n' + script
const page = file('web/index.tpl').replace('/*STYLE*/', () => file('web/style.css'))
  .replace('/*ENGINE*/', () => bundle)
if (process.argv.includes('--check')) {
  if (file('index.html') !== page) throw Error('Stale lab. Run npm run lab')
} else writeFileSync(join(root, 'index.html'), page)
