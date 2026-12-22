import { describe, expect, it } from 'vitest'
import { failedAssertion } from './failedAssertion'

// The form of chai's text is the spec's ("Inside a Run"), checked there on chai 6.3.0.
const CHAI_TEXT = 'fired before the wait elapsed: expected 1 to equal +0'

describe('a failed assertion', () => {
  it("splits chai's text into the assertion's own message and the detail", () => {
    expect(failedAssertion(CHAI_TEXT, 'fired before the wait elapsed')).toEqual({
      message: 'fired before the wait elapsed',
      detail: 'expected 1 to equal +0',
    })
  })

  it('cuts after the whole message, even one with a colon in it', () => {
    expect(failedAssertion('calls: too many: expected 2 to equal 1', 'calls: too many')).toEqual({
      message: 'calls: too many',
      detail: 'expected 2 to equal 1',
    })
  })

  it.each([
    ['no message was noted', undefined],
    ['the noted message is empty', ''],
    ['the text starts with another message', 'fired twice'],
    ['the text only begins like the noted message', 'fired before'],
  ])('is all message, with no detail, when %s', (_, noted) => {
    expect(failedAssertion(CHAI_TEXT, noted)).toEqual({ message: CHAI_TEXT, detail: null })
  })
})
