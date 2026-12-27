import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import '../theme.css'
import { manifest as jsu1 } from '../problems/JSU-1/manifest'
import { madeUpAscension } from '../problems/madeUpManifests'
import type { Manifest } from '../problems/problem'
import { ProblemPanel } from './ProblemPanel'

/** The problem panel's minimum width, which it has in the pad's narrow layout. */
const NARROWEST = 220

let root: Root | undefined
let box: HTMLElement | undefined

/** Mounts the problem panel on its own, in a box as wide as its column ever gets narrow. */
function mountPanel(manifest: Manifest) {
  box = document.createElement('div')
  box.style.width = `${NARROWEST}px`
  document.body.append(box)
  root = createRoot(box)
  flushSync(() => root?.render(<ProblemPanel manifest={manifest} />))
  return box
}

afterEach(() => {
  root?.unmount()
  box?.remove()
  root = undefined
  box = undefined
})

/** The tag of everything in the box that is wider than the room it has. */
const tooWide = (within: HTMLElement) =>
  Array.from(within.querySelectorAll('*'))
    .filter((element) => element.scrollWidth > element.clientWidth)
    .map((element) => element.localName)

describe('the problem panel at its narrowest', () => {
  // Nowhere to break it: it fits only if the panel breaks it anywhere.
  const UNBROKEN = 'x'.repeat(400)

  /** JSU-1 with the unbroken string in each kind of text the panel wraps. */
  const LONG_WORDED: Manifest = {
    ...jsu1,
    prompt: `${jsu1.prompt} ${UNBROKEN}`,
    contract: `${jsu1.contract}\n${UNBROKEN}`,
    contractNotes: [...jsu1.contractNotes, UNBROKEN],
    core: [...jsu1.core, UNBROKEN],
  }

  it('wraps a long unbroken string in the prompt, the contract, a contract note and a Core line', () => {
    const mounted = mountPanel(LONG_WORDED)
    const panel = page.getByRole('region', { name: 'Problem' }).element()

    expect(panel.getBoundingClientRect().width).toBe(NARROWEST)
    // The string is shown in all four places.
    expect(panel.textContent.split(UNBROKEN)).toHaveLength(5)
    expect(tooWide(mounted)).toEqual([])
  })
})

describe('what the problem panel calls the problem', () => {
  const panelText = () => page.getByRole('region', { name: 'Problem' }).element().textContent

  it('is its ID and title in Orbit', () => {
    mountPanel(jsu1)

    expect(page.getByRole('heading', { name: jsu1.title }).element()).toBeVisible()
    expect(panelText()).toContain('JSU-1')
  })

  it('is its codename in Ascension, with no title and no ID', () => {
    // Made up (madeUpManifests.ts), never a real Ascension problem.
    const manifest = madeUpAscension('MADE-UP-ASCENSION', 'Vega')
    mountPanel(manifest)

    expect(panelText()).not.toContain(manifest.title)
    expect(panelText()).not.toContain('MADE-UP-ASCENSION')
    expect(page.getByRole('heading', { name: 'Vega' }).element()).toBeVisible()
  })
})
