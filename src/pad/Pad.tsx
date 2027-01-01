import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { toRunProblem, type Problem } from '../problems/problem'
import {
  CUTOFF_MS,
  endsAtTestsDone,
  UNCOVERED_STRIP_PX,
  type FileTexts,
  type PrepareResult,
  type RunHandle,
  type Runner,
} from '../runner/runner'
import { CodeEditor, type CodeEditorHandle } from './CodeEditor'
import { ConsolePanel } from './ConsolePanel'
import { readDrafts, removeDrafts, saveDraft } from './draftStore'
import { FilesPanel } from './FilesPanel'
import { ProblemPanel } from './ProblemPanel'
import { runShortcut } from './runShortcut'
import {
  afterEvent,
  afterStop,
  checkingTypes,
  consoleErrorSummary,
  DEBUG_RUN_PRESSED,
  endingWithTests,
  NO_RUN,
  RUN_PRESSED,
  statusNote,
  tabAfterEvent,
  testOutputLabel,
  type BottomTab,
  type RunStatus,
  type RunView,
} from './runView'
import { TabbedPanel } from './TabbedPanel'
import { TestOutputPanel } from './TestOutputPanel'

type CompilerState = { status: 'preparing' } | PrepareResult

const CUTOFF_SECONDS = CUTOFF_MS / 1000

const RUN_STATUS_TEXT: Record<RunStatus, string> = {
  idle: '',
  loading: 'Running…',
  testing: 'Running…',
  didNotCompile: 'Did not compile',
  live: 'Sandbox live: listening for late output',
  // Not "live": the sandbox is gone, so nothing listens.
  testsFinished: 'Tests finished',
  stopped: `Sandbox stopped after ${CUTOFF_SECONDS} s`,
  // Not "did not finish loading": a pause in the debugger leaves the sandbox just as silent.
  stoppedWhileLoading: `Stopped after ${CUTOFF_SECONDS} s: your file was still running or paused`,
  didNotStart: 'The sandbox did not start. Press Run to try again.',
  debugging: 'Debug Run: no cutoff. Press Stop to end it.',
  stoppedByYou: 'Stopped by you',
}

const BUTTON_CLASS =
  'rounded border border-border bg-panel px-4 py-1.5 text-sm text-accent hover:border-accent disabled:text-muted disabled:hover:border-border'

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
  /** Every file of the problem, in the order of its files list, as a file's draft or its starter has it. */
  const [initialCode] = useState<FileTexts>(() =>
    Object.fromEntries(
      fileNames.map((name) => [name, draftsAtOpen.drafts[name] ?? problem.starter[name]]),
    ),
  )
  const [openFile, setOpenFile] = useState(fileNames[0])
  const editor = useRef<CodeEditorHandle>(null)
  /** Whether every edit so far is saved as a draft, as far as the browser's storage has said. */
  const [storageWorks, setStorageWorks] = useState(draftsAtOpen.worked)
  /** The current text of every file. A ref: the editor holds its own text, so nothing here renders it. */
  const code = useRef(initialCode)
  /** The files whose last edit is not saved as a draft, because storage failed. */
  const unsaved = useRef(new Set<string>())
  const [view, setView] = useState(NO_RUN)
  const [sideTab, setSideTab] = useState('Problem')
  const [bottomTab, setBottomTab] = useState<BottomTab>('Test output')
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

  function edit(fileName: string, edited: string) {
    code.current = { ...code.current, [fileName]: edited }
    unsaved.current.add(fileName)
    // The others are tried again too: this edit may have made room for them.
    for (const name of unsaved.current) {
      if (saveDraft(problemId, name, code.current[name])) unsaved.current.delete(name)
    }
    setStorageWorks(unsaved.current.size === 0)
  }

  function dropDrafts() {
    unsaved.current.clear()
    setStorageWorks(removeDrafts(problemId, fileNames))
  }

  /** Starts a Run, or a Debug Run when the view pressed is one: that has no cutoff. */
  function start(pressed: RunView) {
    const { requires, stack } = problem.manifest
    const cutoffMs = pressed.debug ? null : CUTOFF_MS
    const view = endsAtTestsDone(stack, cutoffMs) ? endingWithTests(pressed) : pressed
    setView(requires.includes('typecheck') ? checkingTypes(view) : view)
    const input = { files: code.current, ...toRunProblem(problem), cutoffMs }
    // Starting a Run discards the one before it, so no stale event reaches this listener.
    currentRun.current = runner.run(input, (event) => {
      setView((shown) => afterEvent(shown, event))
      setBottomTab((open) => tabAfterEvent(open, event))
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
          {/* Only while a Debug Run's sandbox is alive. An ordinary Run ends by itself. */}
          {view.status === 'debugging' && (
            <button
              type="button"
              // Keeps the click from taking focus. The button goes once it is pressed, and focus
              // would go with it: this way it is in the editor still, or is handed back there.
              onMouseDown={(event) => event.preventDefault()}
              onClick={stopDebugRun}
              className={BUTTON_CLASS}
            >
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
              RUN_STATUS_TEXT[view.status] + statusNote(view)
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
          One layout at every width: the side panel, then the editor, and the bottom panel under
          both. The side panel is narrower in a pad under `--container-wide` (theme.css). It is one
          React tree whatever the width and whichever panels are collapsed, so none of that
          remounts the editor, which would lose the user's code.
        */}
        <div className="flex min-h-0 flex-1 gap-3">
          <TabbedPanel
            name="Side panel"
            collapses="left"
            openTab={sideTab}
            onOpenTab={setSideTab}
            tabs={[
              { title: 'Problem', content: <ProblemPanel manifest={problem.manifest} /> },
              {
                title: 'Files',
                content: (
                  <FilesPanel
                    fileNames={fileNames}
                    openFile={openFile}
                    onPick={(fileName) => {
                      setOpenFile(fileName)
                      editor.current?.focus()
                    }}
                  />
                ),
              },
            ]}
            className="shrink-0 @max-wide:not-data-collapsed:w-60 @wide:not-data-collapsed:w-80"
          />
          <CodeEditor
            ref={editor}
            fileNames={fileNames}
            stack={problem.manifest.stack}
            readCode={() => code.current}
            openFile={openFile}
            onOpenFile={setOpenFile}
            onChange={edit}
            starter={problem.starter}
            onReset={dropDrafts}
            className="min-w-0 flex-1"
          />
        </div>
        <TabbedPanel
          name="Bottom panel"
          collapses="down"
          openTab={bottomTab}
          onOpenTab={setBottomTab}
          tabs={[
            {
              title: 'Console',
              label: consoleErrors && <span className="text-fail">{consoleErrors}</span>,
              controls: (
                <button
                  type="button"
                  onClick={() => setView((shown) => ({ ...shown, consoleGroups: [] }))}
                  className="text-xs text-muted hover:text-accent"
                >
                  Clear
                </button>
              ),
              content: <ConsolePanel groups={view.consoleGroups} />,
            },
            {
              title: 'Test output',
              label: testOutputLabel(view.testOutput),
              content: <TestOutputPanel view={view.testOutput} />,
            },
          ]}
          className="shrink-0 not-data-collapsed:h-[30%]"
        />
      </div>
    </main>
  )
}
