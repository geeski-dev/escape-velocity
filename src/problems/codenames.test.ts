import { describe, expect, it } from 'vitest'
import { CODENAMES, codenameErrors, RETIRED_CODENAMES, type Codename } from './codenames'
import { MADE_UP_ORBIT, madeUpAscension } from './madeUpManifests'
import { PROBLEMS } from './problems'

describe('the codename list', () => {
  it('holds 50 names, each once', () => {
    expect(CODENAMES).toHaveLength(50)
    expect(new Set(CODENAMES).size).toBe(50)
  })
})

// The Ascension pool is empty, so these use made-up problems (madeUpManifests.ts), never real ones.
describe('codenameErrors, on made-up problems', () => {
  it('finds nothing wrong when the Ascension problems hold the first names, one each', () => {
    const manifests = [madeUpAscension('A', 'Titan'), MADE_UP_ORBIT, madeUpAscension('B', 'Vega')]

    expect(codenameErrors(manifests)).toEqual([])
  })

  it('finds nothing wrong when no problem holds a codename', () => {
    expect(codenameErrors([MADE_UP_ORBIT])).toEqual([])
  })

  it('reports a name that two problems share', () => {
    const manifests = [madeUpAscension('A', 'Vega'), madeUpAscension('B', 'Vega')]

    expect(codenameErrors(manifests)).toEqual(['"Vega" is held by 2 problems.'])
  })

  it('reports each name skipped before the last one held', () => {
    const manifests = [madeUpAscension('A', 'Vega'), madeUpAscension('B', 'Europa')]

    expect(codenameErrors(manifests)).toEqual([
      '"Titan" is skipped: no problem holds it.',
      '"Rigel" is skipped: no problem holds it.',
    ])
  })

  it('reports a name that is not on the list', () => {
    // The type refuses this name; the cast stands in for one that got past it.
    const offList = 'Not on the list' as Codename
    const manifests = [madeUpAscension('A', 'Vega'), madeUpAscension('B', offList)]

    expect(codenameErrors(manifests)).toEqual(['"Not on the list" is not on the list.'])
  })
})

describe('codenameErrors, with retired names', () => {
  it('finds nothing wrong when a retired name stands between two held ones', () => {
    const manifests = [madeUpAscension('A', 'Vega'), madeUpAscension('B', 'Rigel')]

    expect(codenameErrors(manifests, ['Titan'])).toEqual([])
  })

  it('finds nothing wrong when every name taken so far is retired', () => {
    expect(codenameErrors([MADE_UP_ORBIT], ['Vega', 'Titan'])).toEqual([])
  })

  it('reports a retired name that a problem holds', () => {
    const manifests = [madeUpAscension('A', 'Vega'), madeUpAscension('B', 'Titan')]

    expect(codenameErrors(manifests, ['Titan'])).toEqual([
      '"Titan" is retired: no problem may hold it.',
    ])
  })

  it('reports each name skipped before the last one retired', () => {
    const manifests = [madeUpAscension('A', 'Vega')]

    expect(codenameErrors(manifests, ['Rigel'])).toEqual([
      '"Titan" is skipped: no problem holds it.',
    ])
  })

  it('reports a retired name that is not on the list', () => {
    // The type refuses this name; the cast stands in for one that got past it.
    const offList = 'Not on the list' as Codename
    const manifests = [madeUpAscension('A', 'Vega')]

    expect(codenameErrors(manifests, [offList])).toEqual(['"Not on the list" is not on the list.'])
  })

  it('reports a name that is retired twice', () => {
    const manifests = [madeUpAscension('A', 'Vega')]

    expect(codenameErrors(manifests, ['Titan', 'Titan'])).toEqual(['"Titan" is retired 2 times.'])
  })
})

describe('the real problems', () => {
  // The content skill copies the next unused name into each new Ascension problem; this keeps it honest.
  it('hold the first codenames on the list, one each, with the retired names', () => {
    const manifests = PROBLEMS.map(({ manifest }) => manifest)

    expect(codenameErrors(manifests, RETIRED_CODENAMES)).toEqual([])
  })
})
