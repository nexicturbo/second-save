import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { createInterface } from 'node:readline'
import assert from 'node:assert/strict'
import { topics } from '../src/topics.mjs'

export const root = dirname(dirname(fileURLToPath(import.meta.url)))
export const frozen = join(root, 'evidence')
export const read = f => readFileSync(f, 'utf8')
export const json = f => JSON.parse(read(f))
export const write = (f, o) => writeFileSync(f, JSON.stringify(o, null, 2) + '\n')
export const card = code => read(join(root, 'cards', code, 'SKILL.md'))
export const codes = Object.keys(topics)
const bin = { cli: 'knolo', box: 'knolo-box', mcp: 'knolo-mcp' }
const entry = tool => join(root, 'node_modules', '@knolo', tool, 'bin', bin[tool] + '.mjs')

export function sandbox() {
  const home = mkdtempSync(join(tmpdir(), 'second-save-'))
  const env = { HOME: home, USERPROFILE: home, TMP: home, TEMP: home, TMPDIR: home,
    XDG_CONFIG_HOME: home, GROK_HOME: join(home, '.grok'), NO_COLOR: '1' }
  for (const name of ['SystemRoot', 'WINDIR', 'LANG']) if (process.env[name]) env[name] = process.env[name]
  const opts = { env, cwd: home, windowsHide: true }
  const run = (app, args) => execFileSync(process.execPath, [entry(app), ...args], {
    ...opts, timeout: 30000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']
  }).trim()
  const cli = (...args) => run('cli', args)
  const box = (...args) => run('box', args)
  const config = join(home, 'reader.json')
  function build(out) {
    const cfg = join(home, 'box.config.json'), source = join(home, 'source')
    const managed = join(home, 'managed'), pub = join(home, 'export')
    mkdirSync(managed)
    mkdirSync(pub)
    for (const code of codes) {
      const dir = join(source, code)
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'SKILL.md'), card(code))
    }
    box('init', '--config', cfg, '--skills', source, '--managed-skills', managed,
      '--root', home, '--agent', 'playtester')
    box('build', '--config', cfg)
    box('export', '--config', cfg, '--out', pub, '--license', 'Apache-2.0')
    const image = join(home, '.knolo', 'box')
    const pins = json(join(image, 'pins.json')).scopes
    assert.deepEqual(Object.keys(pins), ['skills'])
    const { sha256, stateRoot } = pins.skills
    assert.equal(typeof sha256, 'string')
    assert.equal(typeof stateRoot, 'string')
    mkdirSync(out, { recursive: true })
    copyFileSync(join(pub, 'skills.v5'), join(out, 'mail.v5'))
    copyFileSync(join(image, 'policy.json'), join(out, 'policy.json'))
    write(join(out, 'pin.json'), { sha256, stateRoot })
  }
  function mount(dir) {
    const { sha256 } = json(join(dir, 'pin.json'))
    const audit = join(home, 'audit')
    mkdirSync(audit)
    cli('mount', 'add', 'sha256:' + sha256, '--path', join(dir, 'mail.v5'),
      '--policy', join(dir, 'policy.json'), '--config', config, '--id', 'mail',
      '--agent', 'playtester', '--audit-dir', audit)
  }
  return { home, opts, cli, build, mount, config,
    dispose: () => rmSync(home, { recursive: true, force: true, maxRetries: 3 }) }
}

// One JSON-RPC request at a time. Bound both time and output. No socket.
export async function withReader(box, callback) {
  const child = spawn(process.execPath, [entry('mcp'), '--config', box.config], {
    ...box.opts, stdio: ['pipe', 'pipe', 'pipe']
  })
  let seq = 0, errors = '', pending
  child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-1000) })
  const done = new Promise(resolve => child.once('close', resolve))
  function rejectPending(err) { pending?.reject(err) }
  child.on('error', rejectPending)
  child.stdin.on('error', rejectPending)
  child.on('close', () => rejectPending(Error('MCP stopped. ' + errors)))
  const lines = createInterface({ input: child.stdout })
  lines.on('line', line => {
    try {
      const m = JSON.parse(line)
      if (!pending || m.id !== pending.id) return
      if (m.error) throw Error(JSON.stringify(m.error))
      if (m.result?.isError) throw Error(m.result.content[0]?.text)
      pending.resolve(m.result?.structuredContent ?? m.result)
    } catch (e) { rejectPending(e) }
  })
  function send(m) { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n') }
  async function request(method, params) {
    assert.ok(!pending)
    const id = ++seq
    const timer = setTimeout(() => rejectPending(Error('MCP timeout')), 12000)
    try {
      return await new Promise((resolve, reject) => {
        pending = { id, resolve, reject }
        send({ id, method, params })
      })
    } finally { clearTimeout(timer); pending = null }
  }
  try {
    await request('initialize', { protocolVersion: '2025-11-25', capabilities: {},
      clientInfo: { name: 'second-save', version: '1.0.0' } })
    send({ method: 'notifications/initialized' })
    return await callback((name, args) => request('tools/call', { name, arguments: args }))
  } finally {
    child.stdin.end()
    const timeout = setTimeout(() => child.kill(), 1500)
    await done
    clearTimeout(timeout)
    lines.close()
  }
}
