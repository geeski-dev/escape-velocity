/**
 * Node's own `util.format`, which the console entry text tests compare against.
 * The app's type-check doesn't load Node's types, so this declares the one
 * function those tests use. Only tests in the Node project may import it.
 */
declare module 'node:util' {
  export function format(...args: unknown[]): string
}
