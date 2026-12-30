import { Fragment } from 'react'
import type { ConsoleLevel } from '../runner/runner'
import { InlineText } from './InlineText'
import type { ConsoleGroup } from './runView'

const LEVEL_COLOUR: Record<ConsoleLevel, string> = {
  log: 'text-text',
  info: 'text-accent',
  warn: 'text-warn',
  error: 'text-fail',
  debug: 'text-muted',
}

/** What the Run logged, and the errors that no test reports. */
export function ConsolePanel({ groups }: { groups: ConsoleGroup[] }) {
  return (
    <div
      role="log"
      aria-label="Console"
      className="p-3 font-code text-sm wrap-anywhere whitespace-pre-wrap"
    >
      {groups.map(({ testName, entries }, index) => (
        <div key={index} className={testName === null ? '' : 'my-2 border-l border-border pl-3'}>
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
  )
}
