// argv: channel left,top [rounds] [keysPerChunk] -- key to next frame in a real window, cases alternated.
// Old placement = the new build with the strip covered and opacity 0, toggled per Run (html.old).
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from '../copy/node_modules/playwright/index.mjs'
const [channel, pos, roundsArg = '4', chunkArg = '60'] = process.argv.slice(2), ROUNDS = +roundsArg, K = +chunkArg
const D = new URL('../copy/pad-typing', import.meta.url).pathname
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
const browser = await chromium.launch({ channel, headless: false, args: [`--window-position=${pos}`, '--window-size=1280,887'] })
const KEYS = 'abcdefghijklmnopqrstuvwxyz'
try {
  const context = await browser.newContext({ viewport: null })
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname !== 'localhost') return route.abort(); const f = D + u.pathname, file = u.pathname !== '/' && existsSync(f) ? f : `${D}/index.html`; return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? 'application/octet-stream' }) })
  const page = await context.newPage(), cdp = await context.newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget')
  await page.addInitScript(() => {
    window.__keys = []; window.__phase = 'none'; window.__tag = ''; window.__frames = []; const Real = window.MessageChannel
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => { const e = m.data?.event; if (!e || e.type !== 'console') return
      if (e.text === '@@go') window.__phase = 'moving'
      if (e.text.startsWith('@@end')) { window.__frames.push([document.documentElement.classList.contains('old') ? 'old' : 'new', +e.text.slice(6)]); window.__phase = 'quiet' } }) } }
    new MutationObserver((rs) => { for (const r of rs) { for (const n of r.addedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox') && document.documentElement.classList.contains('old')) n.style.opacity = '0'
      for (const n of r.removedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) window.__phase = 'none' } }).observe(document, { childList: true, subtree: true })
    document.addEventListener('keydown', (e) => { if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return; const t0 = e.timeStamp, tag = window.__tag, phase = window.__phase
      requestAnimationFrame(() => { const c = new Real(); c.port1.onmessage = () => window.__keys.push({ tag, phase, ms: performance.now() - t0 }); c.port2.postMessage(0) }) }, true)
  })
  await page.goto('http://localhost/orbit/JSU-1')
  for (let k = 0; k < 4; k++) { const [iw, ih] = await page.evaluate(() => [innerWidth, innerHeight]); if (iw === 1280 && ih === 800) break; const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId }); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + 1280 - iw, height: bounds.height + 800 - ih } }); await page.waitForTimeout(300) }
  await page.addStyleTag({ content: 'html.old main { border-top-width: 0 !important }' })
  const run = page.getByRole('button', { name: 'Run', exact: true }), debug = page.getByRole('button', { name: 'Debug', exact: true })
  await run.waitFor(); await page.waitForTimeout(2000)
  const info = await page.evaluate(() => ({ win: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio, at: [screenX, screenY].join(','), focus: document.hasFocus() }))
  const editor = page.locator('.monaco-editor').first()
  const intoEditor = async () => { await editor.click({ position: { x: 300, y: 10 } }); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.press('Enter'); await page.keyboard.type('// ') }
  const st = () => page.evaluate(() => window.__phase)
  const typed = (tag) => page.evaluate((t) => window.__keys.filter((k) => k.tag === t).length, tag)
  const typeChunk = async (tag, phase, n) => { await page.evaluate((t) => (window.__tag = t), tag); const start = await typed(tag); let i = 0
    while ((await st()) === phase && (await typed(tag)) - start < n) { await page.keyboard.press(KEYS[i++ % 26]); await page.waitForTimeout(25 + Math.random() * 35) }
    await page.evaluate(() => (window.__tag = '')) }
  const waitSt = (p) => page.waitForFunction((p) => window.__phase === p, p, { timeout: 20000, polling: 20 })
  const setOld = (old) => page.evaluate((o) => document.documentElement.classList.toggle('old', o), old)
  const runCase = async (place, r) => {
    await setOld(place === 'old'); const pre = `${place}|`
    while ((await typed(`${pre}run|${r}`)) < K) { await page.evaluate(() => (window.__tag = '')); await run.click(); await waitSt('moving'); await intoEditor(); await typeChunk(`${pre}run|${r}`, 'moving', K - (await typed(`${pre}run|${r}`))); await waitSt('none') }
    while ((await typed(`${pre}debug|${r}`)) < K || (await typed(`${pre}quiet|${r}`)) < K) {
      await debug.click(); await waitSt('moving'); await intoEditor(); await typeChunk(`${pre}debug|${r}`, 'moving', Math.max(0, K - (await typed(`${pre}debug|${r}`))))
      await waitSt('quiet'); await typeChunk(`${pre}quiet|${r}`, 'quiet', Math.max(0, K - (await typed(`${pre}quiet|${r}`))))
      await page.getByRole('button', { name: 'Stop', exact: true }).click(); await waitSt('none') }
    await setOld(false)
  }
  const base = async (b) => { await intoEditor(); await typeChunk(`base|${b}`, 'none', K) }
  for (let r = 0; r < ROUNDS; r++) { await base(r); for (const place of r % 2 ? ['old', 'new'] : ['new', 'old']) await runCase(place, r) }
  await base(ROUNDS)
  const keys = await page.evaluate(() => window.__keys), frames = await page.evaluate(() => window.__frames)
  writeFileSync(new URL(`typing2-${channel}.json`, import.meta.url), JSON.stringify({ info, keys, frames }))
  console.log(`${channel} ${browser.version()} window ${info.win} at ${info.at} dpr ${info.dpr} focus ${info.focus}`)
} catch (e) { console.log('ERROR', e.stack.slice(0, 1500)) } finally { await browser.close() }
