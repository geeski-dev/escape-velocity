import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  countUnblocks, inOrder, nextStep, parseTicket, readChecks, refuseAuto, refuseMerge, reviewHold, skipsChecks, startable, statusOf,
} from './mergePlan.mjs'

const pr = (number, over = {}) => ({
  number, merge: 'auto', why: '', status: 'ready', unblocks: 0, clashes: [], ...over,
})
const ticket = (lines) => `# 1: A ticket\n\n${lines.join('\n\n')}\n`

test('a ticket: its lines are read, and an unclear Merge line counts as human', () => {
  const t = parseTicket(ticket([
    '**Blocked by:** 25 (New layout, 3 panels); 28 (Made-up problems)', '**Status:** ready-for-agent',
    '**Runs:** cloud', '**Merge:** auto',
  ]))
  assert.deepEqual(t, { done: false, ready: true, cloud: true, mergeLine: 'auto', merge: 'auto', why: '', blockedBy: [25, 28] })
  const merge = (line) => { const { merge: m, why } = parseTicket(ticket([line])); return [m, why] }
  assert.deepEqual(merge('**Merge:** human (first wave; changes `vite.config.ts`)'), ['human', 'first wave; changes `vite.config.ts`'])
  assert.deepEqual(merge('**Status:** done'), ['human', 'no Merge line'])
  assert.deepEqual(merge('**Merge:** automatic'), ['human', 'unclear Merge line: automatic'])
  assert.deepEqual(merge('**Merge:** auto (trust me)'), ['human', 'unclear Merge line: auto (trust me)'])
  assert.deepEqual(merge('Text that says **Merge:** auto in a sentence'), ['human', 'no Merge line'])
  assert.deepEqual(parseTicket(ticket(['**Blocked by:** none.'])).blockedBy, [])
})

const tickets = new Map([
  [1, { done: true, ready: false, cloud: true, blockedBy: [] }],
  [2, { done: false, ready: true, cloud: true, blockedBy: [1] }],
  [3, { done: false, ready: true, cloud: true, blockedBy: [2] }],
  [4, { done: false, ready: true, cloud: true, blockedBy: [3, 2] }],
  [5, { done: false, ready: true, cloud: true, blockedBy: [1] }],
  [6, { done: false, ready: true, cloud: false, blockedBy: [1] }],
])

test('unblocking counts tickets that wait through others, each once', () => {
  assert.equal(countUnblocks(tickets, 2), 2)
  assert.equal(countUnblocks(tickets, 4), 0)
  const loop = new Map([[7, { blockedBy: [8] }], [8, { blockedBy: [7] }]])
  assert.equal(countUnblocks(loop, 7), 1)
})

test('startable: blockers done, cloud, no pull request yet, most useful first', () => {
  assert.deepEqual(startable(tickets, []), [2, 5])
  assert.deepEqual(startable(tickets, [2]), [5])
})

test('checks: a missing or running check is pending, and the newer run counts', () => {
  const ok = (name, id = 1) => ({ name, id, status: 'completed', conclusion: 'success', app: { slug: 'github-actions' } })
  assert.deepEqual(readChecks([ok('Checks')]), { failed: [], pending: ['Secret scan', 'Harness files'] })
  assert.deepEqual(
    readChecks([ok('Checks', 5), { ...ok('Checks', 4), conclusion: 'failure' }, ok('Secret scan'), ok('Harness files')]),
    { failed: [], pending: [] },
  )
  assert.deepEqual(
    readChecks([{ ...ok('Checks', 5), conclusion: 'failure' }, ok('Checks', 4), ok('Secret scan'), ok('Harness files')]).failed,
    ['Checks'],
  )
  for (const conclusion of ['cancelled', 'timed_out', 'skipped', 'neutral']) {
    assert.deepEqual(readChecks([{ ...ok('Checks'), conclusion }], ['Checks']).failed, ['Checks'], conclusion)
  }
})

test("checks: another app can't answer for GitHub Actions", () => {
  const run = (id, conclusion, slug) => ({ name: 'Checks', id, status: 'completed', conclusion, app: { slug } })
  const runs = [run(1, 'failure', 'github-actions'), run(2, 'success', 'some-app')]
  assert.deepEqual(readChecks(runs, ['Checks']).failed, ['Checks'])
  assert.deepEqual(readChecks([runs[1]], ['Checks']).pending, ['Checks'])
})

test('auto: the change must finish the ticket its branch names, and leave every Merge line alone', () => {
  const t = (done, mergeLine = 'auto') => ({ done, mergeLine })
  const own = { number: 31, before: t(false), after: t(true) }
  const refuse = (...changed) => refuseAuto(31, changed)
  assert.equal(refuse(own), '')
  assert.equal(refuse(own, { number: 40, before: t(false, 'human'), after: t(false, 'human') }), '')
  assert.match(refuse(), /marks no ticket done/)
  assert.match(refuse({ number: 36, before: t(false, 'human (look)'), after: t(true, 'human (look)') }), /says ticket 31, but it marks ticket 36 done/)
  assert.match(refuse(own, { number: 36, before: t(false), after: t(true) }), /marks ticket 31 and 36 done/)
  assert.match(refuse(own, { number: 40, before: t(false, 'human'), after: t(false, 'auto') }), /changes ticket 40's Merge line/)
  assert.match(refuse(own, { number: 60, before: null, after: t(false, 'auto') }), /changes ticket 60's Merge line/)
  assert.match(refuse(own, { number: 40, before: t(false, 'human'), after: null }), /changes ticket 40's Merge line/)
})

test('text that makes GitHub skip the checks is spotted', () => {
  for (const text of ['fix: x [skip ci]', 'a\n\n[CI SKIP]', '[no ci] a', 'a [skip actions]', 'a [actions skip]', 'a\n\nskip-checks: true']) {
    assert.equal(skipsChecks(text), true, text)
  }
  assert.equal(skipsChecks('docs: say when to skip ci'), false)
})

test('the bug review holds a merge while it runs, and for ten minutes if it found something', () => {
  const now = Date.parse('2026-12-31T20:00:00Z')
  const run = (over) => ({ name: 'Bug review', id: 1, status: 'completed', app: { slug: 'github-actions' }, ...over })
  const hold = (runs, comment = '') => reviewHold(runs, () => comment, now)
  const found = '<!-- bug-review patch:a1 serious:1 minor:2 -->\ntext'
  assert.equal(hold([]), '')
  assert.match(hold([run({ status: 'in_progress' })]), /still running/)
  assert.match(hold([run({ completed_at: '2026-12-31T19:56:30Z' })], found), /1 serious, 2 minor: 7 more min/)
  assert.equal(hold([run({ completed_at: '2026-12-31T19:49:00Z' })], found), '')
  assert.equal(hold([run({ completed_at: '2026-12-31T19:59:00Z' })], '<!-- bug-review patch:a1 serious:0 minor:0 -->'), '')
  assert.equal(hold([run({ completed_at: '2026-12-31T19:59:00Z' })], '<!-- bug-review patch:none -->'), '')
  assert.equal(hold([run({ status: 'queued', app: { slug: 'some-app' } })]), '')
})

test('status: the first thing that stops a merge wins', () => {
  const at = (over) => statusOf({ draft: false, conflicts: [], current: true, checks: { failed: [], pending: [] }, ...over })
  assert.equal(at({}), 'ready')
  assert.equal(at({ draft: true, conflicts: ['a'] }), 'draft')
  assert.equal(at({ conflicts: ['a'], current: false }), 'conflict')
  assert.equal(at({ skipsChecks: true }), 'skips-checks')
  assert.equal(at({ hold: 'the bug review is still running' }), 'pending')
  assert.equal(at({ checks: { failed: ['Checks'], pending: [] }, current: false }), 'failed')
  assert.equal(at({ checks: { failed: ['Harness files', 'Checks'], pending: [] } }), 'failed')
  assert.equal(at({ checks: { failed: [], pending: ['Checks'] } }), 'pending')
  assert.equal(at({ checks: { failed: ['Harness files'], pending: [] } }), 'needs-label')
  // A label given now would be cancelled by the update, so the update comes first.
  assert.equal(at({ checks: { failed: ['Harness files'], pending: [] }, current: false }), 'behind')
})

test('order: no clashes, then what unblocks more, then the oldest', () => {
  const list = [pr(1, { clashes: [2], unblocks: 9 }), pr(2, { clashes: [1], unblocks: 3 }), pr(3), pr(4, { unblocks: 1 }), pr(5)]
  assert.deepEqual(inOrder(list).map((p) => p.number), [4, 3, 5, 1, 2])
})

test('next: one step at a time', () => {
  const step = (prs, red = []) => { const { do: what, number, numbers } = nextStep(red, prs); return [what, number ?? numbers].filter((x) => x !== undefined) }
  assert.deepEqual(step([]), ['idle'])
  assert.deepEqual(step([pr(1)], ['Checks']), ['stop'])
  assert.deepEqual(step([pr(1, { status: 'behind' }), pr(2)]), ['merge', 2])
  assert.deepEqual(step([pr(1, { status: 'behind' }), pr(2, { status: 'behind' })]), ['update', 1])
  assert.deepEqual(step([pr(1, { status: 'behind' }), pr(2, { status: 'pending' })]), ['wait', 2])
  // #1 is ahead and they clash, so #2 waits even though it is ready: #2 does the rework.
  const clash = [pr(1, { status: 'pending', clashes: [2], unblocks: 5 }), pr(2, { clashes: [1] })]
  assert.deepEqual(step(clash), ['wait', 1])
  assert.deepEqual(step([{ ...clash[0], status: 'behind' }, clash[1]]), ['update', 1])
  assert.deepEqual(step([{ ...clash[0], status: 'failed' }, clash[1]]), ['merge', 2])
  assert.deepEqual(step([{ ...clash[0], merge: 'human' }, clash[1]]), ['merge', 2])
})

test('next: the human is asked once nothing else can move', () => {
  const human = (n, over) => pr(n, { merge: 'human', ...over })
  const step = (prs) => nextStep([], prs)
  assert.deepEqual(step([human(1), pr(2, { status: 'behind' })]), { do: 'update', number: 2 })
  assert.deepEqual(step([human(1), human(2, { status: 'behind' })]), { do: 'human', numbers: [1] })
  assert.deepEqual(step([human(1, { status: 'behind' }), human(2, { status: 'behind' })]), { do: 'update', number: 1 })
  assert.deepEqual(step([pr(1, { status: 'needs-label' })]), { do: 'human', numbers: [1] })
  assert.equal(step([pr(1, { status: 'conflict' })]).do, 'wait')
  assert.equal(step([pr(1, { status: 'draft' })]).do, 'idle')
})

test('merge: refused unless the ticket, the checks and the order all allow it', () => {
  const next = { do: 'merge', number: 1 }
  assert.equal(refuseMerge(pr(1), next, false), '')
  assert.match(refuseMerge(undefined, next, true), /no open pull request/)
  assert.match(refuseMerge(pr(2), next, false), /not next/)
  assert.match(refuseMerge(pr(1, { merge: 'human', why: 'x' }), { do: 'human', numbers: [1] }, false), /says human/)
  assert.equal(refuseMerge(pr(1, { merge: 'human' }), { do: 'human', numbers: [1] }, true), '')
  // The human's yes covers the tag and the order, never the checks or a red main.
  for (const status of ['behind', 'pending', 'failed', 'conflict', 'needs-label', 'draft']) {
    assert.match(refuseMerge(pr(1, { status }), next, true), /not "ready"/, status)
  }
  assert.match(refuseMerge(pr(1), { do: 'stop', why: 'main is red: Checks' }, true), /main is red/)
})
