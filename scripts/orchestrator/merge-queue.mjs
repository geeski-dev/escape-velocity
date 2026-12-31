#!/usr/bin/env node
// The orchestrator's hands. The only way an agent merges a pull request in this repo.
//
//   node scripts/orchestrator/merge-queue.mjs next              every open pull request, and the one next step
//   node scripts/orchestrator/merge-queue.mjs tickets           tickets a cloud session could start now
//   node scripts/orchestrator/merge-queue.mjs update <number>   bring its branch up to date with main
//   node scripts/orchestrator/merge-queue.mjs merge <number>    squash-merge it, if its ticket and checks allow
//     --human-approved   for a `Merge: human` ticket, only when the human named this pull request in the session
//
// Everything is read again on every call, so nothing acts on a stale picture. The `Merge:` line is read from
// main, never from the branch. Pull requests from forks are ignored: the repo is public, and a stranger's branch
// could carry a ticket's number. Rules: mergePlan.mjs. Reads GitHub's REST API through `gh api`, because `gh pr`
// uses GraphQL, which cloud sessions can't reach.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  REQUIRED, countUnblocks, describe, inOrder, nextStep, parseTicket, readChecks, refuseAuto, refuseMerge, reviewHold,
  skipsChecks, startable, statusOf,
} from './mergePlan.mjs'

const run = (file, args, options = {}) =>
  execFileSync(file, args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], ...options })
const git = (...args) => run('git', args).trim()
const api = (path, ...args) => {
  const out = run('gh', ['api', path, ...args]).trim()
  return out ? JSON.parse(out) : {}
}

function fail(message) {
  console.error(`merge-queue: ${message}`)
  process.exit(1)
}

/** owner/name, from the last two parts of the remote's address. Works for a cloud session's proxy address too. */
function repoName() {
  const match = git('remote', 'get-url', 'origin').match(/([^/:]+)\/([^/]+?)(?:\.git)?\/?$/)
  if (!match) fail("can't read the repository's name from the origin remote")
  return `${match[1]}/${match[2]}`
}

const ticketNumber = (path) => Number(path.match(/\/issues\/(\d+)-[^/]+\.md$/)?.[1] ?? NaN)

function readTickets() {
  const tickets = new Map()
  for (const path of git('ls-tree', '-r', '--name-only', 'origin/main', '.scratch').split('\n')) {
    const number = ticketNumber(path)
    if (!number) continue
    const ticket = parseTicket(git('show', `origin/main:${path}`))
    const twice = tickets.has(number) && { merge: 'human', why: `two tickets are numbered ${number}` }
    tickets.set(number, { ...ticket, ...twice })
  }
  return tickets
}

/** The ticket files a branch changes, each as it is on main and on the branch. */
function changedTickets(sha) {
  const at = (ref, path) => {
    try {
      return parseTicket(git('show', `${ref}:${path}`))
    } catch {
      return null // not there: the branch adds or deletes it
    }
  }
  const base = git('merge-base', 'origin/main', sha)
  return git('diff', '--name-only', '--no-renames', base, sha, '--', '.scratch')
    .split('\n')
    .filter(ticketNumber)
    .map((path) => ({ number: ticketNumber(path), before: at(base, path), after: at(sha, path) }))
}

/** The files that clash if these two are merged. Nothing is written to the working tree or to a branch. */
function clashingFiles(a, b) {
  try {
    git('merge-tree', '--write-tree', '--name-only', '--no-messages', a, b)
    return []
  } catch (error) {
    if (error.status !== 1) throw error // 1 = they clash; anything else is a real failure
    return error.stdout.trim().split('\n').slice(1).filter(Boolean)
  }
}

function isAncestor(a, b) {
  try {
    git('merge-base', '--is-ancestor', a, b)
    return true
  } catch (error) {
    if (error.status !== 1) throw error
    return false
  }
}

/** What the bug review last said on a pull request. Only its own workflow posts as this user. */
function reviewComment(repo, number) {
  const said = api(`repos/${repo}/issues/${number}/comments?per_page=100`)
    .filter((c) => c.user?.login === 'github-actions[bot]' && c.body.startsWith('<!-- bug-review '))
  return said.at(-1)?.body ?? ''
}

function readQueue() {
  const repo = repoName()
  if (git('rev-parse', '--is-shallow-repository') === 'true') git('fetch', '-q', '--unshallow', 'origin')
  git('fetch', '-q', 'origin', '+refs/heads/main:refs/remotes/origin/main')
  const main = git('rev-parse', 'origin/main')
  const tickets = readTickets()
  const runsOf = (sha) => api(`repos/${repo}/commits/${sha}/check-runs?per_page=100`).check_runs ?? []

  const open = api(`repos/${repo}/pulls?state=open&base=main&per_page=100`)
  const ours = open.filter((pr) => pr.head.repo?.full_name === repo)
  const prs = ours.map((pr) => {
    const ref = `refs/orchestrator/pr-${pr.number}`
    git('fetch', '-q', 'origin', `+refs/heads/${pr.head.ref}:${ref}`)
    const sha = git('rev-parse', ref)
    const runs = runsOf(sha)
    const number = Number(pr.head.ref.match(/^(\d+)-/)?.[1] ?? NaN)
    const ticket = tickets.get(number)
    const noAuto = ticket?.merge === 'auto' ? refuseAuto(number, changedTickets(sha)) : ''
    const merge = noAuto ? 'human' : (ticket?.merge ?? 'human')
    return {
      number: pr.number,
      title: pr.title,
      sha,
      draft: pr.draft,
      ticket: ticket ? number : null,
      merge,
      why: noAuto || (ticket ? ticket.why : 'no ticket on main for this branch'),
      skipsChecks: skipsChecks(`${pr.title}\n${git('log', '--format=%B', `origin/main..${sha}`)}`),
      unblocks: ticket ? countUnblocks(tickets, number) : 0,
      checks: readChecks(runs),
      hold: merge === 'auto' ? reviewHold(runs, () => reviewComment(repo, pr.number), Date.now()) : '',
      current: isAncestor(main, sha),
      conflicts: clashingFiles(main, sha),
      clashes: [],
      clashFiles: {},
    }
  })
  prs.forEach((a, i) => {
    for (const b of prs.slice(i + 1)) {
      const files = a.draft || b.draft ? [] : clashingFiles(a.sha, b.sha)
      if (!files.length) continue
      a.clashes.push(b.number)
      b.clashes.push(a.number)
      a.clashFiles[b.number] = b.clashFiles[a.number] = files
    }
  })
  for (const pr of prs) pr.status = statusOf(pr)
  // `Harness files` runs on pull requests only, so main has the other two.
  const mainChecks = readChecks(runsOf(main), REQUIRED.filter((name) => name !== 'Harness files'))
  const forks = open.length - ours.length
  return { repo, main, tickets, prs: inOrder(prs), forks, mainPending: mainChecks.pending, step: nextStep(mainChecks.failed, prs) }
}

/** One row in the shared log. It must never change what happened, so every failure is swallowed. */
function log(decision, pr, reason) {
  try {
    const lib = join(git('rev-parse', '--show-toplevel'), '.claude/hooks/log-lib.sh')
    if (!existsSync(lib)) return
    const script = '. "$0"; harness_log merge-queue "" "$1" "$2" "$3"'
    run('bash', ['-c', script, lib, `#${pr.number} ${pr.title}`, decision, reason], {
      env: { ...process.env, HARNESS_LOG_SYNC: '1' },
      timeout: 15000,
    })
  } catch {
    // the merge or update has happened either way
  }
}

function show({ prs, forks, mainPending, step }) {
  if (mainPending.length) console.log(`main has no result yet for: ${mainPending.join(', ')}`)
  if (!prs.length) console.log('No open pull requests.')
  for (const pr of prs) {
    const notes = []
    if (pr.merge === 'human') notes.push(`human: ${pr.why}`)
    if (pr.skipsChecks) notes.push('its title or a commit message tells GitHub to skip the checks on main')
    if (pr.hold) notes.push(pr.hold)
    if (pr.conflicts.length) notes.push(`conflicts with main in ${pr.conflicts.join(', ')}`)
    if (pr.checks.failed.length) notes.push(`failed: ${pr.checks.failed.join(', ')}`)
    for (const [other, files] of Object.entries(pr.clashFiles)) notes.push(`clashes with #${other} in ${files.join(', ')}`)
    console.log(`#${pr.number}  ${pr.status}  ${pr.merge}  unblocks ${pr.unblocks}  ${pr.title}`)
    for (const note of notes) console.log(`      ${note}`)
  }
  if (forks) console.log(`Ignored ${forks} pull request(s) from forks. They are the human's.`)
  console.log(`NEXT: ${describe(step)}`)
}

// A git or gh call that fails says why in one line, not in a stack trace.
process.on('uncaughtException', (error) => fail(String(error.stderr || error.message).trim()))

const [command, target, ...flags] = process.argv.slice(2)
const wanted = Number(target)
const humanApproved = flags.includes('--human-approved')
const unknown = flags.filter((flag) => flag !== '--human-approved')
if (unknown.length) fail(`unknown option ${unknown.join(' ')}`)
if (['update', 'merge'].includes(command) && !Number.isInteger(wanted)) fail(`${command} needs a pull request number`)

if (command === 'next') {
  show(readQueue())
} else if (command === 'tickets') {
  const { tickets, prs } = readQueue()
  const list = startable(tickets, prs.map((pr) => pr.ticket))
  console.log(list.length ? `Can start now, most useful first: ${list.join(', ')}` : 'No ticket can start now.')
} else if (command === 'update') {
  const { repo, prs } = readQueue()
  const pr = prs.find((candidate) => candidate.number === wanted)
  if (!pr) fail(`#${wanted} is not an open pull request from this repository into main`)
  if (pr.status !== 'behind') fail(`#${wanted} is "${pr.status}", not "behind"`)
  api(`repos/${repo}/pulls/${wanted}/update-branch`, '-X', 'PUT', '-f', `expected_head_sha=${pr.sha}`)
  log('updated', pr, 'brought up to date with main')
  console.log(`#${wanted}: updating from main. Its checks start again.`)
} else if (command === 'merge') {
  const { repo, prs, step } = readQueue()
  const pr = prs.find((candidate) => candidate.number === wanted)
  const why = refuseMerge(pr, step, humanApproved)
  if (why) fail(`won't merge #${wanted}: ${why}`)
  // `sha` makes GitHub refuse if a commit arrived since the checks were read. The message is the queue's own: left out,
  // GitHub may use the pull request's body, and text in there can make it skip the checks on main.
  const result = api(
    `repos/${repo}/pulls/${wanted}/merge`, '-X', 'PUT',
    '-f', 'merge_method=squash', '-f', `sha=${pr.sha}`, '-f', `commit_title=${pr.title} (#${wanted})`,
    '-f', `commit_message=Merged by the merge queue. What changed and why is in pull request #${wanted}.`,
  )
  if (!result.merged) fail(`GitHub did not merge #${wanted}: ${result.message ?? 'no reason given'}`)
  log('merged', pr, humanApproved ? 'the human approved it in the session' : 'Merge: auto, checks green')
  console.log(`#${wanted}: merged.`)
} else {
  fail('use one of: next, tickets, update <number>, merge <number>')
}
