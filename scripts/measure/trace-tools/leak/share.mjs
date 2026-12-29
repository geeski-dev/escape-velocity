// Throwaway: does a normal Run started after a stuck one land in the stuck one's process?
// argv: limit(0 = none) delaySeconds repeats [dump]
import { chromium } from '../../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './servePad.mjs'
import { execFile, execFileSync } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
const [limit, delay, repeats, dump] = [+process.argv[2], +process.argv[3], +process.argv[4], process.argv[5]]
const S = import.meta.dirname, URL = JSU_1_URL
const REF = readFileSync(import.meta.dirname + '/../../../../src/problems/JSU-1/reference/solution.ts', 'utf8')
const KEY = 'escape-velocity:draft:JSU-1'
const STUCK = `export function debounce() {}\nwhile (true) {}\n`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const parse = (o) => o.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cpu: cpuOf(m[3]), command: m[4] }))
const ARGS = ['-Ao', 'pid=,ppid=,time=,command='], OPT = { encoding: 'utf8', maxBuffer: 64e6 }
const ps = async () => parse((await promisify(execFile)('ps', ARGS, OPT)).stdout)
const server = await servePad()
for (let n = 1; n <= repeats; n++) {
  const browser = await chromium.launch({ channel: 'chromium', headless: true, args: limit ? [`--renderer-process-limit=${limit}`] : [] })
  try {
    const mains = (await ps()).filter((r) => r.command.includes('ms-playwright') && r.command.includes('--remote-debugging-pipe') && !r.command.includes('--type='))
    if (mains.length !== 1) throw new Error(`${mains.length} browsers`)
    const main = mains[0]
    if (limit && !main.command.includes(`--renderer-process-limit=${limit}`)) throw new Error('limit not passed')
    const renderers = async () => new Map((await ps()).filter((r) => r.ppid === main.pid && r.command.includes('--type=renderer')).map((r) => [r.pid, r.cpu]))
    const page = await browser.newPage()
    await page.goto(URL)
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, STUCK])
    await page.reload()
    const run = page.getByRole('button', { name: 'Run', exact: true })
    await run.waitFor({ timeout: 60000 }); await sleep(2000)
    await browser.startTracing(undefined, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'navigation', 'toplevel.flow'] })
    await run.click()
    // Put the reference solution in the editor while the stuck Run is still going.
    await page.getByRole('textbox', { name: 'Code' }).focus()
    await page.keyboard.press('Meta+A')
    await page.evaluate((t) => { const d = new DataTransfer(); d.setData('text/plain', t); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })) }, REF)
    await page.waitForFunction(([k, v]) => localStorage.getItem(k) === v, [KEY, REF], { timeout: 4000 })
    await sleep(1500); const s1 = await renderers(); await sleep(700); const s2 = await renderers()
    const stuck = [...s2].filter(([p, c]) => c - (s1.get(p) ?? c) > 0.45).map(([p]) => p)
    const status = page.getByRole('status').first()
    await status.filter({ hasText: 'Stopped after 5 s: your file was still running or paused' }).waitFor({ timeout: 20000 })
    await sleep(delay * 1000)
    const before = await renderers()
    const t = Date.now()
    await run.click()
    let first = null, passedAt = null, after = null
    const news = new Set()
    for (;;) {
      const now = await renderers()
      after ??= now
      for (const p of now.keys()) if (!before.has(p)) news.add(p)
      const text = await page.locator('body').innerText()
      if (!passedAt && text.includes('8 of 8 passed')) passedAt = Date.now() - t
      const st = await status.innerText()
      if (Date.now() - t > 1000 && /stopped after/i.test(st)) { first = st; break }
      if (Date.now() - t > 12000) { first = `no end: ${st}`; break }
      await sleep(100)
    }
    const trace = JSON.parse((await browser.stopTracing()).toString()).traceEvents
    // Each sandbox's process, as Chromium's browser process records it.
    const boxes = []
    let pending = null
    for (const e of trace.filter((e) => e.cat.includes('navigation')).sort((a, b) => a.ts - b.ts)) {
      if (e.name === 'SiteInstanceImpl::LockProcessIfNeeded' && e.args?.site_instance) {
        const i = e.args.site_instance
        pending = i.site_info?.is_sandboxed ? i.process_assignment : null
      } else if (e.name === 'SiteInstanceImpl::SetProcessInternal' && pending) { boxes.push([pending, e.args['process id']]); pending = null }
    }
    const share = boxes.length === 2 ? `normal sandbox ${boxes[1][0]}, ${boxes[1][1] === boxes[0][1] ? 'SAME process as the stuck one' : 'different process'}` : `sandboxes in trace: ${JSON.stringify(boxes)}`
    if (dump) { mkdirSync(`${S}/out`, { recursive: true }); writeFileSync(`${S}/out/trace-${limit}-${delay}.json`, JSON.stringify(trace)) }
    console.log(`limit ${limit || 'none'}, +${delay} s, #${n}: stuck pid ${stuck.join('+')} ${stuck.some((p) => before.has(p)) ? 'ALIVE' : 'gone'} at start; renderers before ${before.size}, first look after ${after.size}, new pids ${news.size}; 8 of 8 passed ${passedAt ? `at ${passedAt} ms` : 'NEVER'}; ended "${first}"; trace: ${share}`)
  } catch (e) { console.log(`limit ${limit}, +${delay} s, #${n}: ERROR ${e.message.slice(0, 400)}`) } finally { await browser.close(); await sleep(1500) }
}
server.kill()
