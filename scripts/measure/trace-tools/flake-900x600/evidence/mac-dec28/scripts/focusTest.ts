import { expect, test } from 'pad:test'
function box(log: string[], name: string, t0: number) {
  const el = document.createElement('input')
  for (const type of ['focus', 'blur']) el.addEventListener(type, (e) => log.push(`${type} ${name} +${(performance.now() - t0).toFixed(1)}ms trusted=${e.isTrusted}`))
  document.body.append(el)
  return el
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
test('timing', async () => {
  const log: string[] = [], t0 = performance.now()
  const a = box(log, 'A', t0), b = box(log, 'B', t0)
  log.push(`before: hasFocus=${document.hasFocus()}`)
  a.focus(); log.push(`A.focus() returned +${(performance.now() - t0).toFixed(1)}ms active=${document.activeElement === a} hasFocus=${document.hasFocus()}`)
  await wait(400)
  log.push(`400 ms later: hasFocus=${document.hasFocus()}`)
  const t1 = performance.now() - t0
  b.focus(); log.push(`B.focus() called +${t1.toFixed(1)}ms returned +${(performance.now() - t0).toFixed(1)}ms active=${document.activeElement === b}`)
  await wait(200)
  expect.fail(log.join(' | '))
})
