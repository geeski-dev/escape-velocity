import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import '../theme.css'
import { Menu } from './Menu'
import { currentPath, mountAt, option, pointedAt, screenText, unmountScreen } from './testHelpers'

const OPTIONS = [
  { to: '/one', label: 'One' },
  { to: '/two', label: 'Two' },
  { to: '/three', label: 'Three' },
]

const mountMenu = () => mountAt('/', <Menu title="Made-up menu" options={OPTIONS} />)

beforeEach(async () => {
  await page.viewport(1280, 800)
  // Away from the options, so that no test starts with the mouse on one.
  await userEvent.unhover(document.body)
})
afterEach(unmountScreen)

describe('the arrow', () => {
  it('starts on the first option', () => {
    mountMenu()

    expect(pointedAt()).toEqual(['One'])
  })

  it('moves down and up with the arrow keys', async () => {
    mountMenu()

    await userEvent.keyboard('{ArrowDown}')
    expect(pointedAt()).toEqual(['Two'])
    await userEvent.keyboard('{ArrowUp}')

    expect(pointedAt()).toEqual(['One'])
  })

  it('wraps from the last option to the first, and from the first to the last', async () => {
    mountMenu()

    await userEvent.keyboard('{ArrowUp}')
    expect(pointedAt()).toEqual(['Three'])
    await userEvent.keyboard('{ArrowDown}')

    expect(pointedAt()).toEqual(['One'])
  })

  it('follows Tab and Shift+Tab', async () => {
    mountMenu()

    await userEvent.keyboard('{Tab}')
    expect(pointedAt()).toEqual(['Two'])
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')

    expect(pointedAt()).toEqual(['One'])
  })

  it('moves to an option the mouse is moved over', async () => {
    mountMenu()

    await option('Three').hover()

    expect(pointedAt()).toEqual(['Three'])
  })

  it('stays on the first option when a menu opens under a mouse at rest', async () => {
    mountMenu()
    await option('Three').hover()
    unmountScreen()

    // The same menu in the same place, so the mouse is on the third option again.
    mountMenu()
    await expect.poll(() => option('Three').element().matches(':hover')).toBe(true)

    expect(pointedAt()).toEqual(['One'])
  })

  it('is hidden from screen readers', () => {
    mountMenu()

    expect(option('One').element()).toHaveAccessibleName('One')
  })
})

describe('the arrow after a click on blank space', () => {
  /** Puts the arrow on the second option, then takes the focus from it with a click. */
  async function clickBlankSpace() {
    mountMenu()
    await userEvent.keyboard('{ArrowDown}')
    await page.getByRole('main').click({ position: { x: 900, y: 600 } })
    // Or the click proved nothing.
    expect(document.activeElement).toBe(document.body)
  }

  it('stays on the option it was on', async () => {
    await clickBlankSpace()

    expect(pointedAt()).toEqual(['Two'])
  })

  it('is at the option that Enter opens', async () => {
    await clickBlankSpace()

    await userEvent.keyboard('{Enter}')

    expect(currentPath()).toBe('/two')
  })

  it.each([
    ['Down', '{ArrowDown}', 'Three'],
    ['Up', '{ArrowUp}', 'One'],
  ])('carries on from there with %s', async (_, key, expected) => {
    await clickBlankSpace()

    await userEvent.keyboard(key)

    expect(pointedAt()).toEqual([expected])
  })
})

describe('an option', () => {
  it('opens with Enter when the arrow is at it', async () => {
    mountMenu()

    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(currentPath()).toBe('/two')
  })

  it('opens with a click', async () => {
    mountMenu()

    await option('Three').click()

    expect(currentPath()).toBe('/three')
  })

  it('is a real link', () => {
    mountMenu()

    expect(option('Two').element()).toHaveAttribute('href', '/two')
  })
})

describe('a menu with a screen before it', () => {
  const BACK = { to: '/before', label: 'Back to before' }
  const mountWithBack = () =>
    mountAt('/menu', <Menu title="Made-up menu" options={OPTIONS} back={BACK} />)

  it('goes back with Escape', async () => {
    mountWithBack()

    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/before')
  })

  it('goes back with its link, which is not one of the options', async () => {
    mountWithBack()
    expect(option('Back to before').query()).toBeNull()

    await page.getByRole('link', { name: 'Back to before' }).click()

    expect(currentPath()).toBe('/before')
  })

  it('keeps the arrow on the last option while its link has the focus, and Enter goes back', async () => {
    mountWithBack()

    await userEvent.keyboard('{Tab}{Tab}{Tab}')
    await expect.element(page.getByRole('link', { name: 'Back to before' })).toHaveFocus()
    expect(pointedAt()).toEqual(['Three'])
    await userEvent.keyboard('{Enter}')

    expect(currentPath()).toBe('/before')
  })
})

describe('a menu with no screen before it', () => {
  it('does nothing on Escape', async () => {
    mountAt('/menu', <Menu title="Made-up menu" options={OPTIONS} />)

    await userEvent.keyboard('{Escape}')

    expect(currentPath()).toBe('/menu')
    expect(pointedAt()).toEqual(['One'])
  })
})

describe('a menu with no options', () => {
  it('says so, and shows no arrow', async () => {
    mountAt('/', <Menu title="Made-up menu" options={[]} emptyText="Nothing here yet." />)

    await userEvent.keyboard('{ArrowDown}')

    await expect.element(page.getByText('Nothing here yet.')).toBeVisible()
    expect(screenText()).not.toContain('>')
  })
})
