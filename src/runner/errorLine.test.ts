import { describe, expect, it } from 'vitest'
import { errorLine } from './errorLine'

describe('an error on one line', () => {
  it('joins the name and the message, and leaves out whichever is empty', () => {
    expect(errorLine({ name: 'TypeError', message: 'x is broken', frames: [] })).toBe(
      'TypeError: x is broken',
    )
    expect(errorLine({ name: 'Error', message: '', frames: [] })).toBe('Error')
    expect(errorLine({ name: '', message: 'only a string', frames: [] })).toBe('only a string')
  })
})
