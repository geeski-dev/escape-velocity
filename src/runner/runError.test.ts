import { format } from 'node:util'
import { describe, expect, it } from 'vitest'
import { runError } from './runError'

/** An error whose `property` throws when it is read. */
function errorWithThrowing(property: 'name' | 'message' | 'stack') {
  return Object.defineProperty(new TypeError('x is broken'), property, {
    get() {
      throw new Error('thrown by the getter')
    },
  })
}

describe('what user code threw', () => {
  it('gives an error by its name, its message and its own stack', () => {
    const error = new TypeError('x is broken')
    expect(runError(error)).toEqual({
      name: 'TypeError',
      message: 'x is broken',
      stack: error.stack,
    })
  })

  it('gives a value that is not an error by its text, with no name and no stack', () => {
    expect(runError('only a string')).toEqual({ name: '', message: 'only a string', stack: null })
    expect(runError(undefined)).toEqual({ name: '', message: 'undefined', stack: null })
  })

  it('gives that text as the console would print the value, which is as Node prints it', () => {
    const thrown = () => ({ code: 7, tried: ['a', 'b'] })
    expect(runError(thrown())).toEqual({ name: '', message: format(thrown()), stack: null })
  })

  it('gives no stack for an error whose stack is not a string', () => {
    const error = Object.assign(new TypeError('x is broken'), { stack: 42 })
    expect(runError(error)).toEqual({ name: 'TypeError', message: 'x is broken', stack: null })
  })

  describe('never throws, whatever was thrown', () => {
    it('an error whose message is not a string', () => {
      const error = Object.assign(new Error('replaced'), { message: Object.create(null) })
      expect(runError(error)).toEqual({
        name: 'Error',
        message: format(Object.create(null)),
        // Node writes an error's stack when it is first read, and that throws once the message
        // can't be made a string.
        stack: null,
      })
    })

    it('an error whose message throws when read', () => {
      expect(runError(errorWithThrowing('message'))).toEqual({
        name: 'TypeError',
        message: '[unprintable value]',
        // Writing the stack, on its first read, reads the message too.
        stack: null,
      })
    })

    it('an error whose name throws when read', () => {
      expect(runError(errorWithThrowing('name'))).toEqual({
        name: '[unprintable value]',
        message: 'x is broken',
        // Writing the stack, on its first read, reads the name too.
        stack: null,
      })
    })

    it('an error whose stack throws when read', () => {
      expect(runError(errorWithThrowing('stack'))).toEqual({
        name: 'TypeError',
        message: 'x is broken',
        stack: null,
      })
    })

    it('a revoked proxy, which throws on any use', () => {
      const { proxy, revoke } = Proxy.revocable({}, {})
      revoke()
      expect(runError(proxy)).toEqual({ name: '', message: '[unprintable value]', stack: null })
    })
  })
})
