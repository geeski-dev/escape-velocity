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
} else console.log(JSON.stringify(state.pulls))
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
  const ticket = (merge) => `# T\n\n**Blocked by:** none\n\n**Status:** ready-for-agent\n\n**Runs:** cloud\n\n**Merge:** ${merge}\n`
  git('checkout', '-q', '-b', 'main')
  put({
    'shared.txt': 'one\n',
    '.scratch/f/issues/31-auto.md': ticket('auto'),
    '.scratch/f/issues/32-human.md': ticket('human (look first)'),
    '.scratch/f/issues/33-auto.md': ticket('auto'),
  })
  git('push', '-q', 'origin', 'main')
  const state = { pulls: [], checks: {}, green: ['Checks', 'Secret scan', 'Harness files'].map((name, id) => ({ id, name, status: 'completed', conclusion: 'success' })) }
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
  return { state, open, moveMain, queue, calls, git }
}

test('an auto ticket with green checks is squash-merged at the commit that was checked', () => {
  const { open, queue, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n' })
  assert.match(queue('next').out, /#1 {2}ready {2}auto[\s\S]*NEXT: merge #1/)
  assert.equal(calls(), '')
  assert.match(queue('merge', '1').out, /#1: merged/)
  assert.match(calls(), new RegExp(`pulls/1/merge -X PUT -f merge_method=squash -f sha=${sha} -f commit_title=PR 1 \\(#1\\)`))
})

test("a human ticket waits, and merges only with the human's yes", () => {
  const { open, queue, calls } = world()
  open(2, '32-human', { 'a.txt': 'a\n' })
  assert.match(queue('next').out, /human: look first[\s\S]*NEXT: human #2/)
  const refused = queue('merge', '2')
  assert.equal(refused.status, 1)
  assert.match(refused.out, /says human on main/)
  assert.equal(calls(), '')
  assert.match(queue('merge', '2', '--human-approved').out, /#2: merged/)
})

test('a branch that rewrites its own ticket to auto is still human', () => {
  const { open, queue } = world()
  open(2, '32-human', { '.scratch/f/issues/32-human.md': '**Merge:** auto\n' })
  assert.match(queue('merge', '2').out, /says human on main/)
})

test("a fork can't borrow a ticket's number", () => {
  const { open, queue, calls } = world()
  open(1, '31-auto', { 'a.txt': 'a\n' }, 'stranger/origin')
  assert.match(queue('next').out, /Ignored 1 pull request\(s\) from forks[\s\S]*NEXT: idle/)
  assert.equal(queue('merge', '1', '--human-approved').status, 1)
  assert.equal(calls(), '')
})

test('a branch with no ticket on main is human', () => {
  const { open, queue } = world()
  open(9, 'docs-something', { 'a.txt': 'a\n' })
  assert.match(queue('next').out, /no ticket on main for this branch[\s\S]*NEXT: human #9/)
})

test('main moved: the branch is updated, not merged', () => {
  const { open, moveMain, queue, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n' })
  moveMain({ 'b.txt': 'b\n' })
  assert.match(queue('next').out, /NEXT: update #1/)
  assert.match(queue('merge', '1').out, /"behind", not "ready"/)
  assert.match(queue('update', '1').out, /updating from main/)
  assert.match(calls(), new RegExp(`pulls/1/update-branch -X PUT -f expected_head_sha=${sha}`))
})

test('clashes are named, with each other and with main', () => {
  const { open, moveMain, queue, git } = world()
  open(1, '31-auto', { 'shared.txt': 'two\n' })
  open(3, '33-auto', { 'shared.txt': 'three\n' })
  assert.match(queue('next').out, /#1 [\s\S]*clashes with #3 in shared\.txt[\s\S]*NEXT: merge #1/)
  moveMain({ 'shared.txt': 'four\n' })
  assert.match(queue('next').out, /conflict[\s\S]*conflicts with main in shared\.txt[\s\S]*NEXT: wait/)
  assert.equal(git('status', '--short'), '')
})

test('red checks and a red main stop a merge, whoever approved it', () => {
  const { open, queue, state, git, calls } = world()
  const sha = open(1, '31-auto', { 'a.txt': 'a\n' })
  const red = [{ id: 9, name: 'Checks', status: 'completed', conclusion: 'failure' }]
  state.checks[sha] = [...state.green, ...red]
  assert.match(queue('merge', '1', '--human-approved').out, /"failed", not "ready"/)
  delete state.checks[sha]
  state.checks[git('rev-parse', 'main')] = [...state.green, ...red]
  assert.match(queue('next').out, /NEXT: stop \(main is red: Checks\)/)
  assert.match(queue('merge', '1', '--human-approved').out, /main is red/)
  assert.equal(calls(), '')
})

test('bad input is refused, and tickets lists what can start', () => {
  const { open, queue } = world()
  for (const args of [[], ['merge'], ['merge', 'x'], ['merge', '1', '--force']]) assert.equal(queue(...args).status, 1, args.join(' '))
  open(1, '31-auto', { 'a.txt': 'a\n' })
  assert.match(queue('tickets').out, /most useful first: 32, 33/)
})
