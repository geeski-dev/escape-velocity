import { useEffect, useRef, useState } from 'react'
import {
  CUTOFF_MS,
  type ConsoleLevel,
  type PrepareResult,
  type RunHandle,
  type Runner,
} from '../runner/runner'
import { oneTestProblem } from '../runner/fixtures/oneTestProblem/problem'
import { afterEvent, NO_RUN, RUN_PRESSED, type RunStatus } from './runView'

type CompilerState = { status: 'preparing' } | PrepareResult

const CUTOFF_SECONDS = CUTOFF_MS / 1000

/** Temporary: the text box runs against this fixture until the pad is wired to JSU-1 (ticket 07). */
const TEMPORARY_PROBLEM = oneTestProblem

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
  const [code, setCode] = useState('')
  const [view, setView] = useState(NO_RUN)
  const currentRun = useRef<RunHandle | null>(null)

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
    currentRun.current = runner.run({ code, ...TEMPORARY_PROBLEM }, (event) => {
      setView((shown) => afterEvent(shown, event))
    })
  }

  return (
    <main className="flex h-screen flex-col gap-3 bg-surface p-3 font-ui text-text">
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={compiler.status !== 'ready'}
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
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(280px,30%)] gap-3">
        <textarea
          aria-label="Code"
          spellCheck={false}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="resize-none rounded border border-border bg-panel p-3 font-code text-sm outline-none focus:border-accent"
        />
        <section className="flex min-h-0 flex-col rounded border border-border bg-panel">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <h2 className="text-xs tracking-wide text-muted uppercase">Console</h2>
            <button
              type="button"
              onClick={() => setView((shown) => ({ ...shown, entries: [] }))}
              className="text-xs text-muted hover:text-accent"
            >
              Clear
            </button>
          </div>
          <div
            role="log"
            aria-label="Console"
            className="min-h-0 flex-1 overflow-auto p-3 font-code text-sm whitespace-pre-wrap"
          >
            {view.entries.map((entry, index) => (
              <div key={index} className={LEVEL_COLOUR[entry.level]}>
                {entry.text}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
