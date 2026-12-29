import { expect, test } from 'pad:test'
import { cheer } from './solution'
import { loud } from './words'

test('`loud()` puts the word in capitals', () => {
  expect(loud('go'), 'the word was not in capitals').to.match(/^GO/)
})

test('`loud()` ends the word with one exclamation mark', () => {
  expect(loud('go'), 'the word did not end with one exclamation mark').to.match(/^go!$/i)
})

test('`cheer()` says the loud word twice, with a space between', () => {
  expect(cheer('go'), 'the cheer for "go" was wrong').to.equal('GO! GO!')
})
