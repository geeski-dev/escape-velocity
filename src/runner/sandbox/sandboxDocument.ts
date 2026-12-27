/**
 * The sandbox's Content Security Policy: it blocks resource requests (fetch,
 * XHR, images, scripts, styles) and stops a form being sent, which `default-src`
 * doesn't cover (DECISIONS.md D23). It doesn't stop the sandbox navigating itself
 * (spec, "Known gaps"). Both script allowances are part of the design: the
 * runtime is inlined, and compiled code arrives by message and is evaluated.
 * Never loosened to make something pass (spec, "Sandbox").
 */
const NETWORK_POLICY =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; form-action 'none'"

/**
 * The whole document a sandbox loads, with the runtime inlined so it fetches
 * nothing. The policy's tag comes before the runtime's script: a policy covers
 * only what is parsed after it.
 */
export function buildSandboxDocument(runtimeSource: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${NETWORK_POLICY}"></head><body><script>${escapeInlineScript(runtimeSource)}</script></body></html>`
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
