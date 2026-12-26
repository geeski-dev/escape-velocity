import { describe, expect, it } from 'vitest'
import { MADE_UP_ORBIT } from './madeUpManifests'
import type { Manifest } from './problem'

// These are type checks: `pnpm typecheck` fails if a line under `@ts-expect-error` compiles.
// The assertions only give each test something to run.
describe('a codename in the manifest', () => {
  it('is required on an Ascension problem', () => {
    // @ts-expect-error: an Ascension problem with no codename.
    const missing: Manifest = { ...MADE_UP_ORBIT, pool: 'ascension' }

    expect(missing.pool).toBe('ascension')
  })

  it('is refused on an Orbit problem', () => {
    // @ts-expect-error: an Orbit problem with a codename.
    const stray: Manifest = { ...MADE_UP_ORBIT, codename: 'Vega' }

    expect(stray.pool).toBe('orbit')
  })

  it('is refused if it is not on the list', () => {
    // @ts-expect-error: a name the list doesn't hold.
    const offList: Manifest = { ...MADE_UP_ORBIT, pool: 'ascension', codename: 'Not on the list' }

    expect(offList.pool).toBe('ascension')
  })
})
