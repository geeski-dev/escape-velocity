import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import './theme.css'
import { App } from './App'
import {
  currentPath,
  goTo,
  mountAt,
  option,
  optionLabels,
  pointedAt,
  screenText,
  unmountScreen,
} from './menu/testHelpers'
import { monaco } from './pad/monaco'
import { jsu1 } from './problems/JSU-1/problem'
import { madeUpReact1 } from './problems/MADE-UP-REACT-1/problem'
import { madeUpTypes1 } from './problems/MADE-UP-TYPES-1/problem'
import { MADE_UP_PROBLEMS } from './problems/madeUpProblems'
import { MADE_UP_ORBIT, madeUpAscension } from './problems/madeUpManifests'
import type { Problem } from './problems/problem'
import type { Runner } from './runner/runner'

// The routes, and what each one shows. These tests never press Run, so the compiler isn't
// loaded; the pad's own tests cover what it does with a problem.

const idleRunner: Runner = {
  prepare: () => Promise.resolve({ status: 'ready' }),
  run: () => {
    throw new Error('No test here starts a Run')
  },
}

// MADE UP FOR TESTS (madeUpManifests.ts): the Ascension pool is empty today.
const madeUpOrbit: Problem = {
  manifest: MADE_UP_ORBIT,
  starter: { 'solution.ts': '// made-up Orbit starter\n' },
  hiddenTestSource: '',
}
const vega: Problem = {
  manifest: madeUpAscension('MADE-UP-A', 'Vega'),
  starter: { 'solution.ts': '// made-up Vega starter\n' },
  hiddenTestSource: '',
}
const titan: Problem = {
  manifest: madeUpAscension('MADE-UP-B', 'Titan'),
  starter: { 'solution.ts': '// made-up Titan starter\n' },
  hiddenTestSource: '',
}
const WITH_MADE_UP = [jsu1, vega, madeUpOrbit, titan]

/** Mounts a dev build's app, the one that has the made-up route, unless told otherwise. */
const mountApp = (
  path: string,
  problems: readonly Problem[] = WITH_MADE_UP,
  isDevBuild = true,
  madeUpProblems: readonly Problem[] = [madeUpTypes1],
) =>
  mountAt(
    path,
    <App
      runner={idleRunner}
      problems={problems}
      madeUpProblems={madeUpProblems}
      isDevBuild={isDevBuild}
    />,
  )

const heading = (name: string) => page.getByRole('heading', { name, exact: true })
const link = (name: string) => page.getByRole('link', { name, exact: true })
/** What is in the pad's editor, once there is one. */
const editorText = () => expect.poll(() => monaco.editor.getEditors()[0]?.getValue())

beforeEach(async () => {
  await page.viewport(1280, 800)
  await userEvent.unhover(document.body)
})
afterEach(() => {
  unmountScreen()
  localStorage.clear()
})

describe('the main menu', () => {
  it('is what the app opens on, with Orbit and Ascension', () => {
    mountApp('/')

    expect(optionLabels()).toEqual(['Orbit', 'Ascension'])
    expect(pointedAt()).toEqual(['Orbit'])
  })

  it('opens each pool', async () => {
    mountApp('/')
    await userEvent.keyboard('{Enter}')
    expect(currentPath()).toBe('/orbit')

    goTo('/')
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(currentPath()).toBe('/ascension')
  })

  it('stays put on Escape', async () => {
    mountApp('/')

    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/')
  })
})

describe('the Orbit list', () => {
  it('shows the ID and title of each Orbit problem, in the order they are listed in code', () => {
    mountApp('/orbit')

    expect(optionLabels()).toEqual([
      'JSU-1 Debounce with cancel and flush',
      'MADE-UP-ORBIT Made-up Orbit problem',
    ])
  })

  it('goes back to the main menu with Escape', async () => {
    mountApp('/orbit')

    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/')
  })
})

describe('the Ascension list', () => {
  it('shows codenames, and no title or ID', () => {
    mountApp('/ascension')

    expect(optionLabels()).toEqual(['Vega', 'Titan'])
    expect(screenText()).not.toMatch(/made-up/i)
  })

  it('says that there are no problems yet, with no arrow, when the pool is empty', () => {
    mountApp('/ascension', [jsu1])

    expect(page.getByText('No Ascension problems yet.', { exact: true }).element()).toBeVisible()
    expect(optionLabels()).toEqual([])
  })

  it('goes back to the main menu with its link', async () => {
    mountApp('/ascension')

    await link('Back to main menu').click()

    expect(currentPath()).toBe('/')
  })

  it('starts the arrow on the first option when it takes the Orbit list\'s place', async () => {
    mountApp('/orbit')
    await userEvent.keyboard('{ArrowDown}')

    goTo('/ascension')

    expect(pointedAt()).toEqual(['Vega'])
  })
})

describe('a problem\'s own URL', () => {
  it('opens an Orbit problem in the pad, by its ID', async () => {
    mountApp('/orbit/JSU-1')

    expect(heading('Debounce with cancel and flush').element()).toBeVisible()
    await editorText().toBe(jsu1.starter['solution.ts'])
  })

  it('opens an Ascension problem by its codename, with no title or ID on the screen', async () => {
    mountApp('/ascension/vega')

    expect(heading('Vega').element()).toBeVisible()
    await editorText().toBe(vega.starter['solution.ts'])
    expect(screenText()).not.toContain('Made-up Ascension problem')
    expect(screenText()).not.toContain('MADE-UP-A')
  })

  it.each([
    ['Orbit', '/orbit', 'JSU-1 Debounce with cancel and flush', '/orbit/JSU-1'],
    ['Ascension', '/ascension', 'Titan', '/ascension/titan'],
  ])('is where choosing the problem in the %s list leads', async (_, list, label, path) => {
    mountApp(list)

    await option(label).click()

    expect(currentPath()).toBe(path)
  })

  it.each([
    ['Orbit', '/orbit/JSU-1', '/orbit'],
    ['Ascension', '/ascension/vega', '/ascension'],
  ])('has a link back to the %s list', async (pool, path, list) => {
    mountApp(path)

    await link(`Back to ${pool}`).click()

    expect(currentPath()).toBe(list)
  })

  it('does not go back on Escape', async () => {
    mountApp('/orbit/JSU-1')

    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/orbit/JSU-1')
  })
})

describe('the made-up route', () => {
  it('lists the made-up problems, and none from the pools', () => {
    mountApp('/made-up')

    expect(heading('Made-up').element()).toBeVisible()
    expect(optionLabels()).toEqual(['MADE-UP-TYPES-1 Made-up: say it loudly'])
  })

  it('opens the problem chosen in its list, in the pad', async () => {
    mountApp('/made-up')

    await userEvent.keyboard('{Enter}')

    expect(currentPath()).toBe('/made-up/MADE-UP-TYPES-1')
    expect(heading('Made-up: say it loudly').element()).toBeVisible()
    await editorText().toBe(madeUpTypes1.starter['solution.ts'])
  })

  it('opens the made-up React problem by its URL', async () => {
    mountApp('/made-up/MADE-UP-REACT-1', WITH_MADE_UP, true, MADE_UP_PROBLEMS)

    expect(heading('Made-up: teach a parrot').element()).toBeVisible()
    await editorText().toBe(madeUpReact1.starter['App.tsx'])
  })

  it('has a way back from the pad to its list, and from its list to the main menu', async () => {
    mountApp('/made-up/MADE-UP-TYPES-1')

    await link('Back to Made-up').click()
    expect(currentPath()).toBe('/made-up')
    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/')
  })

  it.each(['/orbit', '/orbit/MADE-UP-TYPES-1', '/ascension'])(
    'is the only place for them: %s shows none',
    (path) => {
      mountApp(path, [jsu1])

      expect(screenText()).not.toMatch(/made-up/i)
    },
  )

  it.each(['/made-up', '/made-up/MADE-UP-TYPES-1'])(
    'is not in a production build: %s is not found',
    (path) => {
      mountApp(path, [jsu1], false)

      expect(heading('Not found').element()).toBeVisible()
      expect(screenText()).not.toMatch(/made-up/i)
    },
  )
})

describe('moving from one problem to another', () => {
  it('opens the second one\'s starter, then the first one\'s own draft', async () => {
    localStorage.setItem('escape-velocity:draft:JSU-1/solution.ts', '// my JSU-1 draft')
    mountApp('/orbit/JSU-1')
    await editorText().toBe('// my JSU-1 draft')

    // Straight from pad to pad, as Back and Forward can go.
    goTo('/orbit/MADE-UP-ORBIT')
    await editorText().toBe(madeUpOrbit.starter['solution.ts'])
    monaco.editor.getEditors()[0].setValue('// my made-up draft')
    goTo('/orbit/JSU-1')

    await editorText().toBe('// my JSU-1 draft')
    expect(localStorage.getItem('escape-velocity:draft:JSU-1/solution.ts')).toBe('// my JSU-1 draft')
  })
})

describe('a URL the app doesn\'t know', () => {
  it.each([
    ['a path with no screen', '/no/such/path'],
    ['a problem ID that doesn\'t exist', '/orbit/NO-SUCH-ID'],
    ['a codename that no problem holds', '/ascension/rigel'],
    ['an Ascension problem\'s ID', '/ascension/MADE-UP-A'],
    ['an Ascension problem\'s ID, in Orbit', '/orbit/MADE-UP-A'],
    ['a made-up problem that doesn\'t exist', '/made-up/NO-SUCH-ID'],
    ['a real problem\'s ID, on the made-up route', '/made-up/JSU-1'],
  ])('shows the not-found screen for %s', async (_, path) => {
    mountApp(path)

    expect(heading('Not found').element()).toBeVisible()
    await link('Back to main menu').click()

    expect(currentPath()).toBe('/')
  })
})
