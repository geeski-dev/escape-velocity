import { expect, test } from 'pad:test'
async function frames(ms: number, each: (n: number) => void) {
  const from = performance.now(), at: number[] = []
  while (performance.now() - from < ms) { at.push(await new Promise<number>(requestAnimationFrame)); each(at.length) }
  return { frames: at.length, at: at.slice(0, 9).map((t) => Math.round(t - from)) }
}
test('still', async () => {
  console.log('@@still ' + JSON.stringify(await frames(1500, () => {})))
  expect(1).to.equal(1)
})
test('moving', async () => {
  const box = document.createElement('div')
  Object.assign(box.style, { position: 'fixed', right: '0', bottom: '0', width: '50px', height: '50px', background: 'red' })
  document.body.append(box)
  console.log('@@moving ' + JSON.stringify(await frames(2000, (n) => { box.style.right = `${n % 200}px` })))
  expect(1).to.equal(1)
})
