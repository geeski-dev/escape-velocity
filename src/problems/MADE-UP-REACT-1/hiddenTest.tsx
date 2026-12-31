import { clock, expect, render, screen, test, user } from 'pad:test'
import { App } from './App'

const saying = () => screen.getByRole('status').textContent

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label)

test('the heading names the parrot', () => {
  const { rerender } = render(<App name="Polly" />)
  expect(screen.getByRole('heading').textContent, 'the first name was wrong').to.equal('Polly the parrot')

  rerender(<App name="Kiwi" />)
  expect(screen.getByRole('heading').textContent, 'the second name was wrong').to.equal('Kiwi the parrot')
})

test('Tab goes from `Word` to `How`, and each keeps what is typed in it', async () => {
  render(<App name="Polly" />)

  await user.click(field('Word'))
  await user.keyboard('Hello{Tab}loudly')

  expect(field('Word').value, 'the word was wrong').to.equal('Hello')
  expect(field('How').value, 'how to say it was wrong').to.equal('loudly')
})

test('a click on `Teach` makes the parrot say the lesson a second later', async () => {
  render(<App name="Polly" />)
  await user.type(field('Word'), 'Hello')
  await user.type(field('How'), 'loudly')

  await user.click(screen.getByRole('button', { name: 'Teach' }))
  clock.tick(999)
  expect(saying(), 'before the second was over').to.equal('Nothing yet')

  clock.tick(1)
  expect(saying(), 'once the second was over').to.equal('Hello, loudly')
})

test('Enter teaches the parrot too', async () => {
  render(<App name="Polly" />)
  await user.type(field('Word'), 'Goodbye')

  await user.type(field('How'), 'softly{Enter}')
  await clock.tickAsync(1_000)

  expect(saying(), 'a second after Enter').to.equal('Goodbye, softly')
})

// The app mounts twice under StrictMode, so a listener nobody removes hears each key twice.
test('each press of Escape startles the parrot once', async () => {
  render(<App name="Polly" />)
  expect(screen.queryByText('Startled: 0'), 'before the first press').to.not.equal(null)

  await user.keyboard('{Escape}')
  expect(screen.queryByText('Startled: 1'), 'after one press').to.not.equal(null)

  await user.keyboard('{Escape}')
  expect(screen.queryByText('Startled: 2'), 'after two presses').to.not.equal(null)
})
