// Throwaway: measures whether a stuck sandbox keeps a Chrome renderer busy. Not part of the repo.
import { chromium } from '../../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './servePad.mjs'
import { execFileSync } from 'node:child_process'
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs'

const S = import.meta.dirname
const OUT = `${S}/out/samples.csv`
const LOG = `${S}/out/log.txt`
const URL = JSU_1_URL
const DRAFT_KEY = 'escape-velocity:draft:JSU-1'
const CONTROL = `export function debounce() {}\nconsole.log('done')\n`
const STUCK = `export function debounce() {}\nwhile (true) {}\n`
const DROPPED_DEFAULTS = [
  '--disable-hang-monitor',
  '--disable-renderer-backgrounding',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-ipc-flooding-protection',
  '--disable-back-forward-cache',
  '--disable-field-trial-config',
]

mkdirSync(`${S}/out`, { recursive: true })
writeFileSync(OUT, 't,phase,pid,type,cpu\n')
writeFileSync(LOG, '')
const t0 = Date.now()
const now = () => (Date.now() - t0) / 1000
const log = (m) => {
  const line = `[${now().toFixed(1)}s] ${m}`
  console.log(line)
  appendFileSync(LOG, line + '\n')
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const parseTime = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
function psRows() {
  const out = execFileSync('ps', ['-Ao', 'pid=,ppid=,time=,command='], { encoding: 'utf8', maxBuffer: 64e6 })
  return out
    .split('\n')
    .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/))
    .filter(Boolean)
    .map((m) => ({ pid: +m[1], ppid: +m[2], cpu: parseTime(m[3]), command: m[4] }))
}
const typeOf = (command) => command.match(/--type=(\S+)/)?.[1] ?? 'browser-child'

const server = await servePad()

const browser = await chromium.launch({ channel: 'chrome', headless: false, ignoreDefaultArgs: DROPPED_DEFAULTS })
log(`browser version ${browser.version()}`)
const mains = psRows().filter(
  (r) => r.command.startsWith('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome ') && r.command.includes('--remote-debugging-pipe'),
)
if (mains.length !== 1) throw new Error(`expected one launched Chrome, found ${mains.length}`)
const browserPid = mains[0].pid
const userDataDir = mains[0].command.match(/--user-data-dir=(\S+)/)?.[1]
log(`browser pid ${browserPid}, user data dir ${userDataDir}`)
log(`browser command: ${mains[0].command}`)

let phase = 'start'
const seenRenderers = new Set()
const last = new Map()
const stats = {} // phase -> pid -> { first, last, tFirst, tLast }
function sample() {
  const t = now()
  const children = psRows().filter((r) => r.ppid === browserPid)
  const parts = []
  for (const c of children) {
    const type = typeOf(c.command)
    appendFileSync(OUT, `${t.toFixed(1)},${phase},${c.pid},${type},${c.cpu.toFixed(2)}\n`)
    if (type !== 'renderer') continue
    seenRenderers.add(c.pid)
    const s = ((stats[phase] ??= {})[c.pid] ??= { first: c.cpu, tFirst: t })
    s.last = c.cpu
    s.tLast = t
    const delta = last.has(c.pid) ? c.cpu - last.get(c.pid) : 0
    last.set(c.pid, c.cpu)
    parts.push(`${c.pid}:${c.cpu.toFixed(1)}(+${delta.toFixed(2)})`)
  }
  log(`${phase} renderers ${parts.join(' ')}`)
}
const sampler = setInterval(sample, 2000)
const setPhase = (name) => {
  phase = name
  log(`=== phase ${name}`)
  sample()
}

const context = await browser.newContext()
const page = await context.newPage()
const statusText = () => page.getByRole('status').first().textContent({ timeout: 5000 }).catch(() => '(none)')

async function loadWithDraft(code) {
  await page.goto(URL)
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [DRAFT_KEY, code])
  await page.reload()
}
async function runAndWaitFor(text) {
  const run = page.getByRole('button', { name: 'Run', exact: true })
  await run.click({ timeout: 120000 })
  await page
    .waitForFunction(() => !document.querySelector('[role=status]')?.textContent?.match(/stopped after/i), null, {
      timeout: 10000,
    })
    .catch(() => log('status did not clear after Run'))
  await page.getByRole('status').filter({ hasText: text }).first().waitFor({ timeout: 60000 })
  log(`status: ${await statusText()}`)
}

try {
  setPhase('idle')
  await loadWithDraft(CONTROL)
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 120000 })
  await sleep(10000)

  setPhase('control')
  await runAndWaitFor('Sandbox stopped after 5 s')
  setPhase('control-after')
  await sleep(30000)

  setPhase('stuck1-load')
  await loadWithDraft(STUCK)
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 120000 })
  await sleep(4000)
  setPhase('stuck1')
  await runAndWaitFor('Stopped after 5 s: your file was still running or paused')
  setPhase('stuck1-after')
  await sleep(180000)

  setPhase('stuck3')
  for (let i = 0; i < 3; i++) await runAndWaitFor('Stopped after 5 s: your file was still running or paused')
  setPhase('stuck3-after')
  await sleep(30000)

  setPhase('reload')
  await page.reload()
  await sleep(30000)

  setPhase('tab-closed')
  await page.close()
  await sleep(30000)
} catch (error) {
  log(`ERROR ${error.stack}`)
} finally {
  clearInterval(sampler)
  phase = 'before-close'
  sample()
  await browser.close()
  await sleep(3000)
  const left = psRows().filter((r) => seenRenderers.has(r.pid) || (userDataDir && r.command.includes(userDataDir)))
  log(`after browser.close: ${left.length} processes left from it${left.map((r) => `\n  ${r.pid} ppid ${r.ppid} ${r.command.slice(0, 120)}`).join('')}`)
  server.kill()

  log('=== summary: CPU seconds gained per renderer, per phase (over the sampled span)')
  for (const [name, byPid] of Object.entries(stats)) {
    const rows = Object.entries(byPid)
      .map(([pid, s]) => {
        const span = s.tLast - s.tFirst
        const gained = s.last - s.first
        return `${pid}: +${gained.toFixed(1)} s over ${span.toFixed(0)} s (${span ? (gained / span).toFixed(2) : '-'} s/s)`
      })
      .join('; ')
    log(`${name}: ${rows}`)
  }
}
