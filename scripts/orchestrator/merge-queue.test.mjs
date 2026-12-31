// Runs the real script against a real git repository and a stand-in for `gh`.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./merge-queue.mjs', import.meta.url))

const FAKE_GH = `#!/usr/bin/env node
const { readFileSync, appendFileSync } = require('node:fs')
const state = JSON.parse(readFileSync(process.env.FAKE_STATE, 'utf8'))
const [, path, ...rest] = process.argv.slice(2)
if (rest.includes('PUT')) {
  appendFileSync(process.env.FAKE_STATE + '.calls', [path, ...rest].join(' ') + '\\n')
  console.log(JSON.stringify(path.endsWith('/merge') ? { merged: true } : { message: 'Updating' }))
} else if (path.includes('/check-runs')) {
  console.log(JSON.stringify({ check_runs: state.checks[path.match(/commits\\/(\\w+)/)[1]] ?? state.green }))
} else if (path.includes('/comments')) console.log(JSON.stringify(state.comments ?? []))
else console.log(JSON.stringify(state.pulls))
`

function world() {
  const root = mkdtempSync(join(tmpdir(), 'merge-queue-'))
  const [origin, work, bin] = ['geeski/origin.git', 'work', 'bin'].map((name) => join(root, name))
  mkdirSync(bin)
  writeFileSync(join(bin, 'gh'), FAKE_GH)
  chmodSync(join(bin, 'gh'), 0o755)
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin])
  execFileSync('git', ['clone', '-q', origin, work], { stdio: 'ignore' })
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  const put = (files) => {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(join(work, path, '..'), { recursive: true })
      writeFileSync(join(work, path), text)
    }
    git('add', '-A')
    git('commit', '-q', '-m', 'change')
  }
  const ticket = (merge, status = 'ready-for-agent') => `# T\n\n**Blocked by:** none\n\n**Status:** ${status}\n\n**Runs:** cloud\n\n**Merge:** ${merge}\n`
  git('checkout', '-q', '-b', 'main')
  put({
    'shared.txt': 'one\n',
    '.scratch/f/issues/31-auto.md': ticket('auto'),
    '.scratch/f/issues/32-human.md': ticket('human (look first)'),
    '.scratch/f/issues/33-auto.md': ticket('auto'),
  })
  git('push', '-q', 'origin', 'main')
  const state = { pulls: [], checks: {}, green: ['Checks', 'Secret scan', 'Harness files'].map((name, id) => ({ id, name, status: 'completed', conclusion: 'success', app: { slug: 'github-actions' } })) }
  const open = (number, ref, files, from = 'geeski/origin') => {
    git('checkout', '-q', '-b', ref, 'main')
    put(files)
    git('push', '-q', 'origin', ref)
    state.pulls.push({ number, title: `PR ${number}`, draft: false, head: { ref, repo: { full_name: from } } })
    const sha = git('rev-parse', 'HEAD')
    git('checkout', '-q', 'main')
    return sha
  }
  const moveMain = (files) => { put(files); git('push', '-q', 'origin', 'main') }
  const queue = (...args) => {
    writeFileSync(join(root, 'state'), JSON.stringify(state))
    const { status, stdout, stderr } = spawnSync('node', [script, ...args], {
      cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, FAKE_STATE: join(root, 'state') },
    })
    return { status, out: stdout + stderr }
  }
  const calls = () => { try { return readFileSync(join(root, 'state.calls'), 'utf8') } catch { return '' } }
  /** The change every real ticket's branch makes: its own ticket marked done. */
  const finish = (name, merge = 'auto') => ({ [`.scratch/f/issues/${name}.md`]: ticket(merge, 'done') })
  return { state, open, moveMain, queue, calls, git, finish, ticket }
}

test('an auto ticket with green checks is squash-merged at the commit that was checked', () => {
  const { open, finish, queue, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n', ...finish('31-auto') })
  assert.match(queue('next').out, /#1 {2}ready {2}auto[\s\S]*NEXT: merge #1/)
  assert.equal(calls(), '')
  assert.match(queue('merge', '1').out, /#1: merged/)
  assert.match(calls(), new RegExp(`pulls/1/merge -X PUT -f merge_method=squash -f sha=${sha} -f commit_title=PR 1 \\(#1\\) -f commit_message=Merged by the merge queue\\. `))
})

test("a human ticket waits, and merges only with the human's yes", () => {
  const { open, finish, queue, calls } = world()
  open(2, '32-human', { 'a.txt': 'a\n' })
  assert.match(queue('next').out, /human: look first[\s\S]*NEXT: human #2/)
  const refused = queue('merge', '2')
  assert.equal(refused.status, 1)
  assert.match(refused.out, /says human on main/)
  assert.equal(calls(), '')
  assert.match(queue('merge', '2', '--human-approved').out, /#2: merged/)
})

test('a branch that rewrites its own ticket to auto is still human', () => {
  const { open, finish, queue } = world()
  open(2, '32-human', { '.scratch/f/issues/32-human.md': '**Merge:** auto\n' })
  assert.match(queue('merge', '2').out, /says human on main/)
})

test("a fork can't borrow a ticket's number", () => {
  const { open, finish, queue, calls } = world()
  open(1, '31-auto', { 'a.txt': 'a\n', ...finish('31-auto') }, 'stranger/origin')
  assert.match(queue('next').out, /Ignored 1 pull request\(s\) from forks[\s\S]*NEXT: idle/)
  assert.equal(queue('merge', '1', '--human-approved').status, 1)
  assert.equal(calls(), '')
})

test('a branch with no ticket on main is human', () => {
  const { open, finish, queue } = world()
  open(9, 'docs-something', { 'a.txt': 'a\n' })
  assert.match(queue('next').out, /no ticket on main for this branch[\s\S]*NEXT: human #9/)
})

test('main moved: the branch is updated, not merged', () => {
  const { open, finish, moveMain, queue, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n', ...finish('31-auto') })
  moveMain({ 'b.txt': 'b\n' })
  assert.match(queue('next').out, /NEXT: update #1/)
  assert.match(queue('merge', '1').out, /"behind", not "ready"/)
  assert.match(queue('update', '1').out, /updating from main/)
  assert.match(calls(), new RegExp(`pulls/1/update-branch -X PUT -f expected_head_sha=${sha}`))
})

test('clashes are named, with each other and with main', () => {
  const { open, finish, moveMain, queue, git } = world()
  open(1, '31-auto', { 'shared.txt': 'two\n', ...finish('31-auto') })
  open(3, '33-auto', { 'shared.txt': 'three\n', ...finish('33-auto') })
  assert.match(queue('next').out, /#1 [\s\S]*clashes with #3 in shared\.txt[\s\S]*NEXT: merge #1/)
  moveMain({ 'shared.txt': 'four\n' })
  assert.match(queue('next').out, /conflict[\s\S]*conflicts with main in shared\.txt[\s\S]*NEXT: wait/)
  assert.equal(git('status', '--short'), '')
})

test('red checks and a red main stop a merge, whoever approved it', () => {
  const { open, finish, queue, state, git, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n', ...finish('31-auto') })
  const red = [{ id: 9, name: 'Checks', status: 'completed', conclusion: 'failure', app: { slug: 'github-actions' } }]
  state.checks[sha] = [...state.green, ...red]
  assert.match(queue('merge', '1', '--human-approved').out, /"failed", not "ready"/)
  delete state.checks[sha]
  state.checks[git('rev-parse', 'main')] = [...state.green, ...red]
  assert.match(queue('next').out, /NEXT: stop \(main is red: Checks\)/)
  assert.match(queue('merge', '1', '--human-approved').out, /main is red/)
  assert.equal(calls(), '')
})

test('bad input is refused, and tickets lists what can start', () => {
  const { open, finish, queue } = world()
  for (const args of [[], ['merge'], ['merge', 'x'], ['merge', '1', '--force']]) assert.equal(queue(...args).status, 1, args.join(' '))
  open(1, '31-auto', { 'a.txt': 'a\n', ...finish('31-auto') })
  assert.match(queue('tickets').out, /most useful first: 32, 33/)
})

test("a human ticket's work on a branch named for an auto ticket is human", () => {
  const { open, queue, finish, calls } = world()
  open(1, '31-auto', { 'a.txt': 'a\n', ...finish('32-human', 'human (look first)') })
  assert.match(queue('merge', '1').out, /says ticket 31, but it marks ticket 32 done/)
  assert.equal(calls(), '')
})

test("a branch that turns another ticket's tag to auto is human", () => {
  const { open, queue, finish, ticket } = world()
  open(1, '31-auto', { ...finish('31-auto'), '.scratch/f/issues/32-human.md': ticket('auto') })
  assert.match(queue('merge', '1').out, /changes ticket 32's Merge line/)
})

test('two tickets with one number are human', () => {
  const { open, moveMain, queue, finish, ticket } = world()
  moveMain({ '.scratch/g/issues/31-other.md': ticket('auto') })
  open(1, '31-auto', finish('31-auto'))
  assert.match(queue('merge', '1').out, /two tickets are numbered 31/)
})

test('a title or commit message that skips the checks stops the merge', () => {
  const { open, queue, finish, state, calls } = world()
  open(1, '31-auto', finish('31-auto'))
  state.pulls[0].title = 'feat: a thing [skip ci]'
  assert.match(queue('next').out, /skips-checks[\s\S]*tells GitHub to skip[\s\S]*NEXT: wait/)
  assert.match(queue('merge', '1', '--human-approved').out, /"skips-checks", not "ready"/)
  assert.equal(calls(), '')
})

test('main with no checks yet is said out loud', () => {
  const { queue, state, git } = world()
  state.checks[git('rev-parse', 'main')] = []
  assert.match(queue('next').out, /main has no result yet for: Secret scan, Checks/)
})

test('a merge waits for the bug review, then for the session to act on it, but not when the human says merge', () => {
  const { open, queue, finish, state } = world()
  const sha = open(1, '31-auto', finish('31-auto'))
  const review = { id: 9, name: 'Bug review', status: 'in_progress', app: { slug: 'github-actions' } }
  const ended = (minutesAgo) => ({ ...review, status: 'completed', conclusion: 'success', completed_at: new Date(Date.now() - minutesAgo * 60_000) })
  const say = (login) => ({ user: { login }, body: '<!-- bug-review patch:a1 serious:1 minor:0 -->\n' })
  state.checks[sha] = [...state.green, review]
  assert.match(queue('next').out, /pending[\s\S]*bug review is still running[\s\S]*NEXT: wait #1/)
  state.checks[sha] = [...state.green, ended(1)]
  state.comments = [say('github-actions[bot]')]
  assert.match(queue('next').out, /found 1 serious[\s\S]*NEXT: wait #1/)
  state.comments = [say('a-stranger')]
  assert.match(queue('next').out, /NEXT: merge #1/)
  state.comments = [say('github-actions[bot]')]
  state.checks[sha] = [...state.green, ended(11)]
  assert.match(queue('next').out, /NEXT: merge #1/)
  const other = open(2, '32-human', finish('32-human', 'human (look first)'))
  state.checks[other] = [...state.green, review]
  assert.match(queue('merge', '2', '--human-approved').out, /#2: merged/)
})
