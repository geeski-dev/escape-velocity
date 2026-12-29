// Throwaway: one stuck Run in the test browser, watched for 60 s after its stop, under different flags.
import { chromium } from '../../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './servePad.mjs'
import { execFileSync } from 'node:child_process'
const S = import.meta.dirname, URL = JSU_1_URL
const STUCK = `export function debounce() {}\nwhile (true) {}\n`
const SEVEN = ['--disable-hang-monitor','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-ipc-flooding-protection','--disable-back-forward-cache','--disable-field-trial-config']
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const ps = () => execFileSync('ps', ['-Ao', 'pid=,ppid=,time=,command='], { encoding: 'utf8', maxBuffer: 64e6 }).split('\n')
  .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean)
  .map((m) => ({ pid: +m[1], ppid: +m[2], cpu: cpuOf(m[3]), command: m[4] }))
const server = await servePad()
async function trial(name, removed) {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, ignoreDefaultArgs: removed })
  const mains = ps().filter((r) => r.command.includes('ms-playwright') && r.command.includes('--remote-debugging-pipe') && !r.command.includes('--type='))
  if (mains.length !== 1) throw new Error(`${mains.length} test browsers`)
  const main = mains[0], present = SEVEN.filter((f) => main.command.split(' ').includes(f))
  if (present.length !== SEVEN.length - removed.length) throw new Error('flags not as asked')
  const page = await browser.newPage()
  await page.goto(URL)
  await page.evaluate((v) => localStorage.setItem('escape-velocity:draft:JSU-1', v), STUCK)
  await page.reload()
  await page.getByRole('button', { name: 'Run', exact: true }).click({ timeout: 60000 })
  await sleep(2500)
  const r0 = ps().filter((r) => r.ppid === main.pid && r.command.includes('--type=renderer'))
  await sleep(1000)
  const r1 = ps()
  const busy = r0.filter((a) => (r1.find((b) => b.pid === a.pid)?.cpu ?? 0) - a.cpu > 0.7)
  if (busy.length !== 1) throw new Error(`${name}: ${busy.length} busy renderers`)
  const pid = busy[0].pid
  await page.getByRole('status').filter({ hasText: 'Stopped after 5 s: your file was still running or paused' }).first().waitFor({ timeout: 60000 })
  const stop = Date.now(), at = () => (Date.now() - stop) / 1000
  const c0 = ps().find((r) => r.pid === pid)?.cpu
  let gone = null, cpu = c0, seenAt = 0
  while (at() < 60) {
    const r = ps().find((r) => r.pid === pid)
    if (!r) { gone = at(); break }
    cpu = r.cpu; seenAt = at(); await sleep(500)
  }
  await browser.close(); await sleep(1500)
  const left = ps().filter((r) => r.command.includes('ms-playwright') || r.pid === pid).length
  console.log(`${name}: ${gone ? `exited ${gone.toFixed(1)} s after the stop` : 'STILL THERE at 60 s'}; ${((cpu - c0) / seenAt).toFixed(2)} s/s after the stop; version ${main.command.match(/chromium-\d+/)[0]}; left over ${left}`)
  return gone !== null
}
try {
  const a = [await trial('default flags #1', []), await trial('default flags #2', [])]
  const b = [await trial('seven removed #1', SEVEN), await trial('seven removed #2', SEVEN)]
  if (a[0] !== b[0]) {
    for (const f of SEVEN) await trial(`only ${f} removed`, [f])
    for (const f of ['--disable-hang-monitor']) await trial(`only ${f} kept, other six removed`, SEVEN.filter((x) => x !== f))
  } else console.log('no difference between the two sets, not narrowed')
} catch (e) { console.log('ERROR', e.stack) } finally { server.kill() }
