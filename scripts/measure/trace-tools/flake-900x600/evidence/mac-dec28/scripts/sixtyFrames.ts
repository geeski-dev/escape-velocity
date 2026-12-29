import { expect, test } from 'pad:test'
// Probe for ticket 49: a box at the sandbox's bottom right moves in each of 60 frames.
test('sixty frames', async () => {
  const box = document.createElement('div')
  Object.assign(box.style, { position: 'fixed', right: '0', bottom: '0', width: '100px', height: '100px', background: 'white' })
  document.body.append(box)
  const from = performance.now(), at: number[] = []
  for (let n = 1; n <= 60; n += 1) { box.style.right = n + 'px'; at.push(await new Promise<number>(requestAnimationFrame)) }
  const waits = at.map((t, i) => (i ? t - at[i - 1] : t - from))
  const repeats = waits.filter((w, i) => i && w === 0).length
  console.log('@@sixty ' + JSON.stringify({ frames: at.length, ms: Math.round(performance.now() - from), longest: Math.round(Math.max(...waits)), repeats, dpr: devicePixelRatio, rate: Math.round(1000 / (waits.slice(1).sort((a, b) => a - b)[29] || 1)) }))
  expect(at.length).to.equal(60)
})
