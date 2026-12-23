import { InlineText } from './InlineText'
import { Panel } from './Panel'
import { hasNotedMessage, type TestLabel, type TestRow, type TestOutputView } from './runView'

const LABEL_COLOUR: Record<TestLabel, string> = {
  passed: 'text-pass',
  failed: 'text-fail',
  'timed out': 'text-warn',
  'not run': 'text-muted',
}

interface TestOutputPanelProps {
  view: TestOutputView
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/** Each hidden test's name and result, or why there are none. */
export function TestOutputPanel({ view, className }: TestOutputPanelProps) {
  if (view.type === 'message') {
    return (
      <Panel title="Test output" className={className}>
        <p className="p-3 text-sm text-muted">{view.text}</p>
      </Panel>
    )
  }
  return (
    <Panel
      title="Test output"
      aside={<p className="text-xs text-muted">{view.summary}</p>}
      className={className}
    >
      <ul className="divide-y divide-border text-sm wrap-anywhere">
        {view.rows.map((row) => (
          <Row key={row.name} row={row} />
        ))}
      </ul>
    </Panel>
  )
}

function Row({ row }: { row: TestRow }) {
  const { name, label, message, detail } = row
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
    </li>
  )
}
