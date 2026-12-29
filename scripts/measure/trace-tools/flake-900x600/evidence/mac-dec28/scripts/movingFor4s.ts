import { expect, test } from 'pad:test'
// Probe for ticket 49's typing check: the page changes in every frame for 4 s, then the test ends.
test('moves for 4 s', async () => {
  const box = document.createElement('div')
  Object.assign(box.style, { position: 'fixed', right: '0', bottom: '0', width: '200px', height: '200px', background: 'white' })
  document.body.append(box)
  console.log('@@go')
  const from = performance.now()
  let n = 0
  while (performance.now() - from < 4000) { box.style.right = (n++ % 300) + 'px'; await new Promise(requestAnimationFrame) }
  console.log('@@end')
  expect(n).to.be.greaterThan(0)
})
