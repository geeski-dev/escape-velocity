// Throwaway: when does a removed sandbox's renderer exit, if its loop ends by itself?
import { chromium } from '../../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './servePad.mjs'
import { execFileSync } from 'node:child_process'
const S = import.meta.dirname, URL = JSU_1_URL
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const ps = () => execFileSync('ps', ['-Ao', 'pid=,ppid=,time=,command='], { encoding: 'utf8', maxBuffer: 64e6 }).split('\n')
  .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cpu: cpuOf(m[3]), command: m[4] }))
const server = await servePad()
for (const loop of [6000, 7000, 8000, 6000, 7000, 8000, 0]) {
  const browser = await chromium.launch({ channel: 'chromium', headless: true })
  try {
    const main = ps().find((r) => r.command.includes('ms-playwright') && r.command.includes('--remote-debugging-pipe') && !r.command.includes('--type='))
    const code = `export function debounce() {}\n` + (loop ? `const end = performance.now() + ${loop}\nwhile (performance.now() < end) {}\n` : `while (true) {}\n`)
    const page = await browser.newPage(); await page.goto(URL)
    await page.evaluate((v) => localStorage.setItem('escape-velocity:draft:JSU-1', v), code); await page.reload()
    await page.getByRole('button', { name: 'Run', exact: true }).waitFor(); await sleep(3000)
    const clicked = Date.now()
    await page.getByRole('button', { name: 'Run', exact: true }).click(); await sleep(2500)
    const a = ps().filter((r) => r.ppid === main.pid && r.command.includes('--type=renderer')); await sleep(1000); const b = ps()
    const busy = a.filter((x) => (b.find((y) => y.pid === x.pid)?.cpu ?? 0) - x.cpu > 0.7)
    if (busy.length !== 1) throw new Error(`${busy.length} busy`)
    await page.getByRole('status').filter({ hasText: 'was still running or paused' }).first().waitFor({ timeout: 20000 })
    const stop = Date.now(); let gone = null, prev = null, idle = null
    while (Date.now() - stop < 20000) {
      const r = ps().find((r) => r.pid === busy[0].pid), t = (Date.now() - stop) / 1000
      if (!r) { gone = t; break }
      if (prev !== null && idle === null && r.cpu - prev < 0.03) idle = t
      prev = r.cpu; await sleep(100)
    }
    console.log(`loop ${loop ? loop / 1000 + ' s' : 'endless'}: stop came ${((stop - clicked) / 1000).toFixed(2)} s after the click, so the loop ends about ${loop ? ((loop - (stop - clicked)) / 1000).toFixed(1) + ' s after it' : 'never'}; renderer gone ${gone?.toFixed(2) ?? 'NOT in 20'} s after the stop${idle ? `, first idle sample at ${idle.toFixed(2)} s` : ''}`)
  } catch (e) { console.log('ERROR', e.message) } finally { await browser.close(); await sleep(1000) }
}
server.kill()
