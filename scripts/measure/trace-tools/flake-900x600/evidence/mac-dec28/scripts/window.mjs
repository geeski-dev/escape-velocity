// argv: channel left,top runs [scale] [iframeStyleJson] [dist] -- real headed window; presses Run in the built pad.
import { readFileSync, existsSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from '../copy/node_modules/playwright/index.mjs'
const [channel, pos, runs, scale = '', style = '{}', dist = 'pad-sixty', size = '1280x800'] = process.argv.slice(2)
const [W, H] = size.split('x').map(Number)
const D = new URL('../copy/' + dist, import.meta.url).pathname
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
const args = [`--window-position=${pos}`, `--window-size=${W},${H + 87}`]
if (scale) args.push(`--force-device-scale-factor=${scale}`)
const browser = await chromium.launch({ channel, headless: !!process.env.HEADLESS, args })
try {
  const context = await browser.newContext({ viewport: null })
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname !== 'localhost') return route.abort(); const f = D + u.pathname, file = u.pathname !== '/' && existsSync(f) ? f : `${D}/index.html`; return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? 'application/octet-stream' }) })
  const page = await context.newPage(), cdp = await context.newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget')
  await page.addInitScript((css) => {
    window.__out = []; const Real = window.MessageChannel
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => { const e = m.data?.event; if (!e) return; if (e.type === 'console' && e.text.startsWith('@@sixty ')) window.__out.push(e.text.slice(8)); if (e.type === 'test') window.__out.push(e.result === 'passed' ? 'passed' : 'FAILED ' + (e.message ?? '')); if (e.type === 'tests done') window.__out.push('done') }) } }
    new MutationObserver((rs) => { for (const r of rs) { for (const n of r.addedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) { window.__live = n; Object.assign(n.style, css) }; for (const n of r.removedNodes) if (n === window.__live && window.__out.at(-1) !== 'done') window.__out.push('cut off', 'done') } }).observe(document, { childList: true, subtree: true })
  }, JSON.parse(style))
  await page.goto('http://localhost/orbit/JSU-1')
  for (let k = 0; k < 4; k++) { const [iw, ih] = await page.evaluate(() => [innerWidth, innerHeight]); if (iw === W && ih === H) break; const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId }); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + W - iw, height: bounds.height + H - ih } }); await page.waitForTimeout(300) }
  const info = await page.evaluate(() => ({ win: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio, screen: [screenX, screenY, screen.width, screen.height].join(','), focus: document.hasFocus(), vis: document.visibilityState, scrollbar: innerWidth - document.documentElement.clientWidth }))
  const button = page.getByRole('button', { name: 'Run', exact: true }); await button.waitFor(); await page.waitForTimeout(2000)
  const got = []
  for (let i = 0; i < +runs; i++) {
    await page.evaluate(() => { window.__out.length = 0; window.__live = null })
    await button.click()
    await page.waitForFunction(() => window.__out.at(-1) === 'done', null, { timeout: 8000, polling: 100 }).catch(() => page.evaluate(() => window.__out.push('hung', 'done')))
    got.push(await page.evaluate(() => window.__out.slice(0, -1)))
  }
  const res = got.map((g) => { const j = g.find((s) => s.startsWith('{')); return { ...(j ? JSON.parse(j) : {}), end: g.filter((s) => !s.startsWith('{')).join(' ') } })
  const sandboxDpr = [...new Set(res.map((r) => r.dpr))]
  console.log(`${channel} ${browser.version()} scale ${scale || 'native'} style ${style} | window ${info.win} at ${info.screen} dpr ${info.dpr} (sandbox ${sandboxDpr}) focus ${info.focus} ${info.vis} page scrollbar ${info.scrollbar}px`)
  console.log(`   frames ${res.map((r) => r.frames ?? '-')} | ms ${res.map((r) => r.ms ?? '-')} | longest wait ${res.map((r) => r.longest ?? '-')} | rate ~${res.map((r) => r.rate ?? '-')}/s | repeats ${res.map((r) => r.repeats ?? '-')} | ${res.map((r) => r.end)}`)
} catch (e) { console.log('ERROR', e.stack.slice(0, 1200)) } finally { await browser.close() }
