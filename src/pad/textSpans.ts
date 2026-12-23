/** A run of text shown one way: as typed, as inline code or as bold. */
export interface TextSpan {
  style: 'plain' | 'code' | 'bold'
  text: string
}

/**
 * A code span or a bold span, each around at least one character. Whichever
 * opens first wins, and the other's marks inside it are left as typed.
 */
const MARKED = /`([^`]+)`|\*\*(.+?)\*\*/g

/**
 * Splits a line of problem text or a hidden test's wording into spans. A
 * backtick span is code and a `**` span is bold. The two don't nest and
 * nothing else is interpreted; this is not markdown.
 */
export function textSpans(text: string): TextSpan[] {
  const spans: TextSpan[] = []
  let plainFrom = 0
  for (const match of text.matchAll(MARKED)) {
    if (match.index > plainFrom) {
      spans.push({ style: 'plain', text: text.slice(plainFrom, match.index) })
    }
    const [marked, code, bold] = match
    spans.push(code === undefined ? { style: 'bold', text: bold } : { style: 'code', text: code })
    plainFrom = match.index + marked.length
  }
  if (plainFrom < text.length) spans.push({ style: 'plain', text: text.slice(plainFrom) })
  return spans
}
