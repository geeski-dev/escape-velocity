// argv: channel headed|headless width height ms [pages] [cpuhogs] -- presses the real Run button in the built pad.
// Real window size (no viewport emulation). Files come from the build by request interception, so no server runs.
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import { chromium } from '../copy/node_modules/playwright/index.mjs'
const [channel, mode, w, h, ms, pages = '1', dist = 'pad-dist', extraCss = ''] = process.argv.slice(2)
const W = +w, H = +h, D = `/private/tmp/claude-501/s/862776131464/scratchpad/copy/${dist}`
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }
const browser = await chromium.launch({ channel, headless: mode === 'headless', args: [`--window-size=${W},${H + 87}`] })
const one = async (n) => {
  const context = await browser.newContext({ viewport: null })
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url()); if (u.hostname !== 'localhost') return route.abort()
    const f = D + u.pathname, file = u.pathname !== '/' && existsSync(f) ? f : `${D}/index.html`
    return route.fulfill({ body: readFileSync(file), contentType: types[extname(file)] ?? 'application/octet-stream' })
  })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page), { windowId } = await cdp.send('Browser.getWindowForTarget')
  await page.addInitScript(() => {
    window.__runs = []; const Real = window.MessageChannel
    window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => {
      const e = m.data?.event, run = window.__runs.at(-1); if (!e || !run) return
      run.ev.push([performance.now() - run.t, e.type === 'test' ? `${e.result}:${e.name}` + (e.result === "failed" ? ` >> ${e.message} ${e.detail ?? ""}` : "") : e.type === 'console' ? e.text.slice(0, 200) : e.type])
      if (e.type === 'tests done') run.done = true
    }) } }
    new MutationObserver((rs) => { for (const r of rs) { for (const n of r.addedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) window.__runs.push({ t: performance.now(), ev: [], tf: getComputedStyle(n).transform, win: [innerWidth, innerHeight], dpr: devicePixelRatio, focus: document.hasFocus(), vis: document.visibilityState })
      for (const n of r.removedNodes) if (n.nodeName === 'IFRAME' && n.hasAttribute('sandbox')) { const run = window.__runs.at(-1); if (run && !run.done) run.done = run.cut = true } } }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('http://localhost/orbit/JSU-1')
  const set = async () => { for (let k = 0; k < 4; k++) { const [iw, ih] = await page.evaluate(() => [innerWidth, innerHeight]); if (iw === W && ih === H) return; const { bounds } = await cdp.send('Browser.getWindowBounds', { windowId }); await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bounds.width + W - iw, height: bounds.height + H - ih } }); await page.waitForTimeout(300) } }
  await set()
  const button = page.getByRole('button', { name: 'Run', exact: true }); await button.waitFor(); await page.waitForTimeout(3000)
  const until = Date.now() + +ms
  while (Date.now() < until) {
    const n0 = await page.evaluate(() => window.__runs.length)
    await button.click()
    await page.waitForFunction((n) => window.__runs.length > n && window.__runs.at(-1).done, n0, { timeout: 20000, polling: 50 })
  }
  const runs = await page.evaluate(() => window.__runs); await context.close(); return runs
}
try {
  const all = (await Promise.all(Array.from({ length: +pages }, (_, n) => one(n)))).map((r) => r.slice(1)).flat()
  const slow = all.filter((r) => { const t = r.ev.map((e) => e[0]); return t.filter((x, i) => i && x - t[i - 1] > 800).length >= 2 })
  const passed = (r) => r.ev.filter((e) => e[1].startsWith('passed')).length, cut = all.filter((r) => r.cut)
  const end = all.map((r) => r.ev.at(-1)[0]).sort((a, b) => a - b)
  console.log(`PAD ${channel} ${browser.version()} ${mode} pages ${pages} ${dist}: window ${JSON.stringify(all[0].win)} dpr ${all[0].dpr} focus ${all.filter((r) => r.focus).length}} ${all[0].tf} ${all[0].vis}: Runs ${all.length}, SLOW ${slow.length} (${(100 * slow.length / all.length).toFixed(1)}%), cut off ${cut.length}, all 5 passed ${all.filter((r) => passed(r) === 5).length}; ms median ${end[end.length >> 1].toFixed(0)} max ${end.at(-1).toFixed(0)}`)
  writeFileSync(`/private/tmp/claude-501/s/862776131464/scratchpad/probe/pad-${channel}-${mode}-${W}x${H}-${pages}-${dist}.json`, JSON.stringify(all))
  const bad = all.find((r) => passed(r) < 5); if (bad) console.log('  one failing Run:', bad.ev.map(([t, n]) => `${t.toFixed(0)} ${n}`).join('\n     '))
  if (slow[0]) console.log('  one slow Run:', slow[0].ev.map(([t, n]) => `${t.toFixed(0)} ${n.slice(0, 300)}`).join(' | '))
} catch (e) { console.log('ERROR', e.stack.slice(0, 1500)) } finally { await browser.close() }
