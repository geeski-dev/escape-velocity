// Does a real, frontmost Chrome window send the focus event in the test sandbox? Ticket 49.
// argv: <built pad's folder> [headless]. Drives your Chrome over its own protocol, not Playwright, which fakes focus.
// The pad must be built with JSU-1 running `drawnProblem` (see patchpad.py). A fresh profile; the window closes by itself.
import { spawn, execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
const OSCLICK = new URL('./osclick.js', import.meta.url).pathname
const D = resolve(process.argv[2]), headless = process.argv[3] === 'headless'
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.wasm': 'application/wasm', '.ttf': 'font/ttf' }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [`--user-data-dir=${mkdtempSync(join(tmpdir(), 'focus-'))}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--window-size=1300,900', ...(headless ? ['--headless=new'] : []), 'about:blank'])
const front = () => { try { return +(execFileSync('sh', ['-c', 'lsappinfo info -only pid $(lsappinfo front)'], { encoding: 'utf8' }).match(/pid"?\s*=\s*(\d+)/)?.[1] ?? 0) } catch { return 0 } }
try {
  const base = await new Promise((ok, no) => { let t = ''; chrome.stderr.on('data', (d) => { t += d; const m = t.match(/ws:\/\/([^/\s]+)/); if (m) ok(m[1]) }); setTimeout(() => no(new Error('Chrome did not start')), 10000) })
  const target = (await (await fetch(`http://${base}/json`)).json()).find((t) => t.type === 'page')
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
  let id = 0; const waiting = new Map()
  const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) return waiting.get(m.id)?.(m.result ?? m.error)
    if (m.method === 'Fetch.requestPaused') { const p = new URL(m.params.request.url).pathname, f = p !== '/' && existsSync(D + p) ? D + p : `${D}/index.html`
      send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: types[extname(f)] ?? 'application/octet-stream' }], body: readFileSync(f).toString('base64') }) } }
  const js = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.value
  await send('Page.enable'); await send('Fetch.enable', { patterns: [{ urlPattern: 'http://localhost/*' }] })
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__got = []; { const Real = MessageChannel; window.MessageChannel = class extends Real { constructor() { super(); this.port1.addEventListener('message', (m) => { const e = m.data?.event; if (e?.type === 'test') __got.push([e.name.slice(0, 40), e.result, e.detail ?? e.message ?? '']); if (e?.type === 'tests done') __got.done = true }) } } }` })
  await send('Page.navigate', { url: 'http://localhost/orbit/JSU-1' })
  const find = `[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Run' && !b.disabled)`
  for (let k = 0; k < 100 && !(await js(`!!${find}`)); k++) await sleep(100)
  await sleep(1500)
  for (let run = 1; run <= 3; run++) {
    await js('__got.length = 0; __got.done = false')
    const at = await js(`(() => { const r = ${find}.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`)
    const inFront = front() === chrome.pid, focused = await js('document.hasFocus()')
    const [gx, gy] = await js(`[screenX + ${at[0]}, screenY + outerHeight - innerHeight + ${at[1]}]`)
    await js('window.__click = null; addEventListener("click", (e) => (window.__click ??= { trusted: e.isTrusted, screen: [e.screenX, e.screenY], on: e.target.closest("button")?.textContent.trim() }), { capture: true, once: true })')
    console.log('  ', execFileSync('osascript', ['-l', 'JavaScript', OSCLICK, String(gx), String(gy)], { encoding: 'utf8' }).trim())
    for (let k = 0; k < 140 && !(await js('__got.done')); k++) await sleep(50)
    console.log(`Run ${run}: Chrome ${headless ? 'headless' : inFront ? 'IN FRONT' : 'NOT in front: this Run answers nothing'}, page has focus ${focused}, window ${await js('[innerWidth, innerHeight].join("x")')}`)
    console.log('   the click:', JSON.stringify(await js('window.__click')))
    for (const [name, result, detail] of await js('[...__got]')) console.log(`   ${result} ${name} ${detail}`)
    await sleep(500)
  }
} catch (e) { console.log('ERROR', e.message) } finally { chrome.kill() }
