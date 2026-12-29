// Throwaway: does reloading or closing the tab free a busy renderer sooner than doing nothing?
import { chromium } from '../../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './servePad.mjs'
import { execFileSync } from 'node:child_process'
const S = import.meta.dirname
const URL = JSU_1_URL
const STUCK = `export function debounce() {}\nwhile (true) {}\n`
const DROPPED = ['--disable-hang-monitor','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-ipc-flooding-protection','--disable-back-forward-cache','--disable-field-trial-config']
const t0 = Date.now()
const now = () => (Date.now() - t0) / 1000
const log = (m) => console.log(`[${now().toFixed(1)}s] ${m}`)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const ps = () => execFileSync('ps', ['-Ao', 'pid=,ppid=,time=,command='], { encoding: 'utf8', maxBuffer: 64e6 }).split('\n')
  .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean)
  .map((m) => ({ pid: +m[1], ppid: +m[2], cpu: cpuOf(m[3]), command: m[4] }))
const server = await servePad()
const browser = await chromium.launch({ channel: 'chrome', headless: false, chromiumSandbox: true, ignoreDefaultArgs: DROPPED })
const mains = ps().filter((r) => r.command.startsWith('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome ') && r.command.includes('--remote-debugging-pipe'))
if (mains.length !== 1) throw new Error(`found ${mains.length} launched Chromes`)
const main = mains[0]
const dir = main.command.match(/--user-data-dir=(\S+)/)[1]
log(`version ${browser.version()}, --no-sandbox present: ${main.command.includes('--no-sandbox')}`)
const seen = new Map() // pid -> { prev, busyFrom, cpu, gone }
const timer = setInterval(() => {
  const t = now()
  const rows = ps()
  for (const r of rows) {
    if (r.ppid !== main.pid || !r.command.includes('--type=renderer')) continue
    const s = seen.get(r.pid) ?? { prev: r.cpu, busyFrom: null, streak: 0, cpu: 0 }
    s.streak = r.cpu - s.prev > 0.35 ? s.streak + 1 : 0
    if (s.streak === 4 && !s.busyFrom) s.busyFrom = t - 2 // four half-second samples near a full core
    s.prev = s.cpu = r.cpu
    seen.set(r.pid, s)
  }
  const alive = new Set(rows.map((r) => r.pid)) // whatever the parent, so a reparented one is not called gone
  for (const [pid, s] of seen) if (!s.gone && !alive.has(pid)) s.gone = t
}, 500)
const context = await browser.newContext()
let page
async function open() {
  page = await context.newPage()
  await page.goto(URL)
  await page.evaluate((v) => localStorage.setItem('escape-velocity:draft:JSU-1', v), STUCK)
  await page.reload()
  await page.getByRole('button', { name: 'Run', exact: true }).waitFor({ timeout: 60000 })
  await sleep(4000)
}
async function stuckRun() {
  await page.getByRole('button', { name: 'Run', exact: true }).click()
  await page.waitForFunction(() => !document.querySelector('[role=status]')?.textContent?.match(/stopped after/i))
  await page.getByRole('status').filter({ hasText: 'Stopped after 5 s: your file was still running or paused' }).first().waitFor({ timeout: 60000 })
  return now()
}
try {
  for (const action of ['nothing', 'reload', 'close', 'nothing', 'reload', 'close']) {
    await open()
    const before = new Set([...seen].filter(([, s]) => s.busyFrom).map(([pid]) => pid))
    const stops = []
    for (let i = 0; i < 3; i++) stops.push(await stuckRun())
    const busyNow = [...seen].filter(([pid, s]) => s.busyFrom && !before.has(pid) && !s.gone).length
    const actedAt = now()
    if (action === 'reload') await page.reload()
    if (action === 'close') await page.close()
    await sleep(30000)
    const runs = [...seen].filter(([pid, s]) => s.busyFrom && !before.has(pid)).sort((a, b) => a[1].busyFrom - b[1].busyFrom)
    log(`${action}: busy when acted ${busyNow}; acted ${(actedAt - stops[2]).toFixed(1)} s after the last stop; ` + runs.map(([pid, s], i) =>
      `Run ${i + 1} pid ${pid} cpu ${s.cpu.toFixed(1)} s, exited ${s.gone ? (s.gone - stops[i]).toFixed(1) + ' s after its stop, ' + (s.gone - actedAt).toFixed(1) + ' s after the action' : 'NOT within 30 s'}`).join(' | '))
    if (action !== 'close') await page.close()
  }
} catch (e) { log(`ERROR ${e.stack}`) } finally {
  clearInterval(timer)
  await browser.close().catch(() => {})
  await sleep(3000)
  const left = ps().filter((r) => seen.has(r.pid) || r.command.includes(dir))
  log(`after close: ${left.length} processes left`)
  server.kill()
}
