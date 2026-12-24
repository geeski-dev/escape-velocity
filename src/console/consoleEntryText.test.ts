import { format } from 'node:util'
import { describe, expect, it } from 'vitest'
import { consoleEntryText, ENTRY_LIMIT, UNPRINTABLE } from './consoleEntryText'

class Point {
  x = 1
  y = 2
}

function circular() {
  const loop: { name: string; self?: unknown } = { name: 'loop' }
  loop.self = loop
  return loop
}

// The list is the spec's ("Testing Decisions", seam 3). Every expected text comes from the
// local Node's own `util.format`, never from a string written here.
describe('the text of a console entry', () => {
  it.each<[string, unknown[]]>([
    ['primitives', [1, -0, 10n, true, null, undefined, Symbol('s'), NaN]],
    ['a string alone', ['hello "world"']],
    ['a string inside a structure', [{ said: "it's", list: ['a'] }]],
    ['nesting past the depth limit', [{ a: { b: { c: { d: { e: 1 } } } } }]],
    ['an array of six items', [[1, 2, 3, 4, 5, 6]]],
    ['an array of seven items', [[1, 2, 3, 4, 5, 6, 7]]],
    [
      'a Map',
      [
        new Map<unknown, unknown>([
          ['a', 1],
          [{ k: 1 }, [1, 2]],
        ]),
      ],
    ],
    ['a Set', [new Set([1, 'two', { three: 3 }])]],
    ['a Date', [new Date(Date.UTC(2026, 0, 1))]],
    ['a function', [function named() {}, () => {}]],
    ['a class instance', [new Point()]],
    ['a circular reference', [circular()]],
    ['several arguments', ['point', 3, { x: 1, y: [2, null] }, undefined]],
    ['a format specifier', ['%s is %d years old: %j', 'Ann', 42, { a: 1 }, 'and more']],
    ['no arguments', []],
  ])('is what Node prints for %s', (_, args) => {
    expect(consoleEntryText(args)).toBe(format(...args))
  })
})

// The exceptions are the spec's ("Console entry text"). A raw stack holds positions in the
// compiled script, so it is never shown.
describe('an Error that is the only argument', () => {
  it('is shown as its name and message, with no stack', () => {
    expect(consoleEntryText([new TypeError('x is not a function')])).toBe(
      'TypeError: x is not a function',
    )
  })

  it('is shown as its name alone when it has no message', () => {
    expect(consoleEntryText([new RangeError()])).toBe('RangeError')
  })
})

describe('an Error anywhere else', () => {
  const error = () => new TypeError('x is not a function')

  /** Each gives the arguments of one console call, and the Errors among them. */
  const calls: [string, () => { args: unknown[]; errors: Error[] }][] = [
    [
      'inside an object',
      () => {
        const err = error()
        return { args: [{ err }], errors: [err] }
      },
    ],
    [
      'inside an array',
      () => {
        const err = error()
        return { args: [[err]], errors: [err] }
      },
    ],
    [
      'after a string',
      () => {
        const err = error()
        return { args: ['failed', err], errors: [err] }
      },
    ],
    [
      'three levels down',
      () => {
        const err = error()
        return { args: [{ a: { b: { c: err } } }], errors: [err] }
      },
    ],
    [
      "as another Error's cause",
      () => {
        const cause = error()
        const outer = new Error('outer', { cause })
        return { args: ['failed', outer], errors: [outer, cause] }
      },
    ],
    [
      'with properties of its own',
      () => {
        const err = Object.assign(error(), { code: 'E_BROKEN' })
        return { args: [{ err }], errors: [err] }
      },
    ],
    [
      'twice in one call',
      () => {
        const err = error()
        return { args: [[err, err], err], errors: [err] }
      },
    ],
  ]

  // No expected text is written here either: it is what the local Node prints for the same
  // arguments once each Error's stack is only its name and message.
  it.each(calls)('is shown as Node shows an error with no stack frames: %s', (_, call) => {
    const { args, errors } = call()
    for (const each of errors) each.stack = `${each.name}: ${each.message}`
    const asNodePrintsIt = format(...args)

    const text = consoleEntryText(call().args)

    expect(text).toBe(asNodePrintsIt)
    expect(text).toContain('[TypeError: x is not a function]')
  })

  it.each(calls)('is left with the stack it had: %s', (_, call) => {
    const { args, errors } = call()
    const stacks = errors.map((each) => each.stack)

    consoleEntryText(args)

    expect(errors.map((each) => each.stack)).toEqual(stacks)
    expect(stacks[0]).toContain('\n    at ')
  })

  it('leaves no trace on Error.prototype', () => {
    const before = Reflect.ownKeys(Error.prototype)

    consoleEntryText(calls[0][1]().args)

    expect(Reflect.ownKeys(Error.prototype)).toEqual(before)
  })

  // Found by ticket 13's code review. Ticket 14 reads an Error's stack to find its frames.
  describe('when one Error cannot be given its stack back', () => {
    /**
     * A call with two Errors and a value whose inspect method freezes the second
     * one. That happens while the call is formatted, so after the second Error's
     * stack has been replaced, and from then on nothing can put it back.
     */
    function callThatFreezesItsSecondError() {
      const first = new Error('first')
      const second = new Error('second')
      const freezer = {
        [Symbol.for('nodejs.util.inspect.custom')]() {
          Object.freeze(second)
          return 'froze it'
        },
      }
      return { first, second, args: ['errors:', first, second, freezer] }
    }

    it('still gives every other Error its own', () => {
      const { first, args } = callThatFreezesItsSecondError()
      const stackBefore = first.stack

      consoleEntryText(args)

      expect(first.stack).toBe(stackBefore)
      expect(stackBefore).toContain('\n    at ')
    })

    it('still leaves no trace on Error.prototype', () => {
      const before = Reflect.ownKeys(Error.prototype)

      consoleEntryText(callThatFreezesItsSecondError().args)

      expect(Reflect.ownKeys(Error.prototype)).toEqual(before)
    })

    it('still prints the call as Node would', () => {
      const forNode = callThatFreezesItsSecondError()
      forNode.first.stack = 'Error: first'
      forNode.second.stack = 'Error: second'

      expect(consoleEntryText(callThatFreezesItsSecondError().args)).toBe(format(...forNode.args))
    })
  })

  // Found by ticket 13's second code review. A frozen or sealed Error can't have its stack
  // replaced, so the module prints its name and message itself.
  describe('when its stack cannot be replaced', () => {
    const cases: [string, (error: Error) => Error][] = [
      ['frozen', Object.freeze],
      ['sealed', Object.seal],
    ]

    it.each(cases)('is still shown as Node shows an error with no stack frames: %s', (_, fix) => {
      const forNode = error()
      forNode.stack = `${forNode.name}: ${forNode.message}`
      const asNodePrintsIt = format({ err: forNode })

      const text = consoleEntryText([{ err: fix(error()) }])

      expect(text).toBe(asNodePrintsIt)
      expect(text).toBe('{ err: [TypeError: x is not a function] }')
    })

    it.each(cases)('is shown that way after other values too: %s', (_, fix) => {
      const forNode = error()
      forNode.stack = `${forNode.name}: ${forNode.message}`
      const asNodePrintsIt = format('failed', { code: 7 }, forNode)

      const text = consoleEntryText(['failed', { code: 7 }, fix(error())])

      expect(text).toBe(asNodePrintsIt)
      expect(text).toContain('[TypeError: x is not a function]')
    })

    it.each(cases)('is left with the stack it had: %s', (_, fix) => {
      const fixed = fix(error())
      const stackBefore = fixed.stack

      consoleEntryText([{ err: fixed }])

      expect(fixed.stack).toBe(stackBefore)
      expect(stackBefore).toContain('\n    at ')
    })
  })
})

describe('an entry longer than 10,000 characters', () => {
  const CUT_MARKER = ' … [entry cut at 10,000 characters]'

  it('is cut there, with a marker that says so', () => {
    expect(ENTRY_LIMIT).toBe(10_000)
    expect(consoleEntryText(['x'.repeat(10_001)])).toBe('x'.repeat(10_000) + CUT_MARKER)
  })

  it('is cut wherever the length comes from: several arguments, or one large value', () => {
    const fromSeveral = consoleEntryText(['a'.repeat(6_000), 'b'.repeat(6_000)])
    const fromOneValue = consoleEntryText([Array.from({ length: 100 }, () => 'c'.repeat(200))])

    expect(fromSeveral).toBe('a'.repeat(6_000) + ' ' + 'b'.repeat(3_999) + CUT_MARKER)
    expect(fromOneValue).toHaveLength(10_000 + CUT_MARKER.length)
    expect(fromOneValue.endsWith(CUT_MARKER)).toBe(true)
  })

  it('is not cut at exactly 10,000 characters', () => {
    const text = 'x'.repeat(10_000)
    expect(consoleEntryText([text])).toBe(text)
  })
})

describe('a value whose formatting throws', () => {
  /** The formatter calls this method to format the value, so formatting it throws. */
  const throwsWhenFormatted = () => ({
    [Symbol.for('nodejs.util.inspect.custom')]() {
      throw new Error('thrown while formatting')
    },
  })

  /** Throws on any use, `String()` included. */
  function revokedProxy() {
    const { proxy, revoke } = Proxy.revocable({}, {})
    revoke()
    return proxy
  }

  it('falls back to String(value)', () => {
    expect(consoleEntryText([throwsWhenFormatted()])).toBe('[object Object]')
  })

  it('falls back to a fixed placeholder when String(value) throws too', () => {
    expect(UNPRINTABLE).toBe('[unprintable value]')
    expect(consoleEntryText([revokedProxy()])).toBe(UNPRINTABLE)
  })

  // Only the argument that can't be formatted loses Node's formatting.
  it('still shows the other arguments of the call as Node prints them', () => {
    const settings = () => ({ retries: 3, hosts: ['a', 'b'], nested: { deep: { deeper: {} } } })

    expect(consoleEntryText(['before', settings(), revokedProxy()])).toBe(
      `before ${format(settings())} ${UNPRINTABLE}`,
    )
    expect(consoleEntryText([throwsWhenFormatted(), settings(), 'after'])).toBe(
      `[object Object] ${format(settings())} after`,
    )
  })

  it('falls back for each argument of the call, joined by spaces', () => {
    expect(consoleEntryText(['before', throwsWhenFormatted(), 3, revokedProxy()])).toBe(
      `before [object Object] 3 ${UNPRINTABLE}`,
    )
  })

  it('still leaves no trace on Error.prototype', () => {
    const before = Reflect.ownKeys(Error.prototype)

    consoleEntryText([throwsWhenFormatted()])

    expect(Reflect.ownKeys(Error.prototype)).toEqual(before)
  })

  it('gives a lone Error whose name throws when read the placeholder', () => {
    const error = Object.defineProperty(new Error('x'), 'name', {
      get() {
        throw new Error('thrown by the getter')
      },
    })
    expect(consoleEntryText([error])).toBe(UNPRINTABLE)
  })
})
