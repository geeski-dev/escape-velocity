import { clock, expect, test } from 'pad:test'
import { remind } from './solution'

test('reminds once, an hour later', () => {
  const heard: string[] = []
  remind('stand up', (text) => heard.push(text))

  clock.tick(3_599_999)
  expect(heard.length, 'reminded before the hour was up').to.equal(0)

  clock.tick(1)
  expect(heard, 'did not remind once, with its text, when the hour was up').to.deep.equal([
    'stand up',
  ])
})
