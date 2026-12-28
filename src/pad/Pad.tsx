import { Fragment, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { toRunProblem, type Problem } from '../problems/problem'
import {
  CUTOFF_MS,
  UNCOVERED_STRIP_PX,
  type ConsoleLevel,
  type PrepareResult,
  type RunHandle,
  type Runner,
} from '../runner/runner'
import { CodeEditor } from './CodeEditor'
import { readDrafts, removeDrafts, saveDraft } from './draftStore'
import { InlineText } from './InlineText'
import { Panel } from './Panel'
import { ProblemPanel } from './ProblemPanel'
import { runShortcut } from './runShortcut'
import {
  afterEvent,
  afterStop,
  consoleErrorSummary,
  DEBUG_RUN_PRESSED,
  NO_RUN,
  RUN_PRESSED,
  type RunStatus,
  type RunView,
} from './runView'
import { TestOutputPanel } from './TestOutputPanel'

type CompilerState = { status: 'preparing' } | PrepareResult

const CUTOFF_SECONDS = CUTOFF_MS / 1000

const RUN_STATUS_TEXT: Record<RunStatus, string> = {
  idle: '',
  loading: 'Running…',
  testing: 'Running…',
  didNotCompile: 'Did not compile',
  live: 'Sandbox live: listening for late output',
  stopped: `Sandbox stopped after ${CUTOFF_SECONDS} s`,
  // Not "did not finish loading": a pause in the debugger leaves the sandbox just as silent.
  stoppedWhileLoading: `Stopped after ${CUTOFF_SECONDS} s: your file was still running or paused`,
  didNotStart: 'The sandbox did not start. Press Run to try again.',
  debugging: 'Debug Run: no cutoff. Press Stop to end it.',
  stoppedByYou: 'Stopped by you',
}

const BUTTON_CLASS =
  'rounded border border-border bg-panel px-4 py-1.5 text-sm text-accent hover:border-accent disabled:text-muted disabled:hover:border-border'

const LEVEL_COLOUR: Record<ConsoleLevel, string> = {
  log: 'text-text',
  info: 'text-accent',
  warn: 'text-warn',
  error: 'text-fail',
  debug: 'text-muted',
}

interface PadProps {
  runner: Runner
  /**
   * The problem open in the pad. The pad reads its drafts once, when it mounts, so whatever
   * shows a second problem gives each its own pad, with a `key`.
   */
  problem: Problem
  /** The way out of the pad, shown before the Run button. The pad itself knows no routes. */
  backLink?: ReactNode
}

export function Pad({ runner, problem, backLink }: PadProps) {
  const [compiler, setCompiler] = useState<CompilerState>({ status: 'preparing' })
  const { id: problemId, files: fileNames } = problem.manifest
  const [draftsAtOpen] = useState(() => readDrafts(problemId, fileNames))
  /** The one file the editor shows: the first on the problem's list. */
  const editedFile = fileNames[0]
  const starter = problem.starter[editedFile]
  const initialCode = draftsAtOpen.drafts[editedFile] ?? starter
  /** Whether the browser's storage worked when last used. */
  const [storageWorks, setStorageWorks] = useState(draftsAtOpen.worked)
  /** What is in the editor. A ref: the editor holds its own text, so nothing here renders it. */
  const code = useRef(initialCode)
  const [view, setView] = useState(NO_RUN)
  const currentRun = useRef<RunHandle | null>(null)
  const canRun = compiler.status === 'ready'
  const consoleErrors = consoleErrorSummary(view.consoleGroups)

  useEffect(() => {
    let mounted = true
    void runner.prepare().then((result) => {
      if (mounted) setCompiler(result)
    })
    return () => {
      mounted = false
      currentRun.current?.discard()
    }
  }, [runner])

  /** Starts a Run, or a Debug Run when the view pressed is one: that has no cutoff. */
  function start(pressed: RunView) {
    setView(pressed)
    const cutoffMs = pressed.debug ? null : CUTOFF_MS
    // Every file of the problem, in the order of its files list: the editor's, and the others
    // as their starters have them.
    const files = Object.fromEntries(
      fileNames.map((name) => [
        name,
        name === editedFile ? code.current : problem.starter[name],
      ]),
    )
    const input = { files, ...toRunProblem(problem), cutoffMs }
    // Starting a Run discards the one before it, so no stale event reaches this listener.
    currentRun.current = runner.run(input, (event) => {
      setView((shown) => afterEvent(shown, event))
    })
  }

  const startRun = () => start(RUN_PRESSED)
  const startDebugRun = () => start(DEBUG_RUN_PRESSED)

  function stopDebugRun() {
    // The Run hears nothing once discarded, so nothing can follow the stop.
    currentRun.current?.discard()
    setView(afterStop)
  }

  const runOnShortcut = useEffectEvent((event: KeyboardEvent) => {
    const shortcut = runShortcut(event)
    if (shortcut === null) return
    // Even when no Run starts, so the key never inserts a line or presses a focused button.
    event.preventDefault()
    event.stopPropagation()
    // A modal dialog puts the Run button out of reach, so the shortcut waits for its answer too.
    const isAsking = document.querySelector('dialog:modal') !== null
    if (canRun && !isAsking && shortcut === 'run') startRun()
  })

  useEffect(() => {
    // On the window, so it works with nothing focused. Capturing, so it comes before Monaco,
    // which has its own Cmd+Enter: insert a line.
    const listener = (event: KeyboardEvent) => runOnShortcut(event)
    window.addEventListener('keydown', listener, { capture: true })
    return () => window.removeEventListener('keydown', listener, { capture: true })
  }, [])

  return (
    // The container the layout's queries measure. It has no padding, so they see the pad's whole width.
    // Its background stops short of its see-through top border, which leaves a line of the test
    // sandbox uncovered. Without that, Chromium slows the sandbox's animation frames to one a
    // second (DECISIONS.md D25). Nothing opaque may cover the line.
    <main
      className="@container h-screen bg-surface bg-clip-padding font-ui text-text"
      style={{ borderTop: `${UNCOVERED_STRIP_PX}px solid transparent` }}
    >
      <div className="flex h-full flex-col gap-3 p-3">
        <div className="flex items-center gap-3">
          {backLink}
          <button
            type="button"
            disabled={!canRun}
            onClick={startRun}
            className={BUTTON_CLASS}
          >
            {compiler.status === 'preparing' ? 'Preparing…' : 'Run'}
          </button>
          {/* No shortcut: Cmd+Enter and Ctrl+Enter start an ordinary Run. */}
          <button type="button" disabled={!canRun} onClick={startDebugRun} className={BUTTON_CLASS}>
            Debug
          </button>
          {/* Only while a Debug Run's sandbox is alive. An ordinary Run ends itself at the cutoff. */}
          {view.status === 'debugging' && (
            <button type="button" onClick={stopDebugRun} className={BUTTON_CLASS}>
              Stop
            </button>
          )}
          <p role="status" className="text-sm text-muted">
            {compiler.status === 'failed' ? (
              <>
                <span className="text-fail">Compiler failed to load: {compiler.error}</span> Reload
                the page to try again.
              </>
            ) : (
              RUN_STATUS_TEXT[view.status]
            )}
          </p>
          {!storageWorks && (
            <p role="alert" className="ml-auto text-xs text-warn">
              Your draft isn&rsquo;t being saved: the browser&rsquo;s storage is unavailable or
              full.
            </p>
          )}
        </div>
        {/*
          Two layouts, by the pad's own width. The width where one becomes the other is
          `--container-wide` in theme.css. The narrow layout (`@max-wide:`) has two columns:
          the problem panel beside a stack of the editor, the console and the test output
          panel. The wide layout (`@wide:`) has three, with the editor in the middle taking
          what the other two leave. The stack's box then drops out (`contents`) and its three
          panels sit in the grid themselves.

          CSS alone moves the panels. They are one React tree in both layouts, so a change of
          layout never remounts the editor, which would lose the user's code.
        */}
        <div className="flex min-h-0 flex-1 gap-3 @wide:grid @wide:grid-cols-[22%_minmax(0,1fr)_30%] @wide:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
          <ProblemPanel
            manifest={problem.manifest}
            className="@max-wide:shrink-0 @max-wide:not-data-collapsed:w-[22%] @max-wide:not-data-collapsed:min-w-[220px] @wide:col-start-1 @wide:row-span-full"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-3 @wide:contents">
            <CodeEditor
              initialCode={initialCode}
              onChange={(edited) => {
                code.current = edited
                setStorageWorks(saveDraft(problemId, editedFile, edited))
              }}
              starter={starter}
              onReset={() => setStorageWorks(removeDrafts(problemId, fileNames))}
              className="flex-1 @wide:col-start-2 @wide:row-span-full"
            />
            <Panel
              title="Console"
              collapses="down"
              // Compile and load errors show nowhere else, so a collapsed console says it has some.
              whenCollapsed={consoleErrors && <p className="text-xs text-fail">{consoleErrors}</p>}
              aside={
                <button
                  type="button"
                  onClick={() => setView((shown) => ({ ...shown, consoleGroups: [] }))}
                  className="text-xs text-muted hover:text-accent"
                >
                  Clear
                </button>
              }
              className="@max-wide:not-data-collapsed:h-1/5 @wide:col-start-3 @wide:row-start-1"
            >
              <div
                role="log"
                aria-label="Console"
                className="p-3 font-code text-sm wrap-anywhere whitespace-pre-wrap"
              >
                {view.consoleGroups.map(({ testName, entries }, index) => (
                  <div
                    key={index}
                    className={testName === null ? '' : 'my-2 border-l border-border pl-3'}
                  >
                    {testName !== null && (
                      <h3 className="font-ui text-xs text-muted">
                        <InlineText text={testName} />
                      </h3>
                    )}
                    {entries.map((entry, entryIndex) => (
                      <div key={entryIndex} className={LEVEL_COLOUR[entry.level]}>
                        {entry.text}
                        {/* Each on a line of its own: the console keeps the line breaks in its text. */}
                        {entry.frames.map((frame, frameIndex) => (
                          <Fragment key={frameIndex}>
                            {'\n'}
                            <span className="inline-block pl-4 text-muted">{frame}</span>
                          </Fragment>
                        ))}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </Panel>
            <TestOutputPanel
              view={view.testOutput}
              className="@max-wide:not-data-collapsed:h-1/5 @wide:col-start-3 @wide:row-start-2"
            />
          </div>
        </div>
      </div>
    </main>
  )
}
