import { matchRoutes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { problemRoutes } from './problemRoutes'

/** What a build shows at a URL: whose problems, and the list or one of them. `null` for nothing. */
function shownAt(url: string, isDevBuild: boolean) {
  const route = matchRoutes(problemRoutes(isDevBuild), url)?.at(-1)?.route
  return route ? [route.area, route.shows] : null
}

describe('the made-up problems', () => {
  it('have a list and a route for each problem in a dev build', () => {
    expect(shownAt('/made-up', true)).toEqual(['made-up', 'list'])
    expect(shownAt('/made-up/MADE-UP-TYPES-1', true)).toEqual(['made-up', 'problem'])
  })

  it('have neither in a production build', () => {
    expect(shownAt('/made-up', false)).toBeNull()
    expect(shownAt('/made-up/MADE-UP-TYPES-1', false)).toBeNull()
    expect(JSON.stringify(problemRoutes(false))).not.toMatch(/made-up/i)
  })
})

describe('the pools', () => {
  it.each([
    ['a dev build', true],
    ['a production build', false],
  ])('have a list and a route for each problem in %s', (_, isDevBuild) => {
    expect(shownAt('/orbit', isDevBuild)).toEqual(['orbit', 'list'])
    expect(shownAt('/orbit/JSU-1', isDevBuild)).toEqual(['orbit', 'problem'])
    expect(shownAt('/ascension', isDevBuild)).toEqual(['ascension', 'list'])
    expect(shownAt('/ascension/vega', isDevBuild)).toEqual(['ascension', 'problem'])
  })
})
