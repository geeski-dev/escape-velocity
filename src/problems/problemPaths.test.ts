import { describe, expect, it } from 'vitest'
import { CODENAMES } from './codenames'
import { MADE_UP_ORBIT, madeUpAscension } from './madeUpManifests'
import type { Manifest, Problem } from './problem'
import { codenameSlug, madeUpProblemPath, poolPath, problemAt, problemPath } from './problemPaths'

// The Ascension pool is empty, so these use made-up problems (madeUpManifests.ts), never real ones.
const MADE_UP_ASCENSION = madeUpAscension('MADE-UP-ASCENSION', 'Vega')

const problem = (manifest: Manifest): Problem => ({ manifest, starter: {}, hiddenTestSource: '' })
const orbit = problem(MADE_UP_ORBIT)
const ascension = problem(MADE_UP_ASCENSION)
const PROBLEMS = [orbit, ascension]

describe('a codename in a URL', () => {
  it('is lowercased, with hyphens for spaces', () => {
    // Made up: no name on the list has a space today.
    expect(codenameSlug('Made Up Name')).toBe('made-up-name')
  })

  it('differs for every name on the list', () => {
    expect(new Set(CODENAMES.map(codenameSlug)).size).toBe(CODENAMES.length)
  })
})

describe('the path of a pool or a problem', () => {
  it('is the mode for a pool', () => {
    expect(poolPath('orbit')).toBe('/orbit')
    expect(poolPath('ascension')).toBe('/ascension')
  })

  it('holds the problem ID in Orbit', () => {
    expect(problemPath(MADE_UP_ORBIT)).toBe('/orbit/MADE-UP-ORBIT')
  })

  it('holds the codename in Ascension, and no ID', () => {
    expect(problemPath(MADE_UP_ASCENSION)).toBe('/ascension/vega')
  })

  it('holds the ID on the made-up route, whichever pool the problem is written as', () => {
    expect(madeUpProblemPath(MADE_UP_ORBIT)).toBe('/made-up/MADE-UP-ORBIT')
    expect(madeUpProblemPath(MADE_UP_ASCENSION)).toBe('/made-up/MADE-UP-ASCENSION')
  })
})

describe('the problem at a path', () => {
  it('is found by its ID in Orbit and by its codename in Ascension', () => {
    expect(problemAt(PROBLEMS, 'orbit', 'MADE-UP-ORBIT')).toBe(orbit)
    expect(problemAt(PROBLEMS, 'ascension', 'vega')).toBe(ascension)
  })

  it.each([
    ['an ID no problem has', 'orbit', 'NO-SUCH-ID'],
    ['a codename no problem holds', 'ascension', 'titan'],
    ['an Ascension problem by its ID', 'ascension', 'MADE-UP-ASCENSION'],
    ['an Ascension problem by its ID, in Orbit', 'orbit', 'MADE-UP-ASCENSION'],
    ['an Orbit problem by its ID, in Ascension', 'ascension', 'MADE-UP-ORBIT'],
  ] as const)('is nothing for %s', (_, pool, segment) => {
    expect(problemAt(PROBLEMS, pool, segment)).toBeUndefined()
  })
})
