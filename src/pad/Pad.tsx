import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { jsu1 } from '../problems/JSU-1/problem'
import { toRunProblem } from '../problems/problem'
import {
  CUTOFF_MS,
  type ConsoleLevel,
  type PrepareResult,
  type RunHandle,
  type Runner,
} from '../runner/runner'
import { CodeEditor } from './CodeEditor'
import { InlineText } from './InlineText'
import { Panel } from './Panel'
import { ProblemPanel } from './ProblemPanel'
import { runShortcut } from './runShortcut'
import { afterEvent, NO_RUN, RUN_PRESSED, type RunStatus } from './runView'
import { TestOutputPanel } from './TestOutputPanel'

type CompilerState = { status: 'preparing' } | PrepareResult

const CUTOFF_SECONDS = CUTOFF_MS / 1000

/** The one problem the app has, so there is no picker. */
const PROBLEM = jsu1

const RUN_STATUS_TEXT: Record<RunStatus, string> = {
  idle: '',
  loading: 'Running…',
  testing: 'Running…',
  didNotCompile: 'Did not compile',
  live: 'Sandbox live: listening for late output',
  stopped: `Sandbox stopped after ${CUTOFF_SECONDS} s`,
  stoppedWhileLoading: `Stopped after ${CUTOFF_SECONDS} s: your file did not finish loading`,
}

const LEVEL_COLOUR: Record<ConsoleLevel, string> = {
  log: 'text-text',
  info: 'text-accent',
  warn: 'text-warn',
  error: 'text-fail',
  debug: 'text-muted',
}

export function Pad({ runner }: { runner: Runner }) {
  const [compiler, setCompiler] = useState<CompilerState>({ status: 'preparing' })
  /** What is in the editor. A ref: the editor holds its own text, so nothing here renders it. */
  const code = useRef(PROBLEM.starter)
  const [view, setView] = useState(NO_RUN)
  const currentRun = useRef<RunHandle | null>(null)
  const canRun = compiler.status === 'ready'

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

  function startRun() {
    setView(RUN_PRESSED)
    // Starting a Run discards the one before it, so no stale event reaches this listener.
    currentRun.current = runner.run({ code: code.current, ...toRunProblem(PROBLEM) }, (event) => {
      setView((shown) => afterEvent(shown, event))
    })
  }

  const runOnShortcut = useEffectEvent((event: KeyboardEvent) => {
    const shortcut = runShortcut(event)
    if (shortcut === null) return
    // Even when no Run starts, so the key never inserts a line or presses a focused button.
    event.preventDefault()
    event.stopPropagation()
    if (canRun && shortcut === 'run') startRun()
  })

  useEffect(() => {
    // On the window, so it works with nothing focused. Capturing, so it comes before Monaco,
    // which has its own Cmd+Enter: insert a line.
    const listener = (event: KeyboardEvent) => runOnShortcut(event)
    window.addEventListener('keydown', listener, { capture: true })
    return () => window.removeEventListener('keydown', listener, { capture: true })
  }, [])

  return (
    <main className="flex h-screen flex-col gap-3 bg-surface p-3 font-ui text-text">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={!canRun}
          onClick={startRun}
          className="rounded border border-border bg-panel px-4 py-1.5 text-sm text-accent hover:border-accent disabled:text-muted disabled:hover:border-border"
        >
          {compiler.status === 'preparing' ? 'Preparing…' : 'Run'}
        </button>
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
      </div>
      {/* Three fixed columns. The editor takes what the other two leave, which is the most. */}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(220px,22%)_minmax(0,1fr)_minmax(280px,30%)] gap-3">
        <ProblemPanel manifest={PROBLEM.manifest} />
        <CodeEditor
          initialCode={PROBLEM.starter}
          onChange={(edited) => {
            code.current = edited
          }}
        />
        <div className="grid min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-3">
          <TestOutputPanel view={view.testOutput} />
          <Panel
            title="Console"
            aside={
              <button
                type="button"
                onClick={() => setView((shown) => ({ ...shown, consoleGroups: [] }))}
                className="text-xs text-muted hover:text-accent"
              >
                Clear
              </button>
            }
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
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </main>
  )
}
