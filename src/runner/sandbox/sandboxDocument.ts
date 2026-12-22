/** The whole document a sandbox loads, with the runtime inlined so it fetches nothing. */
export function sandboxDocument(runtimeSource: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"></head><body><script>${escapeInlineScript(runtimeSource)}</script></body></html>`
}

/**
 * Stops the HTML parser reading script text as markup: `</script` would end the
 * script early, and `<!--` followed by `<script` would swallow its real end tag
 * (docs/runner-spike-notes.md, "What broke along the way", item 6).
 *
 * `\x3C` means `<` inside a string, a template or a regular expression, which
 * is where a bundle holds such text. It would break one written as bare code.
 */
function escapeInlineScript(source: string): string {
  return source.replace(/<(?=\/script|!--)/gi, '\\x3C')
}
