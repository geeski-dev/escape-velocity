import { clock, expect, test } from 'pad:test'
import { debounce } from './solution'

const WAIT = 100

/** Long enough for any burst to be over and any pending call to have fired. */
const LONG_AFTER = 1_000

/** An object a debounced method is called on, told apart by its name. */
interface Place {
  place: string
}

test('Trailing: fires once, `wait` ms after the last call of a burst', () => {
  let fired = 0
  const debounced = debounce(() => fired++, WAIT)

  debounced()
  clock.tick(60)
  debounced()
  clock.tick(60)
  debounced()
  clock.tick(WAIT - 1)
  expect(fired, 'fired before `wait` ms had passed since the last call').to.equal(0)

  clock.tick(1)
  expect(fired, 'had not fired exactly once when `wait` ms had passed since the last call').to.equal(1)

  clock.tick(LONG_AFTER)
  expect(fired, 'fired again after the burst').to.equal(1)
})

test('Trailing: uses the latest arguments', () => {
  const received: unknown[][] = []
  const debounced = debounce((text: string, version: number) => received.push([text, version]), WAIT)

  debounced('the first draft of a note to the crew', 1)
  debounced('the second draft of a note to the crew', 2)
  debounced('the final draft of a note to the crew', 3)
  clock.tick(LONG_AFTER)

  expect(received.length, 'had not fired long after the last call').to.be.greaterThan(0)
  expect(received.at(-1), 'the arguments received were not those of the last call').to.deep.equal([
    'the final draft of a note to the crew',
    3,
  ])
})

test('Trailing: keeps `this`', () => {
  // Places and not the objects themselves: a lost `this` is the sandbox's window, which chai
  // can't print.
  const places: unknown[] = []
  const report = debounce(function (this: Place | undefined) {
    places.push(this?.place)
  }, WAIT)
  const bridge = { place: 'bridge', report }
  const engineRoom = { place: 'engine room', report }

  bridge.report()
  engineRoom.report()
  clock.tick(LONG_AFTER)

  expect(places.length, 'had not fired long after the last call').to.be.greaterThan(0)
  expect(places.at(-1), '`this` was not the object the last call was made on').to.equal(
    'engine room',
  )
})

test('Leading: fires only on the first call of each burst, with its arguments and `this`', () => {
  const received: { place: unknown; text: string }[] = []
  const report = debounce(
    function (this: Place | undefined, text: string) {
      received.push({ place: this?.place, text })
    },
    WAIT,
    { leading: true, trailing: false },
  )
  const bridge = { place: 'bridge', report }
  const engineRoom = { place: 'engine room', report }

  bridge.report('all clear')
  expect(
    received.length,
    'had not fired exactly once right after the first call of a burst',
  ).to.equal(1)
  expect(received[0].text, 'the arguments received were not those of the first call').to.equal(
    'all clear',
  )
  expect(received[0].place, '`this` was not the object the first call was made on').to.equal(
    'bridge',
  )

  clock.tick(60)
  engineRoom.report('low on fuel')
  clock.tick(60)
  engineRoom.report('out of fuel')
  expect(received.length, 'fired again inside the burst').to.equal(1)

  clock.tick(LONG_AFTER)
  expect(
    received.length,
    'fired again after the last call of the burst, with `trailing: false`',
  ).to.equal(1)

  engineRoom.report('refuelled')
  expect(
    received.length,
    'had not fired once more right after the first call of the next burst',
  ).to.equal(2)
  expect(
    received[1].text,
    "the arguments received were not those of the next burst's first call",
  ).to.equal('refuelled')
  expect(
    received[1].place,
    "`this` was not the object the next burst's first call was made on",
  ).to.equal('engine room')
})

test('Leading and trailing: a single call fires once', () => {
  let fired = 0
  const debounced = debounce(() => fired++, WAIT, { leading: true, trailing: true })

  debounced()
  expect(fired, 'had not fired exactly once right after the call').to.equal(1)

  clock.tick(LONG_AFTER)
  expect(fired, 'a single call did not fire exactly once').to.equal(1)
})

test('`cancel()` drops the pending call', () => {
  let fired = 0
  const debounced = debounce(() => fired++, WAIT)

  debounced()
  expect(fired, 'fired before `cancel()`').to.equal(0)

  debounced.cancel()
  clock.tick(LONG_AFTER)
  expect(fired, 'fired after `cancel()`').to.equal(0)

  debounced.flush()
  expect(fired, 'fired on a `flush()` made after `cancel()`').to.equal(0)
})

test("`flush()` runs the pending call now, and it doesn't fire again later", () => {
  const received: { place: unknown; text: string }[] = []
  const report = debounce(function (this: Place | undefined, text: string) {
    received.push({ place: this?.place, text })
  }, WAIT)
  const bridge = { place: 'bridge', report }

  bridge.report('all clear')
  clock.tick(60)
  expect(received.length, 'fired before `flush()`').to.equal(0)

  bridge.report.flush()
  expect(received.length, 'had not fired exactly once right after `flush()`').to.equal(1)
  expect(received[0].text, '`flush()` did not pass the arguments of the pending call').to.equal(
    'all clear',
  )
  expect(received[0].place, '`flush()` did not keep the `this` of the pending call').to.equal(
    'bridge',
  )

  clock.tick(LONG_AFTER)
  expect(received.length, 'fired again after `flush()`').to.equal(1)
})

test('`flush()` does nothing when nothing is pending', () => {
  let fired = 0
  const debounced = debounce(() => fired++, WAIT)

  debounced.flush()
  expect(fired, '`flush()` fired before any call was made').to.equal(0)

  debounced()
  clock.tick(LONG_AFTER)
  debounced.flush()
  expect(fired, 'one call and a later `flush()` did not fire exactly once').to.equal(1)
})
