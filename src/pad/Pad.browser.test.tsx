import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import '../theme.css'
import { Pad } from './Pad'

let root: Root | undefined
let container: HTMLElement | undefined

function mountPad() {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  root.render(<Pad />)
}

afterEach(() => {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
})

describe('the pad shell', () => {
  it('shows a text box, a Run control and a console area', async () => {
    mountPad()

    await expect.element(page.getByRole('textbox', { name: 'Code' })).toBeVisible()
    await expect.element(page.getByRole('button', { name: 'Run' })).toBeVisible()
    await expect.element(page.getByRole('log', { name: 'Console' })).toBeVisible()
  })
})
