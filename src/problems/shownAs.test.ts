import { describe, expect, it } from 'vitest'
import { MADE_UP_ORBIT, madeUpAscension } from './madeUpManifests'
import { shownAs } from './shownAs'

describe('what may be shown of a problem', () => {
  it('is its ID and title in Orbit', () => {
    expect(shownAs(MADE_UP_ORBIT)).toEqual({ id: 'MADE-UP-ORBIT', title: 'Made-up Orbit problem' })
  })

  it('is its codename in Ascension, in place of its title, and no ID', () => {
    // Made up (madeUpManifests.ts), never a real Ascension problem.
    const manifest = madeUpAscension('MADE-UP-ASCENSION', 'Vega')

    expect(shownAs(manifest)).toEqual({ id: null, title: 'Vega' })
  })
})
