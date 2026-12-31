import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { plain, readResult, render } from './comment.mjs'

const at = { patch: 'abc123', commit: '8db6ef0aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', repo: 'o/r' }
const finding = (over = {}) => ({ severity: 'minor', file: 'src/a.ts', line: 3, title: 'T', steps: 'S', fix: 'F', ...over })
const answer = (over) => JSON.stringify({ is_error: false, structured_output: { findings: [] }, ...over })

test('nothing found says so, and names what was reviewed', () => {
  const body = render(readResult(answer()), at)
  assert.match(body, /^<!-- bug-review patch:abc123 serious:0 minor:0 -->\n\*\*Bug review: nothing found/)
  assert.match(body, /8db6ef0/)
})

test('serious findings come first, each with a link to its line', () => {
  const findings = [finding(), finding({ severity: 'serious', title: 'Loses the draft' })]
  const body = render({ findings }, at)
  assert.match(body, /serious:1 minor:1/)
  assert.match(body, /1\. \*\*Serious: Loses the draft\*\*[\s\S]*2\. \*\*Minor: T/)
  assert.match(body, /\[`src\/a\.ts:3`\]\(https:\/\/github\.com\/o\/r\/blob\/8db6ef0a+\/src\/a\.ts#L3\)/)
})

test('a review that failed is never shown as a clean one', () => {
  const failures = ['', 'not json', answer({ is_error: true, result: 'Not logged in' }), answer({ structured_output: undefined })]
  for (const json of failures) {
    const body = render(readResult(json), at)
    assert.match(body, /^<!-- bug-review patch:none -->\n\*\*Bug review didn't run:/)
    assert.doesNotMatch(body, /nothing found/)
  }
})

test("the reviewer's text can't notify anyone, hide text or break out of its line", () => {
  assert.equal(plain('hi @geeski\n\n# Big <!-- x'), 'hi @\u200bgeeski # Big &lt;!-- x')
  assert.equal(plain('x'.repeat(700)).length, 601)
  const odd = render({ findings: [finding({ file: 'a](http://evil) @you', line: 1 })] }, at)
  assert.doesNotMatch(odd, /\/blob\//)
  assert.doesNotMatch(odd, /@you/)
})

test('a long list is cut, and says how much', () => {
  assert.match(render({ findings: Array.from({ length: 13 }, () => finding()) }, at), /3 more not shown/)
})

test('run as a command: exit 1 when there is no answer', () => {
  const script = fileURLToPath(new URL('./comment.mjs', import.meta.url))
  const { status, stdout } = spawnSync('node', [script, '/no/such/file', at.patch, at.commit, at.repo], { encoding: 'utf8' })
  assert.equal(status, 1)
  assert.match(stdout, /didn't run/)
})
