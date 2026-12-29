// argv: channel mode WxH runs [style json] -- frames a hidden test gets in the built pad (5 s cutoff as in the app)
import { readFileSync, existsSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from '../copy/node_modules/playwright/index.mjs'
const [channel, mode, size, runs, style = '{}', rootCss = '', dist = 'pad-frames'] = process.argv.slice(2), [W, H] = size.split('x').map(Number)
const D = '/private/tmp/claude-501/s/696082789390/scratchpad/copy/' + dist
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf' }
const browser = await chromium.launch({ channel, headless: mode === 'headless', ignoreDefaultArgs: ['--hide-scrollbars'], args: [`--window-size=${W},${H + 87}`] })
try {
  const context = await browser.newContext({ viewport: null })
  await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname !== 'localhost') return route.abort(); const f = D + u.pathname, file = u.pathname !== '/' && existsSync(f) ? f : `${D}/index.html`; return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? 'application/octet-stream' }) })
  const page = await context.newPage(), cdp = await context.newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget')
  await page.addInitScript((css) => {
    window.__out = []; const Real = window.MessageChannel
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => { const e = m.data?.event; if (!e) return; (window.__times ??= []).push([e.type, Math.round(performance.now() - window.__t0)]); if (e.type === 'console' && e.text.startsWith('@@')) window.__out.push(e.text.slice(2)); if (e.type === 'test') window.__out.push('T' + (e.result === 'passed' ? 'ok ' : 'FAIL ') + e.name.slice(0, 34) + (e.result === 'passed' ? '' : ' >> ' + (e.detail ?? e.message))); if (e.type === 'tests done') window.__out.push('done') }) } }
    new MutationObserver((rs) => { for (const r of rs) { for (const n of r.addedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) { window.__live = n; Object.assign(n.style, css); window.__tf = getComputedStyle(n).transform + ' opacity ' + getComputedStyle(n).opacity }; for (const n of r.removedNodes) if (n.nodeName === 'IFRAME' && n === window.__live && window.__out.at(-1) !== 'done') window.__out.push('cut off', 'done') } }).observe(document, { childList: true, subtree: true })
  }, JSON.parse(style))
  await page.goto('http://localhost/orbit/JSU-1')
  for (let k = 0; k < 4; k++) { const [iw, ih] = await page.evaluate(() => [innerWidth, innerHeight]); if (iw === W && ih === H) break; const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId }); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + W - iw, height: bounds.height + H - ih } }); await page.waitForTimeout(300) }
  if (rootCss) await page.addStyleTag({ content: rootCss })
  const button = page.getByRole('button', { name: 'Run', exact: true }); await button.waitFor(); await page.waitForTimeout(2000)
  const got = []
  for (let i = 0; i < +runs; i++) { await page.evaluate(() => { window.__out.length = 0; window.__live = null; window.__t0 = performance.now(); window.__tick = 0; clearInterval(window.__iv); window.__iv = setInterval(() => window.__tick++, 100) }); await button.click(); await page.waitForFunction(() => window.__out.at(-1) === 'done', null, { timeout: 7000, polling: process.env.POLL ? +process.env.POLL : 'raf' }).catch(async () => { console.log(size, 'HUNG at Run', i, JSON.stringify(await page.evaluate(() => ({ now: Math.round(performance.now() - window.__t0), tick: window.__tick, times: window.__times, out: window.__out.length, iframes: document.querySelectorAll('iframe').length, status: document.querySelector('[role=status]')?.textContent, log: document.querySelector('[role=log]')?.textContent.slice(0, 200) })))); await page.evaluate(() => window.__out.push('hung', 'done')) }); got.push(await page.evaluate(() => window.__out.slice())) }
  if (dist === 'pad-dist') { const c = {}; for (const g of got) for (const l of g) c[l] = (c[l] ?? 0) + 1; console.log(`${size} ${style} ${rootCss}\n  `, JSON.stringify(c)); } else {
  const pick = (k) => got.map((g) => { const l = g.find((s) => s.startsWith(k)); return l ? JSON.parse(l.slice(k.length + 1)) : null })
  const st = pick('still'), mv = pick('moving')
  console.log(`${channel} ${browser.version()} ${mode} win ${await page.evaluate(() => [innerWidth, innerHeight].join('x'))} ${await page.evaluate(() => window.__tf)}\n   still, frames in 1.5 s: ${st.map((x) => x?.frames ?? 'none')}\n   moving, frames in 2 s:  ${mv.map((x) => x?.frames ?? 'none')}   first moving Run's frame times ${mv[0]?.at}\n   cut off: ${got.filter((g) => g.includes('cut off')).length} of ${got.length}`) }
} catch (e) { console.log('ERROR', e.stack.slice(0, 800)) } finally { await browser.close() }
