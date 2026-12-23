import { describe, expect, it } from 'vitest'
import { textSpans } from './textSpans'

describe('the spans of a line of text', () => {
  it('has a backtick span as code, without its backticks', () => {
    expect(textSpans('Call `cancel()` first')).toEqual([
      { style: 'plain', text: 'Call ' },
      { style: 'code', text: 'cancel()' },
      { style: 'plain', text: ' first' },
    ])
  })

  it('has a double-asterisk span as bold, without its asterisks', () => {
    expect(textSpans('after the **last** call')).toEqual([
      { style: 'plain', text: 'after the ' },
      { style: 'bold', text: 'last' },
      { style: 'plain', text: ' call' },
    ])
  })

  it('leaves text with neither as typed', () => {
    const typed = "It doesn't fire again: 2 * 3 is *six*, <b>not</b> _five_ # [x](y)"

    expect(textSpans(typed)).toEqual([{ style: 'plain', text: typed }])
  })

  it('leaves a mark that is never closed as typed', () => {
    expect(textSpans('a ` on its own')).toEqual([{ style: 'plain', text: 'a ` on its own' }])
    expect(textSpans('a ** on its own')).toEqual([{ style: 'plain', text: 'a ** on its own' }])
  })

  it('does not nest: the marks of one are left as typed inside the other', () => {
    expect(textSpans('`2 ** 3 ** 4`')).toEqual([{ style: 'code', text: '2 ** 3 ** 4' }])
    expect(textSpans('**not `code`**')).toEqual([{ style: 'bold', text: 'not `code`' }])
  })

  it('has no spans for empty text', () => {
    expect(textSpans('')).toEqual([])
  })
})
