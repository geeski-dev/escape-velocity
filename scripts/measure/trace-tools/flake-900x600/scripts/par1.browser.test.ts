import { afterEach, expect, it } from 'vitest'
import { commands, page } from 'vitest/browser'
import { drawnProblem } from './fixtures/drawnProblem/problem'
import { createRunner, type RunEvent } from './runner'
import { trackRuns } from './testHelpers'
import { WATCH } from './watched'

const env = import.meta.env
interface Cond { name: string; sizes: [number, number][]; settle?: string; style?: Record<string, string>; ms?: number; keepRaf?: boolean }
const CONDS: Cond[] = JSON.parse(env.VITE_CONDS)
const C = CONDS[(Number(/par(\d+)/.exec(import.meta.url)![1]) - 1) % CONDS.length]
const MS = Number(env.VITE_MS ?? 50000)
const CUTOFF = Number(env.VITE_CUTOFF ?? 5000)
const SETTLE = C.settle ?? 'none'
const SIZES = C.sizes
const NAME = env.VITE_NAME + '_' + C.name
const { start, discardRuns } = trackRuns(createRunner())
afterEach(() => { discardRuns(); document.body.innerHTML = '' })

const abs = () => performance.timeOrigin + performance.now()
const problem = { ...drawnProblem, hiddenTestSource: drawnProblem.hiddenTestSource.replace("import { expect, test } from 'pad:test'", (m) => m + '\n' + WATCH) }
const sizes = () => ({ win: [innerWidth, innerHeight], top: [top!.innerWidth, top!.innerHeight], outer: [top!.outerWidth, top!.outerHeight] })
const placed = () => {
  const f = document.querySelector('iframe'); if (!f) return null
  const r = f.getBoundingClientRect()
  return { rect: [r.width, r.height], tf: getComputedStyle(f).transform }
}
const resizes: object[] = []
top!.addEventListener('resize', () => resizes.push({ who: 'top', t: abs(), ...sizes() }))
window.addEventListener('resize', () => resizes.push({ who: 'win', t: abs(), ...sizes() }))

const rows: string[] = []
const part = Math.random().toString(36).slice(2, 8)
const save = () => commands.writeFile(`out/${NAME}-${part}.jsonl`, rows.join('\n') + '\n')

it('probe', { timeout: 3_600_000 }, async () => {
  expect(problem.hiddenTestSource).toContain('@@')
  const stopAt = performance.now() + MS
  for (let i = 0; performance.now() < stopAt; i++) for (const [w, h] of SIZES) {
    resizes.length = 0
    const asked = abs()
    await page.viewport(w, h)
    const answered = abs(), atAnswer = sizes()
    if (SETTLE.startsWith('wait')) await new Promise((r) => setTimeout(r, Number(SETTLE.slice(4))))
    if (SETTLE === 'frames') for (let k = 0; k < 2; k++) await new Promise(requestAnimationFrame)
    let made: object | null = null
    const mo = new MutationObserver(() => { const f = document.querySelector('iframe'); if (!made && f) { if (C.style) Object.assign(f.style, C.style); made = { t: abs(), ...sizes(), ...placed() } } })
    mo.observe(document.body, { childList: true })
    const t0 = abs()
    const { events, ended } = start('', problem, CUTOFF)
    const seen: Record<string, unknown>[] = []
    let atCreate: object | null = null
    const poll = setInterval(() => {}, 1e6)
    const orig = events.push.bind(events)
    events.push = (e: RunEvent) => {
      if (e.type === 'console' && e.text.startsWith('@@')) {
        const m = JSON.parse(e.text.slice(2)); seen.push({ ...m, heard: abs() })
        if (m.kind === 'create' && m.rootless) atCreate = { heard: abs(), ...sizes(), ...placed() }
      } else if (e.type === 'test') seen.push({ kind: 'test', name: e.name, result: e.result, heard: abs(), msg: e.result === 'failed' ? e.message + ' ' + e.detail : undefined })
      return orig(e)
    }
    await ended
    clearInterval(poll); mo.disconnect()
    const last = events.at(-1)!.type
    const failed = events.filter((e) => e.type === 'test' && e.result === 'failed').length
    rows.push(JSON.stringify({ NAME, i, size: [w, h], last, failed, passed: events.filter((e) => e.type === 'test' && e.result === 'passed').length, asked, answered, atAnswer, t0, made, atCreate, end: abs(), resizes: [...resizes], seen }))
    discardRuns(); document.body.innerHTML = ''
    if (last === 'stopped' || rows.length % 30 === 0) await save()
  }
  await save()
})
