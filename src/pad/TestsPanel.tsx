import { Panel } from './Panel'
import type { TestLabel, TestRow, TestsView } from './runView'

const LABEL_COLOUR: Record<TestLabel, string> = {
  passed: 'text-pass',
  failed: 'text-fail',
  'timed out': 'text-warn',
  'not run': 'text-muted',
}

/** Each hidden test's name and result, or why there are none. */
export function TestsPanel({ view }: { view: TestsView }) {
  if (view.type === 'message') {
    return (
      <Panel title="Tests">
        <p className="p-3 text-sm text-muted">{view.text}</p>
      </Panel>
    )
  }
  return (
    <Panel title="Tests" aside={<p className="text-xs text-muted">{view.summary}</p>}>
      <ul className="divide-y divide-border text-sm wrap-anywhere">
        {view.rows.map((row) => (
          <Row key={row.name} row={row} />
        ))}
      </ul>
    </Panel>
  )
}

function Row({ row: { name, label, message, detail } }: { row: TestRow }) {
  return (
    <li className="px-3 py-2">
      <div className="flex items-baseline justify-between gap-3">
        <p>{name}</p>
        {label && <p className={`shrink-0 text-xs ${LABEL_COLOUR[label]}`}>{label}</p>}
      </div>
      {message && <p className="mt-1 text-text">{message}</p>}
      {detail && <p className="mt-1 font-code text-xs text-muted">{detail}</p>}
    </li>
  )
}
