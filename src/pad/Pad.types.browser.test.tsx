import { describe, expect, it } from 'vitest'
import { madeUpTypes1 } from '../problems/MADE-UP-TYPES-1/problem'
import referenceSolution from '../problems/MADE-UP-TYPES-1/reference/solution.ts?raw'
import { TEST_NAMES } from '../problems/MADE-UP-TYPES-1/testNames'
import { TYPE_ROW_NAMES } from '../problems/MADE-UP-TYPES-1/typeRowNames'
import { madeUpTypes2 } from '../problems/MADE-UP-TYPES-2/problem'
import { pollRun } from '../runner/testHelpers'
import {
  asShown,
  bottomTabText,
  codeIn,
  mountPad,
  openTab,
  padOnProblem,
  press,
  runButton,
  scriptedRunner,
  setUpPadTests,
  status,
  tabText,
  testOutputLine,
  testOutputPanel,
  testRows,
} from './testHelpers'

// What the pad shows of a type check. The rows' wording and the counts are tested in
// runView.test.ts, and what a check finds in typeChecker.test.ts.

setUpPadTests()

describe('a Run on a problem that checks types', () => {
  it('ends with the type rows after the runtime rows, from a real check of what is in the editor', async () => {
    // The other file is the starter's, whose function returns nothing: a type error of its own.
    await padOnProblem(madeUpTypes1, `${referenceSolution}\nexport const size: number = 'big'\n`)

    press('Run')

    await pollRun(() => testRows().map(([name]) => name)).toEqual(
      [...TEST_NAMES, ...TYPE_ROW_NAMES].map(asShown),
    )
    const [typesCheck, ...blocks] = testRows().slice(TEST_NAMES.length)
    expect(typesCheck).toEqual([
      'Types check',
      'failed',
      "solution.ts:7:14: Type 'string' is not assignable to type 'number'.",
      expect.stringMatching(/^words\.ts:3:\d+: /),
    ])
    expect(blocks.map(([, label]) => label)).toEqual(['passed', 'passed'])
    await expect.element(status()).not.toHaveTextContent('checking types')
  })

  it('says that the types are being checked until the rows arrive, and switches no tab for them', async () => {
    const { runner, send } = scriptedRunner()
    mountPad(runner, madeUpTypes2)
    await expect.element(runButton()).toBeEnabled()

    press('Run')
    send({ type: 'started' })
    send({ type: 'loaded' })
    send({ type: 'plan', tests: ['Your file loads'] })
    send({ type: 'test', name: 'Your file loads', result: 'passed' })
    send({ type: 'tests done' })

    expect(testRows()).toEqual([
      ['Your file loads', 'passed'],
      ['Types check', 'checking…'],
    ])
    expect(testOutputLine('1 of 1 passed · checking types').element()).toBeVisible()
    expect(bottomTabText()).toBe('Test output 1/1 · checking')
    expect(status().element().textContent).toBe(
      'Sandbox live: listening for late output · checking types',
    )

    openTab('Console')
    send({
      type: 'types',
      rows: [
        { name: 'Types check', passed: true, messages: [] },
        {
          name: 'has a `lid`',
          passed: false,
          messages: [{ file: null, position: null, text: 'Not every `Kettle` has one.' }],
        },
      ],
    })

    expect(bottomTabText()).toBe('Console')
    expect(tabText('Test output')).toBe('Test output 2/3')
    expect(status().element().textContent).toBe('Sandbox live: listening for late output')
    openTab('Test output')
    expect(testRows()).toEqual([
      ['Your file loads', 'passed'],
      ['Types check', 'passed'],
      ['has a lid', 'failed', 'Not every Kettle has one.'],
    ])
    expect(codeIn(testOutputPanel())).toEqual(['lid', 'Kettle'])
  })

  it('says after Stop that the types were not checked', async () => {
    const { runner, send } = scriptedRunner()
    mountPad(runner, madeUpTypes2)
    await expect.element(runButton()).toBeEnabled()
    press('Debug')
    send({ type: 'started' })
    send({ type: 'loaded' })
    send({ type: 'plan', tests: ['Your file loads'] })
    send({ type: 'test', name: 'Your file loads', result: 'passed' })
    send({ type: 'tests done' })

    press('Stop')

    expect(testRows()).toEqual([
      ['Your file loads', 'passed'],
      ['Types not checked: you stopped the Run', 'stopped'],
    ])
    expect(status().element().textContent).toBe('Stopped by you')
  })
})
