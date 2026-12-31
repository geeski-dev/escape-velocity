import { describe, expect, it } from 'vitest'
import { OUTPUT_CAPPED_NOTICE } from '../console/outputCap'
import type { CompileError, RunEvent } from '../runner/runner'
import { log, logged } from '../runner/testHelpers'
import {
  afterEvent,
  afterStop,
  checkingTypes,
  consoleErrorSummary,
  DEBUG_RUN_PRESSED,
  endingWithTests,
  hasNotedMessage,
  NO_RUN,
  RUN_PRESSED,
  statusNote,
  tabAfterEvent,
  testOutputLabel,
  type BottomTab,
  type RunView,
  type TestOutputView,
} from './runView'

const STARTED: RunEvent = { type: 'started' }
const LOADED: RunEvent = { type: 'loaded' }
const PLAN: RunEvent = { type: 'plan', tests: ['adds'] }
const TESTS_DONE: RunEvent = { type: 'tests done' }
const STOPPED: RunEvent = { type: 'stopped' }
const DID_NOT_START: RunEvent = { type: 'did not start' }
const LOAD_ERROR: RunEvent = {
  type: 'load error',
  error: { name: 'TypeError', message: 'x is broken', frames: [] },
}

/** What the pad shows once Run is pressed and these events have arrived. */
const viewAfter = (...events: RunEvent[]) => events.reduce(afterEvent, RUN_PRESSED)

/** What the pad shows once Debug is pressed and these events have arrived. */
const debugViewAfter = (...events: RunEvent[]) => events.reduce(afterEvent, DEBUG_RUN_PRESSED)

const consoleAfter = (...events: RunEvent[]) => viewAfter(...events).consoleGroups

/** Two places in the user's file, as the runner gives them, and as the pad shows them. */
const FRAMES = [
  { file: 'solution.ts', line: 7, column: 11 },
  { file: 'solution.ts', line: 3, column: 5 },
]
const FRAME_LINES = ['solution.ts:7:11', 'solution.ts:3:5']

const UNCAUGHT: RunEvent = {
  type: 'uncaught',
  error: { name: 'Error', message: 'from a timer', frames: [] },
}

/** A group of `console.log` entries, as the view holds it. */
const group = (testName: string | null, ...texts: string[]) => ({
  testName,
  entries: texts.map((text) => ({ level: 'log', text, frames: [] })),
})

const ungroupedError = (text: string, frames: string[] = []) => ({
  testName: null,
  entries: [{ level: 'error', text, frames }],
})

// The states are the spec's ("What the panels show", "Run control and status").
describe('the status', () => {
  it('is idle before the first Run', () => {
    expect(NO_RUN.status).toBe('idle')
  })

  it.each<[string, string, RunEvent[]]>([
    ['loading', 'Run is pressed', []],
    ['loading', 'the sandbox starts', [STARTED]],
    ['testing', 'the file has loaded', [STARTED, LOADED]],
    ['testing', 'the plan arrives', [STARTED, LOADED, PLAN]],
    [
      'testing',
      'a test reports',
      [STARTED, LOADED, PLAN, { type: 'test', name: 'adds', result: 'passed' }],
    ],
    ['live', 'the tests are done', [STARTED, LOADED, PLAN, TESTS_DONE]],
    ['live', 'the file threw while loading', [STARTED, LOAD_ERROR]],
    ['didNotCompile', 'the code did not compile', [{ type: 'compile error', errors: [] }]],
    [
      'didNotCompile',
      'the code is missing an export the tests import',
      [
        {
          type: 'compile error',
          errors: [{ file: 'solution.ts', position: null, text: 'a', missingExport: true }],
        },
      ],
    ],
    ['stoppedWhileLoading', 'the cutoff comes before the file has loaded', [STARTED, STOPPED]],
    ['stopped', 'the cutoff comes during the tests', [STARTED, LOADED, PLAN, STOPPED]],
    ['stopped', 'the cutoff comes after the tests', [STARTED, LOADED, PLAN, TESTS_DONE, STOPPED]],
    ['stopped', 'the cutoff comes after a load error', [STARTED, LOAD_ERROR, STOPPED]],
    ['didNotStart', 'the sandbox did not start', [DID_NOT_START]],
  ])('is "%s" once %s', (status, _, events) => {
    expect(viewAfter(...events).status).toBe(status)
  })

  // An ordinary Run of a `react-ts` problem.
  it.each<[string, string, RunEvent[]]>([
    ['testing', 'the plan arrives', [STARTED, LOADED, PLAN]],
    ['testsFinished', 'the tests are done', [STARTED, LOADED, PLAN, TESTS_DONE]],
    ['live', 'the file threw while loading', [STARTED, LOAD_ERROR]],
    ['stopped', 'the cutoff comes during the tests', [STARTED, LOADED, PLAN, STOPPED]],
  ])('is "%s" in a Run whose sandbox ends with its tests, once %s', (status, _, events) => {
    expect(events.reduce(afterEvent, endingWithTests(RUN_PRESSED)).status).toBe(status)
  })

  describe('in a Debug Run', () => {
    it.each<[string, string, RunEvent[]]>([
      ['loading', 'Debug is pressed', []],
      ['debugging', 'the sandbox starts', [STARTED]],
      ['debugging', 'the file has loaded', [STARTED, LOADED]],
      [
        'debugging',
        'a test reports',
        [STARTED, LOADED, PLAN, { type: 'test', name: 'adds', result: 'passed' }],
      ],
      ['debugging', 'the tests are done', [STARTED, LOADED, PLAN, TESTS_DONE]],
      ['debugging', 'the file threw while loading', [STARTED, LOAD_ERROR]],
      ['didNotCompile', 'the code did not compile', [{ type: 'compile error', errors: [] }]],
      ['didNotStart', 'the sandbox did not start', [DID_NOT_START]],
    ])('is "%s" once %s', (status, _, events) => {
      expect(debugViewAfter(...events).status).toBe(status)
    })

    it.each<[string, RunEvent[]]>([
      ['while the file loads', [STARTED]],
      ['during the tests', [STARTED, LOADED, PLAN]],
      ['after the tests', [STARTED, LOADED, PLAN, TESTS_DONE]],
      ['after a load error', [STARTED, LOAD_ERROR]],
    ])('is "stoppedByYou" once the user stops it %s', (_, events) => {
      expect(afterStop(debugViewAfter(...events)).status).toBe('stoppedByYou')
    })
  })
})

// Every text and label is the spec's ("What the panels show", "Test output panel").
describe('the test output panel', () => {
  const testOutputAfter = (...events: RunEvent[]) => viewAfter(...events).testOutput

  const message = (text: string, summary = '') => ({ type: 'message', text, summary })

  const THREE_TESTS: RunEvent[] = [
    STARTED,
    LOADED,
    { type: 'plan', tests: ['adds', 'subtracts', 'divides'] },
  ]
  const ADDS_PASSED: RunEvent = { type: 'test', name: 'adds', result: 'passed' }
  const SUBTRACTS_FAILED: RunEvent = {
    type: 'test',
    name: 'subtracts',
    result: 'failed',
    message: 'was off by one',
    detail: 'expected 1 to equal 2',
    error: null,
  }
  const DIVIDES_THREW: RunEvent = {
    type: 'test',
    name: 'divides',
    result: 'failed',
    message: 'RangeError: by zero',
    detail: null,
    error: { name: 'RangeError', message: 'by zero', frames: [] },
  }

  const row = (name: string, label: string | null) => ({
    name,
    label,
    message: null,
    detail: null,
    frames: [],
  })
  const SUBTRACTS_ROW = {
    name: 'subtracts',
    label: 'failed',
    message: 'was off by one',
    detail: 'expected 1 to equal 2',
    frames: [],
  }

  it('says "Run to see results" before the first Run', () => {
    expect(NO_RUN.testOutput).toEqual(message('Run to see results'))
  })

  it.each<[string, RunEvent[]]>([
    ['Run is pressed', []],
    ['the file has loaded', [STARTED, LOADED]],
  ])('is empty once %s, until the plan arrives', (_, events) => {
    expect(testOutputAfter(...events)).toEqual(message(''))
  })

  const MISSING_EXPORT: CompileError = {
    file: 'solution.ts',
    position: null,
    text: 'No export named a.',
    missingExport: true,
  }
  const SYNTAX_ERROR: CompileError = {
    file: 'solution.ts',
    position: { line: 1, column: 7 },
    text: 'Unexpected "="',
    missingExport: false,
  }
  const MISSING_EXPORT_LINE =
    'Tests did not run: your file is missing an export the tests import. The console names it.'

  it.each<[string, string, RunEvent[]]>([
    [
      'the code did not compile',
      'Tests did not run: your code did not compile.',
      [{ type: 'compile error', errors: [] }],
    ],
    [
      'the code did not compile, for a reason that is not a missing export',
      'Tests did not run: your code did not compile.',
      [{ type: 'compile error', errors: [SYNTAX_ERROR] }],
    ],
    [
      'one compile error is a missing export and another is not',
      'Tests did not run: your code did not compile.',
      [{ type: 'compile error', errors: [MISSING_EXPORT, SYNTAX_ERROR] }],
    ],
    [
      'the one compile error is a missing export',
      MISSING_EXPORT_LINE,
      [{ type: 'compile error', errors: [MISSING_EXPORT] }],
    ],
    [
      'every compile error is a missing export',
      MISSING_EXPORT_LINE,
      [{ type: 'compile error', errors: [MISSING_EXPORT, MISSING_EXPORT] }],
    ],
    [
      'the file threw while loading',
      'Tests did not run: your file threw an error while loading.',
      [STARTED, LOAD_ERROR],
    ],
    [
      'the file threw while loading, after the cutoff too',
      'Tests did not run: your file threw an error while loading.',
      [STARTED, LOAD_ERROR, STOPPED],
    ],
    [
      'the cutoff came while the file was still loading',
      'Tests did not run: your file did not finish loading before the sandbox was stopped.',
      [STARTED, STOPPED],
    ],
    ['the sandbox did not start', 'Tests did not run: the sandbox did not start.', [DID_NOT_START]],
  ])('says why the tests did not run when %s, with the summary "Did not run"', (_, text, events) => {
    expect(testOutputAfter(...events)).toEqual(message(text, 'Did not run'))
  })

  it('lists the tests in plan order once the plan arrives, the first "running" and the rest with no label', () => {
    expect(testOutputAfter(...THREE_TESTS)).toEqual({
      type: 'results',
      summary: '0 of 3 passed',
      rows: [row('adds', 'running'), row('subtracts', null), row('divides', null)],
    })
  })

  it('fills in each row as its test reports, labels the next "running", and counts the ones that passed', () => {
    expect(testOutputAfter(...THREE_TESTS, ADDS_PASSED, SUBTRACTS_FAILED)).toEqual({
      type: 'results',
      summary: '1 of 3 passed',
      rows: [row('adds', 'passed'), SUBTRACTS_ROW, row('divides', 'running')],
    })
  })

  it('has no row "running" once every test has reported', () => {
    const done = [...THREE_TESTS, ADDS_PASSED, SUBTRACTS_FAILED, DIVIDES_THREW, TESTS_DONE]

    expect(testOutputAfter(...done)).toMatchObject({
      rows: [{ label: 'passed' }, { label: 'failed' }, { label: 'failed' }],
    })
  })

  it('labels the test in progress "running" in a Debug Run too', () => {
    expect(debugViewAfter(...THREE_TESTS, ADDS_PASSED).testOutput).toMatchObject({
      rows: [{ label: 'passed' }, { label: 'running' }, { label: null }],
    })
  })

  it('shows no detail for a test that failed because code threw', () => {
    expect(testOutputAfter(...THREE_TESTS, DIVIDES_THREW)).toMatchObject({
      rows: [
        {},
        {},
        { name: 'divides', label: 'failed', message: 'RangeError: by zero', detail: null, frames: [] },
      ],
    })
  })

  it('shows the frames of what a test threw, in stack order', () => {
    const threw: RunEvent = {
      ...DIVIDES_THREW,
      error: { name: 'RangeError', message: 'by zero', frames: FRAMES },
    }

    expect(testOutputAfter(...THREE_TESTS, threw)).toMatchObject({
      rows: [{ frames: [] }, { frames: [] }, { frames: FRAME_LINES }],
    })
  })

  describe("a row's message", () => {
    /** Whether each row's message is one the hidden test noted, in plan order. */
    const noted = (testOutput: TestOutputView) =>
      testOutput.type === 'results' ? testOutput.rows.map(hasNotedMessage) : []

    // chai's whole text, as the runner gives it when the assertion had no message of its own.
    const DIVIDES_FAILED_UNNOTED: RunEvent = {
      type: 'test',
      name: 'divides',
      result: 'failed',
      message: 'expected 1 to equal 2',
      detail: null,
      error: null,
    }

    it('is the noted message when an assertion failed and left a detail', () => {
      expect(noted(testOutputAfter(...THREE_TESTS, SUBTRACTS_FAILED))).toEqual([false, true, false])
    })

    it('is not a noted message when the test threw', () => {
      expect(noted(testOutputAfter(...THREE_TESTS, DIVIDES_THREW))).toEqual([false, false, false])
    })

    it('is not a noted message when an assertion failed with no detail', () => {
      expect(noted(testOutputAfter(...THREE_TESTS, DIVIDES_FAILED_UNNOTED))).toEqual([
        false,
        false,
        false,
      ])
    })
  })

  it('labels the test in progress "cut off" at the cutoff, and later ones "not run"', () => {
    expect(testOutputAfter(...THREE_TESTS, ADDS_PASSED, STOPPED)).toEqual({
      type: 'results',
      summary: '1 of 3 passed',
      rows: [row('adds', 'passed'), row('subtracts', 'cut off'), row('divides', 'not run')],
    })
  })

  describe('when the user stops a Debug Run', () => {
    const stoppedAfter = (...events: RunEvent[]) => afterStop(debugViewAfter(...events)).testOutput

    it('labels the test in progress "stopped" and later ones "not run", with no line added', () => {
      expect(stoppedAfter(...THREE_TESTS, ADDS_PASSED)).toEqual({
        type: 'results',
        summary: '1 of 3 passed',
        rows: [row('adds', 'passed'), row('subtracts', 'stopped'), row('divides', 'not run')],
      })
    })

    it('keeps every result once the tests are done', () => {
      const done = [...THREE_TESTS, ADDS_PASSED, SUBTRACTS_FAILED, DIVIDES_THREW, TESTS_DONE]

      expect(stoppedAfter(...done)).toEqual(testOutputAfter(...done))
    })

    it.each<[string, RunEvent[]]>([
      ['before the plan has arrived', [STARTED, LOADED]],
      ['after a load error', [STARTED, LOAD_ERROR]],
    ])('changes nothing %s', (_, events) => {
      expect(stoppedAfter(...events)).toEqual(debugViewAfter(...events).testOutput)
    })

    it('leaves the console as it was', () => {
      // THREE_TESTS's first item is STARTED, already given before the log.
      const shown: RunView = debugViewAfter(STARTED, log('one'), ...THREE_TESTS.slice(1), log('a', 'adds'))

      expect(afterStop(shown).consoleGroups).toEqual(shown.consoleGroups)
    })
  })

  it('keeps every result when the cutoff comes after the tests', () => {
    const done = [...THREE_TESTS, ADDS_PASSED, SUBTRACTS_FAILED, DIVIDES_THREW, TESTS_DONE]

    expect(testOutputAfter(...done)).toMatchObject({
      rows: [{ label: 'passed' }, { label: 'failed' }, { label: 'failed' }],
    })
    expect(testOutputAfter(...done, STOPPED)).toEqual(testOutputAfter(...done))
  })

  it('is not changed by an uncaught error, whenever it arrives', () => {
    const midTest = [...THREE_TESTS, ADDS_PASSED, log('a', 'subtracts')]

    expect(testOutputAfter(...midTest)).toMatchObject({ rows: [{ label: 'passed' }, {}, {}] })
    expect(testOutputAfter(...midTest, UNCAUGHT)).toEqual(testOutputAfter(...midTest))
  })
})

// The rules are the spec's ("What the panels show", "Console").
describe('the console', () => {
  it('is empty before the first Run and when Run is pressed', () => {
    expect(NO_RUN.consoleGroups).toEqual([])
    expect(RUN_PRESSED.consoleGroups).toEqual([])
  })

  it('shows calls made during no test together, in the order they arrive', () => {
    expect(
      consoleAfter(
        STARTED,
        log('one'),
        LOADED,
        logged('warn', 'two'),
      ),
    ).toEqual([
      {
        testName: null,
        entries: [
          { level: 'log', text: 'one', frames: [] },
          { level: 'warn', text: 'two', frames: [] },
        ],
      },
    ])
  })

  it('groups the calls made during a test under its name, and only for tests that logged', () => {
    expect(
      consoleAfter(
        log('while loading'),
        { type: 'plan', tests: ['adds', 'is silent', 'divides'] },
        log('a', 'adds'),
        log('b', 'adds'),
        { type: 'test', name: 'adds', result: 'passed' },
        { type: 'test', name: 'is silent', result: 'passed' },
        log('c', 'divides'),
        log('late'),
      ),
    ).toEqual([
      group(null, 'while loading'),
      group('adds', 'a', 'b'),
      group('divides', 'c'),
      group(null, 'late'),
    ])
  })

  it("closes a test's group at an ungrouped entry, and opens another when the test logs again", () => {
    expect(consoleAfter(PLAN, log('a', 'adds'), UNCAUGHT, log('b', 'adds'))).toEqual([
      group('adds', 'a'),
      ungroupedError('Error: from a timer'),
      group('adds', 'b'),
    ])
  })

  it.each<[string, CompileError, string]>([
    [
      'the file, line and column',
      {
        file: 'solution.ts',
        position: { line: 2, column: 16 },
        text: 'Unexpected "="',
        missingExport: false,
      },
      'solution.ts:2:16: Unexpected "="',
    ],
    [
      'the file alone when it has no position',
      { file: 'solution.ts', position: null, text: 'no such export', missingExport: true },
      'solution.ts: no such export',
    ],
    [
      'only its text when it has no file',
      { file: null, position: null, text: 'The compiler failed', missingExport: false },
      'The compiler failed',
    ],
  ])('shows a compile error with %s', (_, error, text) => {
    expect(consoleAfter({ type: 'compile error', errors: [error] })).toEqual([ungroupedError(text)])
  })

  it('shows one notice that output was cut when the Run goes past the console cap', () => {
    expect(consoleAfter(STARTED, log('the last one shown'), { type: 'output capped' })).toEqual([
      {
        testName: null,
        entries: [
          { level: 'log', text: 'the last one shown', frames: [] },
          {
            level: 'warn',
            text: 'Output cut at 1,000 entries: the later console calls of this Run are not shown.',
            frames: [],
          },
        ],
      },
    ])
  })

  it("shows that notice ungrouped, closing the group of the test that went past the cap", () => {
    expect(consoleAfter(PLAN, log('a', 'adds'), { type: 'output capped' })).toEqual([
      group('adds', 'a'),
      { testName: null, entries: [{ level: 'warn', text: OUTPUT_CAPPED_NOTICE, frames: [] }] },
    ])
  })

  it('shows a load error on one line', () => {
    expect(consoleAfter(STARTED, LOAD_ERROR)).toEqual([ungroupedError('TypeError: x is broken')])
  })

  it.each<[string, RunEvent, string]>([
    [
      'a load error',
      { type: 'load error', error: { name: 'TypeError', message: 'x is broken', frames: FRAMES } },
      'TypeError: x is broken',
    ],
    [
      'an uncaught error',
      { type: 'uncaught', error: { name: 'Error', message: 'from a timer', frames: FRAMES } },
      'Error: from a timer',
    ],
    [
      'an Error logged on its own',
      {
        type: 'console',
        level: 'error',
        text: 'TypeError: logged',
        testName: null,
        error: { name: 'TypeError', message: 'logged', frames: FRAMES },
      },
      'TypeError: logged',
    ],
  ])('shows the frames of %s under its line, in stack order', (_, event, text) => {
    expect(consoleAfter(STARTED, event)).toEqual([ungroupedError(text, FRAME_LINES)])
  })

  it('shows nothing for a test that reports', () => {
    expect(consoleAfter(PLAN, { type: 'test', name: 'adds', result: 'passed' })).toEqual([])
  })
})

describe("the summary of the console's errors", () => {
  const summaryAfter = (...events: RunEvent[]) => consoleErrorSummary(consoleAfter(...events))

  const compileError = (text: string): CompileError => ({
    file: 'solution.ts',
    position: null,
    text,
    missingExport: false,
  })

  it.each<[string, string, RunEvent[]]>([
    ['', 'the console is empty', []],
    ['', 'no entry is an error', [STARTED, log('one'), logged('warn', 'two')]],
    ['1 error', 'the code did not compile', [{ type: 'compile error', errors: [compileError('a')] }]],
    [
      '2 errors',
      'the code did not compile, for two reasons',
      [{ type: 'compile error', errors: [compileError('a'), compileError('b')] }],
    ],
    ['1 error', 'the file threw while loading', [STARTED, log('before'), LOAD_ERROR]],
    [
      '3 errors',
      'errors are in more than one group',
      [PLAN, logged('error', 'a', 'adds'), log('b', 'adds'), UNCAUGHT, logged('error', 'c', 'adds')],
    ],
  ])('is "%s" when %s', (summary, _, events) => {
    expect(summaryAfter(...events)).toBe(summary)
  })
})

// The rule is the spec's ("What the panels show", "Tab switching").
describe("the bottom panel's open tab", () => {
  const COMPILE_ERROR: RunEvent = { type: 'compile error', errors: [] }
  const TABS: BottomTab[] = ['Console', 'Test output']

  it.each(TABS)('is Test output once the plan arrives, when it was %s', (open) => {
    expect(tabAfterEvent(open, PLAN)).toBe('Test output')
  })

  it.each(TABS)('is Console once the code did not compile, when it was %s', (open) => {
    expect(tabAfterEvent(open, COMPILE_ERROR)).toBe('Console')
  })

  it.each(TABS)('is Console once the file threw while loading, when it was %s', (open) => {
    expect(tabAfterEvent(open, LOAD_ERROR)).toBe('Console')
  })

  // Every other event, by its type, so that a new one can't be left out of this list.
  const OTHERS: {
    [Type in Exclude<RunEvent['type'], 'plan' | 'compile error' | 'load error'>]: RunEvent
  } = {
    started: STARTED,
    loaded: LOADED,
    test: { type: 'test', name: 'adds', result: 'passed' },
    'tests done': TESTS_DONE,
    console: logged('error', 'logged as an error'),
    uncaught: UNCAUGHT,
    'output capped': { type: 'output capped' },
    stopped: STOPPED,
    'did not start': DID_NOT_START,
    types: { type: 'types', rows: [{ name: 'Types check', passed: false, messages: [] }] },
  }

  it.each(Object.entries(OTHERS))('stays as it was at "%s"', (_, event) => {
    expect(TABS.map((open) => tabAfterEvent(open, event))).toEqual(TABS)
  })
})

describe("Test output's label", () => {
  const labelAfter = (...events: RunEvent[]) => testOutputLabel(viewAfter(...events).testOutput)
  const EIGHT = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const passed = (name: string): RunEvent => ({ type: 'test', name, result: 'passed' })

  it('is empty before the first Run', () => {
    expect(testOutputLabel(NO_RUN.testOutput)).toBe('')
  })

  it.each<[string, string, RunEvent[]]>([
    ['', 'Run is pressed', []],
    ['0/8', 'the plan arrives', [{ type: 'plan', tests: EIGHT }]],
    ['5/8', 'five of eight have passed', [{ type: 'plan', tests: EIGHT }, ...EIGHT.slice(0, 5).map(passed)]],
    [
      '1/8',
      'the cutoff comes after one has',
      [STARTED, LOADED, { type: 'plan', tests: EIGHT }, passed('a'), STOPPED],
    ],
    ['Did not run', 'the code did not compile', [{ type: 'compile error', errors: [] }]],
    ['Did not run', 'the file threw while loading', [STARTED, LOAD_ERROR]],
    ['Did not run', 'the sandbox did not start', [DID_NOT_START]],
  ])('is "%s" once %s', (label, _, events) => {
    expect(labelAfter(...events)).toBe(label)
  })
})

// The wording and the counts are the spec's ("Type checker", "What the panels show").
describe('the type rows', () => {
  const EIGHT = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const EIGHT_PLANNED: RunEvent[] = [STARTED, LOADED, { type: 'plan', tests: EIGHT }]
  const passed = (name: string): RunEvent => ({ type: 'test', name, result: 'passed' })
  const failed = (name: string): RunEvent => ({
    type: 'test',
    name,
    result: 'failed',
    message: 'was wrong',
    detail: null,
    error: null,
  })
  /** Five of the eight pass. */
  const EIGHT_DONE = [
    ...EIGHT_PLANNED,
    ...EIGHT.slice(0, 5).map(passed),
    ...EIGHT.slice(5).map(failed),
    TESTS_DONE,
  ]
  const TYPES: RunEvent = {
    type: 'types',
    rows: [
      {
        name: 'Types check',
        passed: false,
        messages: [
          { file: 'solution.ts', position: { line: 3, column: 9 }, text: 'It is no number.' },
          { file: 'words.ts', position: { line: 1, column: 1 }, text: 'It is no word.' },
        ],
      },
      { name: 'has a colour', passed: true, messages: [] },
      {
        name: 'has a size',
        passed: false,
        messages: [{ file: null, position: null, text: 'Not every `Lamp` is small.' }],
      },
      { name: 'has a cord', passed: false, messages: [] },
    ],
  }
  const TYPE_ROWS = [
    {
      name: 'Types check',
      label: 'failed',
      hint: null,
      errors: ['solution.ts:3:9: It is no number.', 'words.ts:1:1: It is no word.'],
    },
    { name: 'has a colour', label: 'passed', hint: null, errors: [] },
    { name: 'has a size', label: 'failed', hint: 'Not every `Lamp` is small.', errors: [] },
    { name: 'has a cord', label: 'failed', hint: null, errors: [] },
  ]
  const CHECKING = {
    pending: true,
    rows: [{ name: 'Types check', label: 'checking…', hint: null, errors: [] }],
  }

  /** What the pad shows of a problem that checks types once Run is pressed and these have arrived. */
  const typedViewAfter = (...events: RunEvent[]) =>
    events.reduce(afterEvent, checkingTypes(RUN_PRESSED))
  const typedDebugViewAfter = (...events: RunEvent[]) =>
    events.reduce(afterEvent, checkingTypes(DEBUG_RUN_PRESSED))

  it('read "checking…" from the plan until they arrive, and count for nothing yet', () => {
    const { testOutput } = typedViewAfter(...EIGHT_DONE)

    expect(testOutput).toMatchObject({
      type: 'results',
      summary: '5 of 8 passed · checking types',
      types: CHECKING,
    })
    expect(testOutputLabel(testOutput)).toBe('5/8 · checking')
  })

  it('give each type error its place and text, a failed block its hint, and count in both totals', () => {
    const { testOutput } = typedViewAfter(...EIGHT_DONE, TYPES)

    expect(testOutput).toMatchObject({
      summary: '6 of 12 passed',
      types: { pending: false, rows: TYPE_ROWS },
    })
    expect(testOutputLabel(testOutput)).toBe('6/12')
  })

  it.each<[string, RunEvent[]]>([
    ['before the plan', [TYPES, ...EIGHT_DONE]],
    ['among the tests', [...EIGHT_PLANNED, TYPES, ...EIGHT_DONE.slice(EIGHT_PLANNED.length)]],
  ])('are the same when they arrive %s', (_, events) => {
    expect(typedViewAfter(...events)).toEqual(typedViewAfter(...EIGHT_DONE, TYPES))
  })

  it('still arrive after the cutoff', () => {
    expect(typedViewAfter(...EIGHT_PLANNED, STOPPED).testOutput).toMatchObject({ types: CHECKING })
    expect(typedViewAfter(...EIGHT_PLANNED, STOPPED, TYPES).testOutput).toMatchObject({
      summary: '1 of 12 passed',
      types: { pending: false, rows: TYPE_ROWS },
    })
  })

  it('are not shown while there are no runtime rows', () => {
    expect(typedViewAfter(STARTED, LOADED).testOutput).toMatchObject({ type: 'message', text: '' })
  })

  it.each<[string, RunEvent[]]>([
    ['the code did not compile', [{ type: 'compile error', errors: [] }]],
    ['the file threw while loading', [STARTED, TYPES, LOAD_ERROR]],
    ['the types came after such a throw', [STARTED, LOAD_ERROR, TYPES]],
    ['the file never finished loading', [STARTED, STOPPED, TYPES]],
    ['the sandbox did not start', [DID_NOT_START, TYPES]],
  ])('are not shown when %s, so the tests did not run', (_, events) => {
    const view = typedViewAfter(...events)

    expect(view.testOutput).toMatchObject({ type: 'message', summary: 'Did not run' })
    expect(statusNote(view)).toBe('')
  })

  it('are none on a problem that does not check types', () => {
    expect(viewAfter(...EIGHT_DONE).testOutput.types).toBeUndefined()
  })

  describe('when the user presses Stop', () => {
    it('say so if they were still being checked, and count as one row not passed', () => {
      const { testOutput } = afterStop(typedDebugViewAfter(...EIGHT_DONE))

      expect(testOutput).toMatchObject({
        summary: '5 of 9 passed',
        types: {
          pending: false,
          rows: [
            {
              name: 'Types not checked: you stopped the Run',
              label: 'stopped',
              hint: null,
              errors: [],
            },
          ],
        },
      })
      expect(testOutputLabel(testOutput)).toBe('5/9')
    })

    it('stay if they had arrived', () => {
      const shown = typedDebugViewAfter(...EIGHT_DONE, TYPES)

      expect(afterStop(shown).testOutput).toEqual(shown.testOutput)
    })
  })

  describe('in the status', () => {
    it.each<[string, string, RunView]>([
      ['nothing', 'Run is pressed', typedViewAfter()],
      ['nothing', 'the tests run', typedViewAfter(...EIGHT_PLANNED)],
      [' · checking types', 'the tests are done', typedViewAfter(...EIGHT_DONE)],
      [' · checking types', "a Debug Run's tests are done", typedDebugViewAfter(...EIGHT_DONE)],
      [' · checking types', 'the cutoff has come too', typedViewAfter(...EIGHT_DONE, STOPPED)],
      [' · checking types', 'the cutoff has cut a test off', typedViewAfter(...EIGHT_PLANNED, STOPPED)],
      ['nothing', "a Debug Run's tests run", typedDebugViewAfter(...EIGHT_PLANNED)],
      ['nothing', 'the types have arrived too', typedViewAfter(...EIGHT_DONE, TYPES)],
      ['nothing', 'the user pressed Stop', afterStop(typedDebugViewAfter(...EIGHT_DONE))],
      ['nothing', 'the file threw while loading', typedViewAfter(STARTED, LOAD_ERROR)],
      ['nothing', 'a problem checks no types', viewAfter(...EIGHT_DONE)],
    ])('add "%s" once %s', (note, _, view) => {
      expect(statusNote(view)).toBe(note === 'nothing' ? '' : note)
    })
  })
})
