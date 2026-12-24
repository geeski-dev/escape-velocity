import { format, inspect } from 'node-inspect-extracted'

/** Stands in for a value that has no text form. */
export const UNPRINTABLE = '[unprintable value]'

/** The most characters one console entry shows. */
export const ENTRY_LIMIT = 10_000

/**
 * The text of a console entry for one console call's arguments: what Node's
 * `util.format` returns for them, with the exceptions below (spec, "Console
 * entry text").
 *
 * An Error's raw stack is never shown, because it holds positions in the
 * compiled script. An Error that is the only argument is shown as its name and
 * message. An Error anywhere else is shown as Node shows one that has no stack
 * frames: `{ err: [TypeError: x is not a function] }`.
 *
 * Never throws. User code can log a value that can't be formatted: a revoked
 * proxy, an object whose own inspect method throws. The arguments are then
 * formatted one by one and joined by spaces, so only that value loses Node's
 * formatting: it is shown as `String(value)`, or as a placeholder where that
 * throws too.
 */
export function consoleEntryText(args: unknown[]): string {
  return cutAtTheLimit(textOf(args))
}

function textOf(args: unknown[]): string {
  try {
    const alone = loneError(args)
    return alone ? nameAndMessage(alone) : formatWithoutStacks(args)
  } catch {
    return args.map(textOfOne).join(' ')
  }
}

/** One argument of a call that couldn't be formatted whole. */
function textOfOne(value: unknown): string {
  try {
    return formatWithoutStacks([value])
  } catch {
    return stringOf(value)
  }
}

/**
 * The Error a console call was given as its only argument. Null for any other
 * call. Never throws: a proxy can make `instanceof` throw.
 */
export function loneError(args: unknown[]): Error | null {
  if (args.length !== 1) return null
  const [only] = args
  try {
    return only instanceof Error ? only : null
  } catch {
    return null
  }
}

function stringOf(value: unknown): string {
  try {
    return String(value)
  } catch {
    return UNPRINTABLE
  }
}

function cutAtTheLimit(text: string): string {
  if (text.length <= ENTRY_LIMIT) return text
  return `${text.slice(0, ENTRY_LIMIT)} … [entry cut at ${ENTRY_LIMIT.toLocaleString('en-US')} characters]`
}

/** An error on one line, as JavaScript itself prints one: `TypeError: x is not a function`. */
function nameAndMessage(error: Error): string {
  return Error.prototype.toString.call(error)
}

/**
 * `format`, with every Error it reaches printed as one that has no stack frames.
 *
 * The formatter reads an Error's `stack`, and has no option that leaves it out.
 * So while it runs, each Error it comes to has its stack replaced by its name
 * and message, and gets its own stack back afterwards.
 *
 * The formatter says which Errors it comes to: it calls a value's custom
 * inspect method, and carries on as usual when that returns the value itself.
 * Errors are given one for the length of the call. Finding them that way, and
 * not by walking the arguments first, covers exactly what the formatter prints:
 * a `cause`, a Map's keys, whatever another custom inspect method returns.
 *
 * Not covered: an Error from another realm, which doesn't inherit from this
 * realm's `Error.prototype`.
 */
function formatWithoutStacks(args: unknown[]): string {
  const putBack: (() => void)[] = []
  const methodBefore = Object.getOwnPropertyDescriptor(Error.prototype, inspect.custom)
  try {
    Object.defineProperty(Error.prototype, inspect.custom, {
      configurable: true,
      value(this: Error) {
        const withoutFrames = nameAndMessage(this)
        const stackBefore = Object.getOwnPropertyDescriptor(this, 'stack')
        const replaced = Reflect.defineProperty(this, 'stack', {
          configurable: true,
          writable: true,
          value: withoutFrames,
        })
        // A frozen or sealed Error keeps its stack, so the formatter can't be left to print it.
        // It is printed here, in Node's form for an Error with no stack frames. The formatter
        // shows a string returned from here as it is.
        if (!replaced) return `[${withoutFrames}]`
        putBack.push(() => {
          if (stackBefore) Object.defineProperty(this, 'stack', stackBefore)
          else Reflect.deleteProperty(this, 'stack')
        })
        return this
      },
    })
    return format(...args)
  } finally {
    attempt(() => {
      if (methodBefore) Object.defineProperty(Error.prototype, inspect.custom, methodBefore)
      else Reflect.deleteProperty(Error.prototype, inspect.custom)
    })
    // Last first: an Error printed twice had its stack replaced twice.
    for (const restore of putBack.reverse()) attempt(restore)
  }
}

/**
 * Each step of putting things back is tried on its own, so that one that throws
 * can't stop the others. User code that runs while a call is formatted can make
 * one throw, by freezing an Error whose stack has just been replaced. That Error
 * keeps its name and message as its stack, and nothing more can be done for it.
 */
function attempt(putBack: () => void): void {
  try {
    putBack()
  } catch {
    // Nothing more can be done for this one.
  }
}
