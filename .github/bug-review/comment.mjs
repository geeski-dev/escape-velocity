// Turns the reviewer's answer into the one comment it leaves on a pull request.
// Usage: node comment.mjs <result.json> <patch id> <commit> <owner/repo>   (prints the comment)
// Exit 1 = the review didn't run. The comment says so, and never looks like a clean review.
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const MOST_SHOWN = 10

/** The reviewer's text, made safe to post: it can't notify anyone, hide text or run past the comment. */
export function plain(text, most = 600) {
  const line = String(text ?? '').replace(/\s+/g, ' ').trim()
  const cut = line.length > most ? `${line.slice(0, most)}…` : line
  return cut.replaceAll('<', '&lt;').replaceAll('@', '@\u200b')
}

/** The findings in the answer `claude -p --output-format json` printed, or why there are none to trust. */
export function readResult(json) {
  let answer
  try {
    answer = JSON.parse(json)
  } catch {
    return { error: 'the reviewer gave no answer' }
  }
  if (answer?.is_error) return { error: plain(answer.result || 'the reviewer reported an error', 200) }
  const findings = answer?.structured_output?.findings
  if (!Array.isArray(findings)) return { error: 'the reviewer finished without a list of findings' }
  return { findings }
}

function place({ file, line }, commit, repo) {
  const name = `${file}:${line}`
  if (!/^[\w./@+-]+$/.test(file) || !Number.isInteger(line)) return plain(name, 200)
  return `[\`${name}\`](https://github.com/${repo}/blob/${commit}/${encodeURI(file)}#L${line})`
}

export function render({ findings, error }, { patch, commit, repo }) {
  // The first line is read by the workflow, so an unchanged change isn't reviewed twice. A failed one is retried.
  if (error) {
    return `<!-- bug-review patch:none -->\n**Bug review didn't run:** ${error}\n\nThis says nothing about the code. The next push tries again.\n`
  }
  const serious = findings.filter((f) => f.severity === 'serious')
  const minor = findings.filter((f) => f.severity !== 'serious')
  const head = `<!-- bug-review patch:${patch} serious:${serious.length} minor:${minor.length} -->`
  const at = `Reviewed at \`${commit.slice(0, 7)}\`. On trial: this never blocks a merge.`
  if (!findings.length) return `${head}\n**Bug review: nothing found.**\n\n${at}\n`
  const shown = [...serious, ...minor].slice(0, MOST_SHOWN)
  const list = shown.map(
    (f, i) =>
      `${i + 1}. **${f.severity === 'serious' ? 'Serious' : 'Minor'}: ${plain(f.title, 200)}** (${place(f, commit, repo)})\n` +
      `   - ${plain(f.steps)}\n   - Fix: ${plain(f.fix)}`,
  )
  const more = findings.length > shown.length ? `\n\n${findings.length - shown.length} more not shown.` : ''
  return `${head}\n**Bug review: ${serious.length} serious, ${minor.length} minor.**\n\n${list.join('\n')}${more}\n\n${at}\n`
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [path, patch, commit, repo] = process.argv.slice(2)
  let json = ''
  try {
    json = readFileSync(path, 'utf8')
  } catch {
    // no file: readResult says there was no answer
  }
  const result = readResult(json)
  process.stdout.write(render(result, { patch, commit, repo }))
  process.exitCode = result.error ? 1 : 0
}
