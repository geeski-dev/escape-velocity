import { expect, test } from 'pad:test'
import { greet } from './solution'

test('greets by name', async () => {
  const greeting = await greet('Ada')

  expect(greeting, 'did not greet Ada by name').to.equal('Hello, Ada')
})
