import type { ReactNode } from 'react'
import type { Manifest } from '../problems/problem'
import { shownAs } from '../problems/shownAs'
import { InlineText } from './InlineText'
import { Panel } from './Panel'

interface ProblemPanelProps {
  manifest: Manifest
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/**
 * The problem as the user reads it. Everything shown comes from the manifest. An Ascension
 * problem is shown by its codename, with no title and no ID.
 */
export function ProblemPanel({ manifest, className }: ProblemPanelProps) {
  const { id, title } = shownAs(manifest)
  const { difficulty, target, window: windowMinutes } = manifest
  const { prompt, contract, contractNotes, core } = manifest
  return (
    <Panel title="Problem" collapses="left" className={className}>
      <div className="flex flex-col gap-4 p-3 text-sm wrap-anywhere">
        <div>
          {id !== null && <p className="font-code text-xs text-muted">{id}</p>}
          <h3 className="mt-1 text-base font-semibold">{title}</h3>
          <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <Fact term="Difficulty">{difficulty} of 5</Fact>
            <Fact term="Target">{target} min</Fact>
            <Fact term="Window">{windowMinutes} min</Fact>
          </dl>
        </div>
        <p>
          <InlineText text={prompt} />
        </p>
        <Section title="Contract">
          <pre className="rounded border border-border bg-surface p-2 font-code text-xs whitespace-pre-wrap">
            {contract}
          </pre>
          {contractNotes.map((note) => (
            <p key={note} className="mt-2 text-xs text-muted">
              <InlineText text={note} />
            </p>
          ))}
        </Section>
        <Section title="Core">
          <ul className="flex list-disc flex-col gap-2 pl-4 marker:text-muted">
            {core.map((requirement) => (
              <li key={requirement}>
                <InlineText text={requirement} />
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </Panel>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="flex gap-1.5">
      <dt className="text-muted">{term}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h3 className="mb-2 text-xs tracking-wide text-muted uppercase">{title}</h3>
      {children}
    </section>
  )
}
