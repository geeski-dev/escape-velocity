// Ticket 24: 20 Runs in 20 s in the built pad, with a second sandbox per Run standing in for the Preview.
// argv: channel (chromium | chrome), the built pad's folder, the Preview stand-in's script
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { chromium } from '../../../node_modules/playwright/index.mjs'
import { JSU_1_URL, servePad } from './leak/servePad.mjs'
const [channel, dist, previewScript] = process.argv.slice(2)
const HERE = import.meta.dirname, RUNS = 20, EVERY = 1000
const REF = readFileSync(`${HERE}/../../../src/problems/JSU-1/reference/solution.ts`, 'utf8')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const ps = () => execFileSync('ps', ['-Ao', 'pid=,ppid=,time=,rss=,command='], { encoding: 'utf8', maxBuffer: 64e6 }).split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cpu: cpuOf(m[3]), mb: m[4] / 1024, command: m[5] }))
const server = await servePad(dist)
const browser = await chromium.launch({ channel, headless: true })
try {
  const mains = ps().filter((r) => r.command.includes('--remote-debugging-pipe') && !r.command.includes('--type=') && /ms-playwright|Google Chrome/.test(r.command))
  if (mains.length !== 1) throw new Error(`${mains.length} driven browsers`)
  const renderers = () => ps().filter((r) => r.ppid === mains[0].pid && r.command.includes('--type=renderer'))
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  await page.addInitScript((code) => {
    const runs = (window.__runs = []); let preview
    const Real = window.MessageChannel
    const policy = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; form-action 'none'"
    const doc = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="${policy}"></head><body><script>${code}\naddEventListener('message', (m) => { if (m.data === 'mount') m.ports[0].postMessage('started') })<\/script></body></html>`
    const startPreview = (run) => {
      preview = document.createElement('iframe'); preview.dataset.preview = ''; preview.setAttribute('sandbox', 'allow-scripts allow-forms')
      preview.style.cssText = 'position:fixed;right:0;bottom:0;width:400px;height:300px;background:#fff'; preview.srcdoc = doc
      const { port1, port2 } = new Real(); port1.onmessage = () => (run.previewStarted = performance.now())
      const frame = preview; frame.addEventListener('load', () => frame.contentWindow?.postMessage('mount', '*', [port2]), { once: true })
      run.previewAdded = performance.now(); document.body.append(frame)
    }
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => {
      const run = runs.at(-1), type = m.data?.event?.type; if (!run || !type) return
      if (type === 'started') run.started ??= performance.now()
      if (type === 'loaded' && !run.previewAdded) startPreview(run)
      if (type === 'test' && m.data.event.result === 'passed') run.passed = (run.passed ?? 0) + 1
    }) } }
    // As the spec has it: the old Preview goes as Run is pressed, before the compile.
    addEventListener('click', (e) => { if (e.target.closest?.('button')?.textContent.trim() === 'Run') preview?.remove() }, true)
    new MutationObserver((records) => { for (const r of records) for (const n of r.addedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox') && !('preview' in n.dataset)) { runs.push({ added: performance.now() }) } }).observe(document, { childList: true, subtree: true })
  }, readFileSync(previewScript, 'utf8'))
  await page.addInitScript((code) => localStorage.setItem('escape-velocity:draft:JSU-1', code), REF)
  await page.goto(JSU_1_URL)
  const button = page.getByRole('button', { name: 'Run', exact: true }); await button.waitFor(); await sleep(3000)
  await button.click(); await sleep(12000) // a warm-up Run, and its processes gone
  const baseline = renderers().length, samples = []
  await page.evaluate(() => (window.__runs.length = 0))
  let sampling = true; const sampler = (async () => { while (sampling) { const r = renderers(); samples.push({ t: Date.now(), n: r.length, mb: r.reduce((a, x) => a + x.mb, 0) }); await sleep(400) } })()
  const t0 = Date.now()
  for (let i = 0; i < RUNS; i++) { await sleep(Math.max(0, t0 + i * EVERY - Date.now())); await button.click() }
  const pressed = (Date.now() - t0) / 1000; await sleep(2500); const runs = await page.evaluate(() => window.__runs); await sleep(12000); sampling = false; await sampler
  const line = (name, xs) => { const ok = xs.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b); console.log(`${name}: ${ok.length} of ${xs.length} started, median ${ok[(ok.length - 1) >> 1]?.toFixed(0)} ms, max ${ok.at(-1)?.toFixed(0)} ms; in order ${xs.map((x) => x.toFixed(0)).join(' ')}`) }
  console.log(`${channel} ${browser.version()}: ${runs.length} Runs, last pressed at ${pressed.toFixed(1)} s, all 8 tests passed in ${runs.filter((r) => r.passed === 8).length}`)
  line('test sandbox', runs.map((r) => r.started - r.added)); line('preview stand-in', runs.map((r) => r.previewStarted - r.previewAdded))
  const peak = samples.reduce((a, s) => (s.n > a.n ? s : a)); console.log(`renderers: ${baseline} before, peak ${peak.n} at ${((peak.t - t0) / 1000).toFixed(1)} s (${(Math.max(...samples.map((s) => s.mb)) / 1024).toFixed(1)} GB resident at most, shared memory counted per process), ${samples.at(-1).n} at the end`)
} catch (e) { console.log('ERROR', e.stack) } finally { await browser.close(); server.kill() }
