import { textSpans } from './textSpans'

/** A line of problem text or of a hidden test's wording, with its code and bold spans shown as such. */
export function InlineText({ text }: { text: string }) {
  return textSpans(text).map((span, index) => {
    if (span.style === 'code') {
      return (
        <code key={index} className="rounded bg-surface px-1 py-0.5 font-code text-[0.9em]">
          {span.text}
        </code>
      )
    }
    if (span.style === 'bold') return <strong key={index}>{span.text}</strong>
    return span.text
  })
}
