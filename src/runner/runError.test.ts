import { describe, expect, it } from 'vitest'
import { errorLine, runError } from './runError'

/** An error whose `property` throws when it is read. */
function errorWithThrowing(property: 'name' | 'message') {
  return Object.defineProperty(new TypeError('x is broken'), property, {
    get() {
      throw new Error('thrown by the getter')
    },
  })
}

describe('what user code threw', () => {
  it('gives an error by its name and message', () => {
    expect(runError(new TypeError('x is broken'))).toEqual({
      name: 'TypeError',
      message: 'x is broken',
      frames: [],
    })
  })

  it('gives a value that is not an error by its text, with no name', () => {
    expect(runError('only a string')).toEqual({ name: '', message: 'only a string', frames: [] })
    expect(runError(undefined)).toEqual({ name: '', message: 'undefined', frames: [] })
  })

  describe('never throws, whatever was thrown', () => {
    it('an error whose message has no text form', () => {
      const error = Object.assign(new Error('replaced'), { message: Object.create(null) })
      expect(runError(error)).toEqual({ name: 'Error', message: '{}', frames: [] })
    })

    it('an error whose message throws when read', () => {
      expect(runError(errorWithThrowing('message'))).toEqual({
        name: 'TypeError',
        message: '[unprintable value]',
        frames: [],
      })
    })

    it('an error whose name throws when read', () => {
      expect(runError(errorWithThrowing('name'))).toEqual({
        name: '[unprintable value]',
        message: 'x is broken',
        frames: [],
      })
    })

    it('a revoked proxy, which throws on any use', () => {
      const { proxy, revoke } = Proxy.revocable({}, {})
      revoke()
      expect(runError(proxy)).toEqual({ name: '', message: '[unprintable value]', frames: [] })
    })
  })
})

describe('an error on one line', () => {
  it('joins the name and the message, and leaves out whichever is empty', () => {
    expect(errorLine({ name: 'TypeError', message: 'x is broken', frames: [] })).toBe(
      'TypeError: x is broken',
    )
    expect(errorLine({ name: 'Error', message: '', frames: [] })).toBe('Error')
    expect(errorLine({ name: '', message: 'only a string', frames: [] })).toBe('only a string')
  })
})
