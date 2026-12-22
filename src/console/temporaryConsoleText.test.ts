import { describe, expect, it } from 'vitest'
import { temporaryConsoleText } from './temporaryConsoleText'

describe('temporary console formatting', () => {
  it('prints strings and numbers as they are', () => {
    expect(temporaryConsoleText('hello "world"')).toBe('hello "world"')
    expect(temporaryConsoleText(42)).toBe('42')
    expect(temporaryConsoleText(-0.5)).toBe('-0.5')
    expect(temporaryConsoleText(NaN)).toBe('NaN')
  })

  it('prints other values as JSON', () => {
    expect(temporaryConsoleText({ a: 1, b: ['x', null] })).toBe('{"a":1,"b":["x",null]}')
    expect(temporaryConsoleText([1, 'two'])).toBe('[1,"two"]')
    expect(temporaryConsoleText(true)).toBe('true')
    expect(temporaryConsoleText(null)).toBe('null')
  })

  describe('never throws on a value JSON cannot handle', () => {
    it('undefined', () => {
      expect(temporaryConsoleText(undefined)).toBe('undefined')
    })

    it('a function', () => {
      function namedForTheTest() {}
      expect(temporaryConsoleText(namedForTheTest)).toContain('namedForTheTest')
    })

    it('a bigint', () => {
      expect(temporaryConsoleText(10n)).toBe('10')
    })

    it('a circular reference', () => {
      const circular: { self?: unknown } = {}
      circular.self = circular
      expect(temporaryConsoleText(circular)).toBe('[object Object]')
    })

    it('a value that String() cannot handle either', () => {
      const nullPrototypeCycle: { self?: unknown } = Object.create(null)
      nullPrototypeCycle.self = nullPrototypeCycle
      expect(temporaryConsoleText(nullPrototypeCycle)).toBe('[unprintable value]')
    })
  })
})
