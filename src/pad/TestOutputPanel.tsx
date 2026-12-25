import { InlineText } from './InlineText'
import { Panel } from './Panel'
import { hasNotedMessage, type TestLabel, type TestRow, type TestOutputView } from './runView'

const LABEL_COLOUR: Record<TestLabel, string> = {
  passed: 'text-pass',
  failed: 'text-fail',
  running: 'text-accent',
  'cut off': 'text-warn',
  stopped: 'text-muted',
  'not run': 'text-muted',
}

interface TestOutputPanelProps {
  view: TestOutputView
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/** Each hidden test's name and result, or why there are none. */
export function TestOutputPanel({ view, className }: TestOutputPanelProps) {
  return (
    <Panel
      title="Test output"
      collapses="down"
      // Results show their summary collapsed or not. A message is its own content, so only a
      // collapsed panel needs the short form.
      aside={view.type === 'results' && <Summary>{view.summary}</Summary>}
      whenCollapsed={view.type === 'message' && view.summary && <Summary>{view.summary}</Summary>}
      className={className}
    >
      {view.type === 'message' ? (
        <p className="p-3 text-sm text-muted">{view.text}</p>
      ) : (
        <ul className="divide-y divide-border text-sm wrap-anywhere">
          {view.rows.map((row) => (
            <Row key={row.name} row={row} />
          ))}
        </ul>
      )}
    </Panel>
  )
}

function Summary({ children }: { children: string }) {
  return <p className="text-xs text-muted">{children}</p>
}

function Row({ row }: { row: TestRow }) {
  const { name, label, message, detail, frames } = row
  return (
    <li className="px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p>
          <InlineText text={name} />
        </p>
        {label && <p className={`shrink-0 text-xs ${LABEL_COLOUR[label]}`}>{label}</p>}
      </div>
      {message && (
        <p className="mt-1 text-text">
          {/* Any other message holds text from the user's code, which is shown as it is. */}
          {hasNotedMessage(row) ? <InlineText text={message} /> : message}
        </p>
      )}
      {detail && <p className="mt-1 font-code text-xs text-muted">{detail}</p>}
      {frames.map((frame, index) => (
        <p key={index} className="mt-1 pl-4 font-code text-xs text-muted">
          {frame}
        </p>
      ))}
    </li>
  )
}
