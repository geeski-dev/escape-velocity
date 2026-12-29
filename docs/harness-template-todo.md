# Harness template: changes queued from Escape Velocity

Started Dec 22 2026 as a private note; moved into the repo on Dec 29 2026. These belong in the `ai-harness-template` repo, each with a decision entry there. Nothing here is done yet.

| # | Change | Where it came from |
|---|---|---|
| 1 | Let the agent run installs with approval. Today the human runs every install. | Feature 1 setup |
| 2 | Add a branch-and-PR-per-ticket flow. The template commits straight to main. | Ticket 01 |
| 3 | Close the guard gap: wrapping `pnpm exec` inside another command skipped the approval prompt. | Ticket 03, reported by the agent |
| 4 | Give reviewers one safe, standard way to run a "without the change" check and clean up after it. A reviewer left a copy of the repo in scratch and the guard blocked its removal; a `git stash` attempt failed on an intent-to-add file. | Ticket 04 |
| 5 | `/implement` leaves the ticket file at `ready-for-agent` with no boxes ticked once the ticket is done. | PR #4 review |
| 6 | No CI. A PR's "tests pass" is claimed, not shown. Add a GitHub Actions workflow for lint, typecheck and test. | PR #4 review |
| 7 | `DECISIONS.md` says accepted entries are never edited, but gives no place for the result of trying a decision. Define the pattern: a dated Result line, or a new entry. | Ticket 04, D9 |
| 8 | Put the `pr` skill into the end-of-ticket flow, so the PR body isn't just `gh pr create --fill`. | PR #4 review |
| 9 | A fresh, read-only session reviewing the PR from GitHub found a false claim the in-ticket reviewers missed. Consider making it a step, with a brief that differs from `code-review`. | PR #4 review |
| 10 | Say it in the rules: never rewrite pushed history (no reword, no force-push) for a cosmetic fix. A fixing session offered to force-push a PR branch to shorten one commit message. | PR for ticket 05 |
| 11 | PR-review findings need the same stop-and-triage step as `code-review`: the human picks which to fix. Otherwise one review can pull later tickets' work forward (ticket 09's Run view landed in ticket 05's PR). | PR for ticket 05 |
| 12 | Add to the rules: when the test run fails, save its whole output before running it again. Already in this repo's `CLAUDE.md` (`ca9e049`). One failure was lost on Dec 23 because it wasn't saved. | Tickets 14 and 21 |
| 13 | Proof runs recorded in a ticket or PR name the commit they ran on, and are run again on the final code when review fixes change what was proven. | PR #20 review |
| 14 | A statement about the machine (load, memory, another process) is recorded only with a reading taken at the time. Otherwise the record says "not measured". | Ticket 21 |
| 15 | For a guard or a timer, the code review asks whether some test fails with it removed. A `clearTimeout` that prevented a false message had no such test. | PR #20 review |
