import { InlineText } from './InlineText'
import {
  hasNotedMessage,
  type TestLabel,
  type TestOutputView,
  type TestRow,
  type TypeRowView,
} from './runView'

const LABEL_COLOUR: Record<TestLabel, string> = {
  passed: 'text-pass',
  failed: 'text-fail',
  running: 'text-accent',
  'checking…': 'text-accent',
  'cut off': 'text-warn',
  stopped: 'text-muted',
  'not run': 'text-muted',
}

/** Each hidden test's name and result, then each type row's, or why there are none. */
export function TestOutputPanel({ view }: { view: TestOutputView }) {
  if (view.type === 'message') return <p className="p-3 text-sm text-muted">{view.text}</p>
  return (
    <>
      <p className="border-b border-border px-3 py-2 text-xs text-muted">{view.summary}</p>
      <ul className="divide-y divide-border text-sm wrap-anywhere">
        {view.rows.map((row) => (
          <Row key={row.name} row={row} />
        ))}
        {view.types?.rows.map((row, index) => (
          <TypeRow key={index} row={row} />
        ))}
      </ul>
    </>
  )
}

function Row({ row }: { row: TestRow }) {
  const { name, label, message, detail, frames } = row
  return (
    <li className="px-3 py-2">
      <NameAndLabel name={name} label={label} />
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

function TypeRow({ row: { name, label, hint, errors } }: { row: TypeRowView }) {
  return (
    <li className="px-3 py-2">
      <NameAndLabel name={name} label={label} />
      {hint && (
        <p className="mt-1 text-text">
          <InlineText text={hint} />
        </p>
      )}
      {errors.map((error, index) => (
        // TypeScript indents the lines that say why, under the one that says what.
        <p key={index} className="mt-1 whitespace-pre-wrap font-code text-xs text-muted">
          {error}
        </p>
      ))}
    </li>
  )
}

function NameAndLabel({ name, label }: { name: string; label: TestLabel | null }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <p>
        <InlineText text={name} />
      </p>
      {label && <p className={`shrink-0 text-xs ${LABEL_COLOUR[label]}`}>{label}</p>}
    </div>
  )
}
