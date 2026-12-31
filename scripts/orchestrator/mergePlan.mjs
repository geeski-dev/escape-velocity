// The merge queue's rules, with no I/O: which pull request comes next, and what to do with it.
// `merge-queue.mjs` reads git and GitHub and acts. The human's `Merge:` line decides whether a pull request may
// merge, GitHub's checks decide whether it is good enough, and this file decides the order.

/** The checks branch protection requires on `main` (scripts/protect-main.sh). */
export const REQUIRED = ['Secret scan', 'Checks', 'Harness files']
/** The check that waits for the human's label. Failing alone, it means "ask the human", not "broken". */
const LABEL_CHECK = 'Harness files'

/** Reads the lines of a ticket that the queue needs. Anything unclear about `Merge:` counts as `human`. */
export function parseTicket(text) {
  const line = (name) => text.match(new RegExp(`^\\*\\*${name}:\\*\\*[ \\t]*(.*)$`, 'm'))?.[1].trim() ?? ''
  const merge = line('Merge')
  const why = merge.match(/^human\s*\((.*)\)$/)?.[1]
  return {
    done: line('Status') === 'done',
    ready: line('Status') === 'ready-for-agent',
    cloud: /^cloud\b/.test(line('Runs')),
    mergeLine: merge,
    merge: merge === 'auto' ? 'auto' : 'human',
    why: merge === 'auto' ? '' : (why ?? (merge ? `unclear Merge line: ${merge}` : 'no Merge line')),
    blockedBy: [...line('Blocked by').matchAll(/(?:^|;\s*)(\d+)\b/g)].map((m) => Number(m[1])),
  }
}

/**
 * Why a pull request can't use its ticket's `auto`, or an empty string if it can. The branch's name says which
 * ticket it is, and a name can be wrong. So the change itself has to finish that ticket and no other, and it may
 * not touch any ticket's `Merge:` line. `changed` holds the ticket files it changes, as on main and as on the branch.
 */
export function refuseAuto(number, changed) {
  const relabelled = changed.find((t) => (t.before?.mergeLine ?? '') !== (t.after?.mergeLine ?? ''))
  if (relabelled) return `it changes ticket ${relabelled.number}'s Merge line`
  const finished = changed.filter((t) => t.after?.done && !t.before?.done).map((t) => t.number)
  if (finished.length !== 1 || finished[0] !== number) {
    return `its branch says ticket ${number}, but it marks ${finished.length ? `ticket ${finished.join(' and ')}` : 'no ticket'} done`
  }
  return ''
}

/** Whether this text would make GitHub skip the checks on the commit it ends up in. */
export function skipsChecks(text) {
  return /\[(skip ci|ci skip|no ci|skip actions|actions skip)\]|^skip-checks:\s*true/im.test(text)
}

/** How many unbuilt tickets wait on this one, directly or through others. */
export function countUnblocks(tickets, number) {
  const waiting = new Set()
  const walk = (n) => {
    for (const [other, ticket] of tickets) {
      if (ticket.done || waiting.has(other) || !ticket.blockedBy.includes(n)) continue
      waiting.add(other)
      walk(other)
    }
  }
  walk(number)
  waiting.delete(number)
  return waiting.size
}

/** Tickets a cloud session could start now: ready, marked `cloud`, every blocker done, no pull request open. */
export function startable(tickets, openTickets) {
  return [...tickets]
    .filter(([n, t]) => t.ready && t.cloud && !openTickets.includes(n))
    .filter(([, t]) => t.blockedBy.every((b) => tickets.get(b)?.done))
    .map(([n]) => n)
    .sort((a, b) => countUnblocks(tickets, b) - countUnblocks(tickets, a) || a - b)
}

/**
 * The newest run of each check on a commit. Only GitHub Actions' own count, as in branch protection: another app can
 * report a check under any name.
 */
function newestRuns(runs) {
  const newest = new Map()
  for (const run of runs) {
    if (run.app?.slug !== 'github-actions') continue
    if (!(newest.get(run.name)?.id > run.id)) newest.set(run.name, run)
  }
  return newest
}

/** How long a ticket's session has to act on what the bug review found, before its pull request may merge. */
const MINUTES_TO_ACT = 10

/**
 * Why the bug review holds up a merge that no human asked for, or an empty string. What it finds never blocks one, but
 * a merge right after it would leave the ticket's session no time to fix anything. No run means nothing to wait for.
 * `readComment` gives the review's comment, whose first line says how much it found.
 */
export function reviewHold(runs, readComment, now) {
  const run = newestRuns(runs).get('Bug review')
  if (!run) return ''
  if (run.status !== 'completed') return 'the bug review is still running'
  const minutesLeft = Math.ceil(MINUTES_TO_ACT - (now - Date.parse(run.completed_at)) / 60_000)
  if (!(minutesLeft > 0)) return ''
  const [, serious, minor] = readComment().match(/^<!-- bug-review .*serious:(\d+) minor:(\d+)/) ?? [0, 0, 0]
  if (!(Number(serious) + Number(minor))) return ''
  return `the bug review found ${serious} serious, ${minor} minor: ${minutesLeft} more min for its ticket's session to act`
}

/** Sums up a commit's check runs. */
export function readChecks(runs, required = REQUIRED) {
  const newest = newestRuns(runs)
  const failed = []
  const pending = []
  for (const name of required) {
    const run = newest.get(name)
    if (!run || run.status !== 'completed') pending.push(name)
    else if (run.conclusion !== 'success') failed.push(name)
  }
  return { failed, pending }
}

/** What state one pull request is in. The order of these questions matters: see the comments. */
export function statusOf(pr) {
  if (pr.draft) return 'draft'
  if (pr.conflicts.length) return 'conflict'
  if (pr.skipsChecks) return 'skips-checks'
  if (pr.checks.failed.some((name) => name !== LABEL_CHECK)) return 'failed'
  // Before the label question: a commit that arrives after the human's label cancels it.
  if (!pr.current) return 'behind'
  if (pr.checks.pending.length || pr.hold) return 'pending'
  if (pr.checks.failed.length) return 'needs-label'
  return 'ready'
}

/**
 * Puts the pull requests in merge order. One that clashes with nothing open costs nobody anything, so it goes
 * first. Between two that clash, the one more tickets wait on goes first and the other does the rework.
 */
export function inOrder(prs) {
  return [...prs].sort(
    (a, b) =>
      Number(a.clashes.length > 0) - Number(b.clashes.length > 0) ||
      b.unblocks - a.unblocks ||
      a.number - b.number,
  )
}

/** The one next step. `prs` must already carry `status`. */
export function nextStep(mainFailed, prs) {
  if (mainFailed.length) return { do: 'stop', why: `main is red: ${mainFailed.join(', ')}` }

  const order = inOrder(prs)
  const moving = (pr) => ['behind', 'pending', 'ready'].includes(pr.status)
  const auto = order.filter((pr) => pr.merge === 'auto' && moving(pr))
  // A ready one waits only for a pull request ahead of it that it clashes with, so the right one does the rework.
  const mergeable = auto.find(
    (pr, i) =>
      pr.status === 'ready' && !auto.slice(0, i).some((ahead) => pr.clashes.includes(ahead.number)),
  )
  if (mergeable) return { do: 'merge', number: mergeable.number }
  // One at a time: refreshing two would waste the second one's CI run as soon as the first merges.
  const running = auto.find((pr) => pr.status === 'pending')
  if (running) return { do: 'wait', number: running.number, why: 'its checks are running' }
  const stale = auto.find((pr) => pr.status === 'behind')
  if (stale) return { do: 'update', number: stale.number }

  // Nothing left that may merge by itself. Get the human's into a state where one press merges it.
  const human = order.filter((pr) => pr.merge === 'human' && moving(pr))
  const waiting = order.filter(
    (pr) => pr.status === 'needs-label' || (pr.merge === 'human' && pr.status === 'ready'),
  )
  if (waiting.length) return { do: 'human', numbers: waiting.map((pr) => pr.number) }
  const humanRunning = human.find((pr) => pr.status === 'pending')
  if (humanRunning) return { do: 'wait', number: humanRunning.number, why: 'its checks are running' }
  const humanStale = human.find((pr) => pr.status === 'behind')
  if (humanStale) return { do: 'update', number: humanStale.number }
  if (prs.some((pr) => ['conflict', 'failed', 'skips-checks'].includes(pr.status))) {
    return { do: 'wait', why: 'every open pull request needs its ticket agent' }
  }
  return { do: 'idle' }
}

/** Why this pull request may not merge now, or an empty string if it may. */
export function refuseMerge(pr, step, humanApproved) {
  if (!pr) return 'no open pull request with that number, from this repository, into main'
  if (step.do === 'stop') return step.why
  if (pr.status !== 'ready') return `it is "${pr.status}", not "ready"`
  if (humanApproved) return ''
  if (pr.merge !== 'auto') return `its ticket says human on main (${pr.why})`
  if (step.do !== 'merge' || step.number !== pr.number) return `it is not next; next is: ${describe(step)}`
  return ''
}

export function describe(step) {
  const target = step.numbers ? step.numbers.map((n) => `#${n}`).join(', ') : step.number ? `#${step.number}` : ''
  return [step.do, target, step.why && `(${step.why})`].filter(Boolean).join(' ')
}
