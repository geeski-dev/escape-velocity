import { expect, it } from 'vitest'
import { createRunner } from './runner'
import { log, runUntilResultsAreIn } from './testHelpers'

// Why this exists: `trackRuns` makes a Run before the first test of each file that uses it, so
// those tests all find the compiler loaded. This is the one test of a Run started on a cold compiler.
// It must stay alone in its file: a page starts the compiler once, so a second test finds it warm.

/**
 * This is the only test allowed to wait for a cold start, which has been seen to take over a
 * second, so it has a generous limit of its own. Every other test keeps its normal limit. It is
 * longer than the runner's 5-second cutoff, so a Run that hangs fails by showing "stopped".
 */
const COLD_START_LIMIT_MS = 10_000

it(
  'a Run started before the compiler has loaded emits what any other Run does',
  { timeout: COLD_START_LIMIT_MS },
  async () => {
    const events = await runUntilResultsAreIn(createRunner(), `console.log('hello')`)

    expect(events).toEqual([
      { type: 'started' },
      log('hello'),
      { type: 'loaded' },
      { type: 'plan', tests: [] },
      { type: 'tests done' },
    ])
  },
)
