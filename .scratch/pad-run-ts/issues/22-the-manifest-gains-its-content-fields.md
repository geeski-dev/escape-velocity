# 22: The manifest gains its content fields

**What to build:** A problem's manifest says which pool it belongs to, what kind of building block it is, where it sits among other problems, and what hints it offers. An Ascension problem also carries a codename, taken in order from a fixed list. JSU-1 gets values for the new fields. Nothing in the pad shows them yet.

**Blocked by:** none

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`. The fields come from `docs/product.md` ("Two pools" and "Question bank").

This ticket is not in the spec. `docs/product.md` says the pool and building-block fields join the manifest once it has been proven on JSU-1, which happened in ticket 08. The content skill needs these fields before its first pilot, and ticket 23 needs the pool and the codename to list problems. Its open questions were settled by Grant on Dec 25 2026; the answers are under "Decided" and folded into the criteria.

**Acceptance criteria:**

- [ ] `Manifest` in `src/problems/problem.ts` gains these fields, each with a doc comment:
  - **pool:** `'orbit' | 'ascension'`.
  - **block kind:** `'dsa' | 'data-model' | 'practical'`.
  - **family:** the family the problem belongs to, so the same family can appear in both pools as different problems.
  - **shape:** the bank's Shape for the problem (for example `F7` on JSU-1).
  - **time box:** the fixed time slot the problem is cut to fit, in minutes.
  - **chains from:** the ID of the block it starts by rebuilding, or none.
  - **hints:** a list of prewritten strings, in the order they open. Never code.
- [ ] `format` gains `'dsa'`. `type` is unchanged.
- [ ] An Ascension problem also carries a **codename**. The type makes it required for Ascension and absent for Orbit, so a missing or stray codename fails `pnpm typecheck`.
- [ ] `src/problems/codenames.ts` exports one read-only list of 50 codenames, themed on the cosmic setting (stars, moons, ships). No name hints at any kind of problem.
- [ ] **Stop before the list is committed:** show the human the 50 names and wait for their approval. Change the list as they ask, then commit it.
- [ ] A test checks every Ascension problem's codename: it is on the list, no two problems share one, and they were taken in list order with none skipped. The Ascension pool is empty today, so the test also runs on a clearly marked made-up fixture, never a real problem.
- [ ] JSU-1's manifest has these values: pool `orbit`; block kind `practical`; family "JS utility"; shape `F7`; time box 20; chains from none; hints an empty list. No codename.
- [ ] The doc comments on `blockKind`, `type` and `format` say what each kind of block carries (the table under "Decided"), so the content skill never has to guess.
- [ ] Every existing test still passes unchanged. The pad looks and behaves as before.
- [ ] `docs/question-bank.md`'s field table (§0.1) lists the new fields and the new `format` value, including the table under "Decided". Its JSU-1 entry is unchanged.
- [ ] `GLOSSARY.md` is updated for O16: "Building block" no longer calls it open and says warmups are building blocks; "Warmup" says it is the bank's older word for an Orbit building block. It gains "Codename" if ticket 23 has not added it yet (wording in ticket 23).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass.

**Decided:**

- **The fields,** from `docs/product.md`: pool, block kind (DSA, data model or practical), family, shape, time box, and the block it chains from.
- **Hints,** as a list of prewritten strings (build notes, "Hints, nudges and help used"). Hints are written from the first pilot on, so problems don't need a second pass. The hint accordion that shows them is a later ticket.
- **An Ascension problem carries a codename:** a themed name that says nothing about the problem.
- **O16 (Grant, Dec 25): warmups and building blocks are one unit.** A warmup becomes an Orbit building block with a block kind. This ticket adds no warmup-only field. Moving the bank's 67 warmups across is content work, done later by the content skill. O16 is now on the confirmed list in `docs/product.md`.
- **`type` and `format` (Grant, Dec 25):** both stay. `format` gains `dsa`. Block kind is the field the pools and the content skill use; `type` and `format` stay for the bank's filters. Revisit when the v2 bank browser is grilled. What each kind carries:

  | Block kind | `type` | `format` | `stack` | Its contract and hidden tests |
  |---|---|---|---|---|
  | `dsa` | `practical` | `dsa` | `ts` | One exported function; runtime tests, as JSU-1's. |
  | `data-model` | `practical` | `modeling` | `ts` | The exported types the solver writes; hidden type tests, so `requires` holds `typecheck`. |
  | `practical` | as the bank gives it | as the bank gives it | as the bank gives it | As the bank's entry for that problem. |

  - A data-model block's types are checked by hidden type tests (build notes, "Data-model blocks"). `typecheck` arrives with feature 2, so the content skill builds no data-model block before then (build notes C3: a batch holds only what the pad can run).
  - A data model's shape, state and invariant are not manifest fields. They are answered as shape items, checked against an answer key, and belong to feature 8 (`shape-items`).
- **Codenames (Grant, Dec 25):** a fixed list of 50 in `src/problems/codenames.ts`, handed out in order and never written per problem. The content skill takes the next unused name and copies it into the new problem's manifest; the test keeps that honest. The list is fixed before any Ascension problem exists, so a name says nothing about the problem it goes to. It is code holding no problem content, so it can go in an app PR. Grant sees the 50 names before the list is committed.
- **A codename per problem (Grant, Dec 25).** Whether a set shares one name, with its parts labelled A to E, waits for the `modes-timer` grill (feature 5), where sets are modelled. A codename per problem works with either answer.
- **JSU-1's values (Grant, Dec 25):** as in the criteria. Family "JS utility" is the bank's round family in its coverage check; shape `F7` is from its bank entry; the time box is its Target. JSU-1 was built before the pools existed, so these describe it rather than place it in a session.

- **JSU-1's bank entry (Grant, Dec 26), after code review.** D2 applies to the shape: the manifest now carries JSU-1's Shape, so "Shape F7" is cut from its entry in `docs/question-bank.md`, and the field table's `shape` row says where a Shape lives for built and unbuilt problems. This overrides the criterion that the JSU-1 entry is unchanged.
- **Codename swaps (Grant, Dec 26), after code review,** before any problem holds a name, keeping their positions: "Io" becomes "Vesta" (it reads as I/O), "Miranda" becomes "Lyra" and "Triton" becomes "Ceres" (easy to mix up with Mira and Titan).
- **Families and Shapes are lists (Dec 26), after a second code review; Grant asked for the fix.** The bank gives many problems two Shapes (APP-1 is `F2, F7`) and some none (`—`), and its coverage check puts some problems in two round families. So `family` and `shape` become `families` and `shapes`, each a list of strings; `shapes` may be empty. JSU-1 holds `['JS utility']` and `['F7']`. This overrides the field names in the criteria.
- **Retired codenames (Dec 26), after a second code review; Grant asked for the fix.** `src/problems/codenames.ts` gains `RETIRED_CODENAMES`, empty today. Removing an Ascension problem moves its codename there. A retired name stays taken: the check refuses a problem that holds it and does not count it as skipped. Whether 50 names is a cap or a starting size is still open.

**Open questions:** none.

**Notes:**

- This ticket adds no Ascension problem. Never show, quote or summarise one to the human.
- Drafts stay keyed by problem ID (`src/pad/draftStore.ts`). An Ascension problem's ID must not hint at the problem (build notes, "Opening a problem"); that is a content rule for the skill, not code here.
- The content skill's own checks (time box against real pilot times, hint wording, no code in hints) belong to the skill, not this ticket.
- Changes to `src/problems/JSU-1/manifest.ts` count as content, but JSU-1 is the exception in `CLAUDE.md`, so they can go in this ticket's PR. Put them in their own commit.
