// argv: channel [keysPerCase] -- key to next paint in the built pad, four cases. Headless, 1280x800.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from '../copy/node_modules/playwright/index.mjs'
const [channel, perCase = '220'] = process.argv.slice(2), N = +perCase
const D = new URL('../copy/pad-typing', import.meta.url).pathname
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
const browser = await chromium.launch({ channel, headless: true })
const KEYS = 'abcdefghijklmnopqrstuvwxyz'
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname !== 'localhost') return route.abort(); const f = D + u.pathname, file = u.pathname !== '/' && existsSync(f) ? f : `${D}/index.html`; return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? 'application/octet-stream' }) })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.__keys = []; window.__phase = 'none'; window.__mode = 'run'; const Real = window.MessageChannel
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => { const e = m.data?.event; if (!e) return
      if (e.type === 'console' && e.text === '@@go') window.__phase = window.__mode + '-moving'
      if (e.type === 'console' && e.text === '@@end') window.__phase = window.__mode === 'debug' ? 'debug-quiet' : 'ending' }) } }
    new MutationObserver((rs) => { for (const r of rs) for (const n of r.removedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) window.__phase = 'none' }).observe(document, { childList: true, subtree: true })
    document.addEventListener('keydown', (e) => { const t0 = e.timeStamp, phase = window.__phase, sandboxes = document.querySelectorAll('iframe[sandbox]').length
      requestAnimationFrame(() => { const c = new Real(); c.port1.onmessage = () => window.__keys.push({ phase, sandboxes, ms: performance.now() - t0 }); c.port2.postMessage(0) }) }, true)
  })
  await page.goto('http://localhost/orbit/JSU-1')
  const run = page.getByRole('button', { name: 'Run', exact: true }), debug = page.getByRole('button', { name: 'Debug', exact: true })
  await run.waitFor(); await page.waitForTimeout(2000)
  const editor = page.locator('.monaco-editor').first()
  const intoEditor = async () => { await editor.click({ position: { x: 300, y: 10 } }); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.press('Enter'); await page.keyboard.type('// ') }
  const phase = () => page.evaluate(() => window.__phase)
  const count = (p) => page.evaluate((p) => window.__keys.filter((k) => k.phase === p).length, p)
  const typeWhile = async (p, until) => { let i = 0; while ((await phase()) === p && (await count(p)) < until) { await page.keyboard.press(KEYS[i++ % 26]); await page.waitForTimeout(40) } }
  const waitPhase = (p) => page.waitForFunction((p) => window.__phase === p, p, { timeout: 15000 })
  // 1. no sandbox on the page
  await intoEditor(); await typeWhile('none', N)
  // 2. ordinary Runs, typed while their test changes the page every frame
  await page.evaluate(() => (window.__mode = 'run'))
  while ((await count('run-moving')) < N) { await run.click(); await waitPhase('run-moving'); await intoEditor(); await typeWhile('run-moving', N); await waitPhase('none') }
  // 3 and 4. Debug Runs: while moving, then once quiet
  await page.evaluate(() => (window.__mode = 'debug'))
  while ((await count('debug-moving')) < N || (await count('debug-quiet')) < N) {
    await debug.click(); await waitPhase('debug-moving'); await intoEditor(); await typeWhile('debug-moving', N)
    await waitPhase('debug-quiet'); await typeWhile('debug-quiet', N)
    await page.getByRole('button', { name: 'Stop', exact: true }).click(); await waitPhase('none')
  }
  const keys = await page.evaluate(() => window.__keys)
  writeFileSync(new URL(`typing-${channel}.json`, import.meta.url), JSON.stringify(keys))
  const q = (xs, f) => xs[Math.min(xs.length - 1, Math.floor(f * xs.length))]
  const base = {}
  for (const p of ['none', 'run-moving', 'debug-moving', 'debug-quiet']) {
    const ks = keys.filter((k) => k.phase === p), xs = ks.map((k) => k.ms).sort((a, b) => a - b)
    base[p] = [q(xs, 0.5), q(xs, 0.95)]
    console.log(`${channel} ${browser.version()} ${p.padEnd(13)} keys ${xs.length}, sandboxes on page ${[...new Set(ks.map((k) => k.sandboxes))]}, median ${q(xs, 0.5).toFixed(1)} ms, p95 ${q(xs, 0.95).toFixed(1)} ms` + (p === 'none' ? '' : `  (vs none: median +${(q(xs, 0.5) - base.none[0]).toFixed(1)}, p95 +${(q(xs, 0.95) - base.none[1]).toFixed(1)})`))
  }
} catch (e) { console.log('ERROR', e.stack.slice(0, 1500)) } finally { await browser.close() }
