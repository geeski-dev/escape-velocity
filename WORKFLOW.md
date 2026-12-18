# Workflow

How to build software with this template. The pipeline is **grill → spec → red-team → tickets → implement**,
with one ticket per session.

The planning and build skills are vendored from [mattpocock/skills](https://github.com/mattpocock/skills)
(see `.claude/skills/VENDORED.md`), except `/red-team`, which is this repo's own. The enforcement layer is this repo's own: `CLAUDE.md` rules, a Bash guard
hook, a git pre-commit hook and permission rules. The reasoning behind each rule is in the template repo's
`DECISIONS.md`.

---

## 0. Start a project

**Install once per machine:** pnpm (via Corepack), `jq` and `gitleaks` (`brew install jq gitleaks`), and a
current Claude Code. The guard refuses every command without `jq`, and the pre-commit hook refuses every
commit without `gitleaks`.

Scaffold first, then add the harness. Scaffolders refuse to run in a non-empty folder, or offer to wipe it.

```sh
cd ~/Code
pnpm create vite <project> --template react-ts     # linter: ESLint; "install and start now?": No
cd <project>
git init -b main
corepack use pnpm@12
rsync -a --ignore-existing --exclude .git --exclude DECISIONS.md --exclude starter <path-to>/ai-harness-template/ .
cp <path-to>/ai-harness-template/starter/DECISIONS.md .
cat <path-to>/ai-harness-template/.gitignore >> .gitignore   # then remove duplicate lines
npm pkg set scripts.test="vitest run --passWithNoTests" scripts.typecheck="tsc -b" scripts.install-hooks="sh scripts/install-hooks.sh"
pnpm add -D vitest
pnpm run install-hooks
pnpm test && pnpm lint && pnpm typecheck
git add -A && git commit -m "chore: start from ai-harness-template"
```

What each step does:

- **`corepack use pnpm@12`** pins the pnpm version in `package.json`, so every machine and every agent
  session uses the same one.
- **`rsync … --exclude DECISIONS.md --exclude starter`** copies the harness without its git history, without
  overwriting the scaffold's files, and without the template's own decision log. The `cp` line gives the
  project a blank `DECISIONS.md` whose first entry is D1.
- **The scripts.** The harness only calls `test`, `lint`, `typecheck`, `dev` and `install-hooks`. Which
  tools sit behind those names is up to the project. `--passWithNoTests` stops the empty first commit being
  blocked.
- **`install-hooks`** installs the pre-commit hook. Run it once per clone.

Then:

1. Fill in the top of `CLAUDE.md`: the project name, one or two sentences on what it is, and the stack.
2. **Secrets:** put them in `.env`, which is git-ignored and which the agent is denied from reading. Commit a
   `.env.example` with the variable names and empty values, so the agent knows what exists.
3. **Check the settings loaded:** start `claude` in the project and run `/status` and `/hooks`. A
   "Settings Error" means Claude Code skipped the whole settings file, so none of the protections are on.

---

## 1. Shape the idea: `/grill-me`

Start a fresh session with plan mode off.

```
/grill-me <one-line idea>
Already decided: <firm choices>
Constraint: <time budget, e.g. "~2 hours, 2–3 demoable slices">
Out of scope: <what to ignore>
```

It asks questions in rounds, each with a recommended answer. "Yes" accepts the recommendation.

- **Steer, don't nod.** Push back, say when the scope drifts, and say "I don't know" when you don't.
- **Leave open questions out of the seed.** Those are what grilling is for.
- **It ends** when it has nothing left to ask and you confirm you share the same understanding.

## 2. Write it down: `/to-spec` (same session)

1. It proposes the **test seams**, the public boundaries the tests will hit. Fewer, higher seams are better.
2. It writes `.scratch/<feature>/spec.md`. **Read it and edit it by hand.**
3. If a decision could reasonably be overturned later, it goes in `DECISIONS.md`. The agent drafts the entry
   and you approve it.
4. Commit: `docs(spec): <feature>`.

## 3. Attack the spec: `/red-team` (same session)

1. Run `/red-team .scratch/<feature>/spec.md`. A fresh sub-agent with no Edit or Write tool reads the spec
   cold, checks its claims against the files it cites, and looks for contradictions, gaps and drift. It never
   sees this conversation.
2. The findings go in `.scratch/<feature>/red-team.md`, most severe first (S1 blocks the goal, S2 blocks a
   ticket, S3 costs a session), at most 8. The agent **stops and waits**.
3. **Mark each verdict** in `red-team.md`: accepted or rejected, and why. Then edit the spec for the accepted
   ones. Findings stay out of the spec, so rejected ones never read as requirements later.
4. Commit: `docs(spec): apply red-team findings`, with `red-team.md`.

## 4. Cut it into slices: `/to-tickets` (same session)

1. It proposes a list of tickets.
2. Check that each one is a **thin vertical slice**: it goes through every layer, can be demoed on its own,
   and fits in one session.
3. Approve it. The tickets go in `.scratch/<feature>/issues/NN-<slug>.md`.
4. Commit: `docs(tickets): <feature>`.

## 5. Build one slice: `/implement` (fresh session per ticket)

1. Run `/clear`, then `/implement .scratch/<feature>/issues/NN-<slug>.md`.
2. Confirm the seams for this ticket.
3. **Red → green.** It writes a failing test first. Watch that it fails on an assertion, not on an import
   error. Then it writes the minimum code to make it pass.
4. **`code-review`.** Two fresh sub-agents report Standards findings and Spec findings. The agent **stops and
   waits**.
5. **You decide which findings are real.** A reviewer will always find something, and fixing everything adds
   needless abstraction.
6. It fixes the findings you chose and commits. The pre-commit hook scans for secrets, then refuses the commit
   if lint, typecheck or tests fail.

Then tick the ticket, run `/clear`, and start the next one.

**You run the dev server (`pnpm dev`) in your own terminal;** the guard blocks the agent from starting it.
Manual acceptance checks, such as `curl` against a local API, are also yours to run: `curl` is denied to the
agent.

---

## Rules that don't bend

- One ticket per session, with `/clear` between tickets.
- Write a failing test first, see it fail on an assertion, then write the code.
- Never weaken, skip or delete a test to get to green. Never use `--no-verify`; the guard blocks it anyway.
- The human runs installs, pushes and the dev server. The agent proposes dependencies with name, version,
  reason and the alternative it considered.
- The agent drafts; the human decides. That covers specs, ticket breakdowns, review findings and decision
  entries.
- Before every commit, run `git diff --cached --name-only` and check the list is what you meant to commit.
- Fixture data comes from a real source or is checked by tests. Never take it from a model's memory.
- Change the harness itself (rules, hooks, settings, skills) in the template repo, with an entry in its
  `DECISIONS.md`. A project may add its own permission rules and checks; it never loosens one from the
  template.

## Permission prompts and modes

- **Auto mode is fine for ticket work.** The ask rules, deny rules and the guard all still apply in it; the
  classifier only handles ordinary actions.
- **Use manual mode** (Shift+Tab) for the first session in a new repo, when testing a guardrail, and for
  anything near real personal data.
- **Edits to check configs and harness files ask you** (lint, TypeScript and test configs, `package.json`,
  `CLAUDE.md`, `DECISIONS.md`, `.claude/`, git hooks, gitleaks ignore files). Read the file name before
  approving, and answer Yes or No only, never "Yes, and switch to accept edits".

---

## When things go wrong

| Situation | Do |
|---|---|
| A test won't pass after two honest attempts | Stop and read the failing assertion. The plan may be wrong; fix the ticket or spec, not the test. |
| The agent weakens, skips or deletes a test, or widens a type to `any` | Reject the change. |
| A hook blocks a command | Read the reason and fix the cause. |
| The guard blocks `pnpm dev` | Expected. Run it yourself in another terminal. |
| A commit is refused for a possible secret | Remove it from the staged file. If it was a real credential, rotate it. |
| Claude Code shows "Settings Error" at start | Choose "Exit and fix manually". Continuing runs the session with no harness protections. |
| Pasted text in a zsh terminal gains a `\` before `]` or similar | zsh escapes URL-like pastes. Check the file (`grep -n '\\' <file>`) and remove the backslash. |
| `pnpm install` stops on ignored build scripts | Run `pnpm approve-builds` and approve only packages you recognise. |
| `pnpm lint` fails with "typescript-eslint does not support TS 7.0" | Install TS 7 and TS 6 side by side: `pnpm add -D "@typescript/native@npm:typescript@^7" "typescript@npm:@typescript/typescript6@^6"`. Or drop to TS 6. |
| A commit is refused with "pnpm not found on PATH" | Commit from a terminal where `pnpm --version` works. |
| A ticket turns out too big | Stop, split it, and start the first half fresh. |
| A decision is reversed | Add a new `DECISIONS.md` entry. Never edit an accepted one. |
| Testing a guardrail | Test it without the agent, e.g. `bash .claude/hooks/guard-bash.test.sh`. An agent run can't tell enforcement apart from obedience. |

---

## Quick reference

| Step | Command | Session | Output |
|---|---|---|---|
| Shape | `/grill-me <idea>` | fresh | shared understanding |
| Spec | `/to-spec` | same | `.scratch/<f>/spec.md` |
| Attack | `/red-team <spec>` | same | `.scratch/<f>/red-team.md` |
| Slice | `/to-tickets <spec>` | same | `.scratch/<f>/issues/NN-*.md` |
| Build | `/implement <ticket>` | fresh per ticket | tests, code and a commit |

Rough timing: 30–60 minutes for shape, spec and slice together, then 30–60 minutes per ticket.
