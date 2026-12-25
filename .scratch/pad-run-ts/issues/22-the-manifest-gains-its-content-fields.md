# 22: The manifest gains its content fields

**What to build:** A problem's manifest says which pool it belongs to, what kind of building block it is, where it sits among other problems, and what hints it offers. An Ascension problem also carries a codename. JSU-1 gets values for the new fields. Nothing in the pad shows them yet.

**Blocked by:** none

**Status:** needs-triage

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`. The fields come from `docs/product.md` ("Two pools" and "Question bank").

This ticket is not in the spec. `docs/product.md` says the pool and building-block fields join the manifest once it has been proven on JSU-1, which happened in ticket 08. The content skill needs these fields before its first pilot, and ticket 23 needs the pool and the codename to list problems.

**Acceptance criteria:**

- [ ] `Manifest` in `src/problems/problem.ts` gains these fields, each with a doc comment:
  - **pool:** Orbit or Ascension.
  - **block kind:** DSA, data model or practical.
  - **family:** the family the problem belongs to, so the same family can appear in both pools as different problems.
  - **shape:** the bank's Shape for the problem (for example `F7` on JSU-1).
  - **time box:** the fixed time slot the problem is cut to fit, in minutes.
  - **chains from:** the ID of the block it starts by rebuilding, or none.
  - **hints:** a list of prewritten strings, in the order they open. Never code.
- [ ] An Ascension problem also carries a **codename**: a themed name that says nothing about the problem. The type makes it required for Ascension and absent for Orbit, so a missing or stray codename fails `pnpm typecheck`.
- [ ] Codenames are assigned as open question 3 settles. With the proposed answer: they come from one fixed list in the repo, and a test checks that every Ascension problem's codename is on the list, that no two share one, and that they were taken in list order with none skipped.
- [ ] JSU-1's manifest has values for every new field. Its pool is Orbit, so it has no codename.
- [ ] Where a field is a closed set (pool, block kind), it is a union type, as `type` and `format` are today. Field and value names follow `GLOSSARY.md`.
- [ ] Every existing test still passes unchanged. The pad looks and behaves as before.
- [ ] `docs/question-bank.md`'s field table (§0.1) lists the new fields, and its JSU-1 entry is unchanged apart from any pointer the table needs. `GLOSSARY.md` gains "Codename" if ticket 23 has not added it yet.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass.

**Decided:**

- **The fields,** from `docs/product.md`: pool, block kind (DSA, data model or practical), family, shape, time box, and the block it chains from.
- **Hints,** as a list of prewritten strings (build notes, "Hints, nudges and help used"). Hints are written from the first pilot on, so problems don't need a second pass. The hint accordion that shows them is a later ticket.
- **An Ascension problem carries a codename:** a themed name that says nothing about the problem.
- **JSU-1 gets values for the new fields.**

**Open questions** (each with a proposed answer for the human to confirm or change):

1. **O16: do warmups become building blocks?**
   Proposed: yes, one unit. A warmup becomes an Orbit building block with a block kind, and "Warmup" stays in `GLOSSARY.md` only as the bank's older word for it. This ticket adds no warmup-only field. Moving the bank's 67 warmups across is content work, done later by the content skill. On confirming, O16 moves to the confirmed list in `docs/product.md`.

2. **How do the existing `type` and `format` fields fit a DSA block?**
   `type` is `practical | api | debugging` and `format` is `ui | js | modeling | dom | extend | tests | backend | perf`. None fits a DSA block well, and `type: 'practical'` overlaps the new block kind "practical".
   Proposed: keep both fields as they are for full problems, and add `dsa` to `format` so a DSA block reads `type: 'practical', format: 'dsa'`. Block kind is the field the pools and the content skill use; `type` and `format` stay for the bank's filters. Revisit when the v2 bank browser is grilled. Alternative: make `type` and `format` optional on building blocks.

3. **How are codenames assigned, and where does the list live?**
   Proposed: codenames come from one fixed list in the repo and are handed out in order, never written per problem. The content skill takes the next unused name and copies it into the new problem's manifest; the test in the criteria keeps that honest.
   The list lives in `src/problems/codenames.ts`: one exported read-only array, next to `problem.ts`. It is code, not a doc, so the test can read it, and it holds no problem content, so it can go in an app PR. The list is fixed before any Ascension problem exists, so a name says nothing about the problem it goes to. Theme: the cosmic setting (stars, moons, ships). Proposed length: 50, enough for sprints 1 and 2.

4. **Added: is a codename per problem or per Ascension set?** The build notes propose one codename per set, with its parts labelled A to E (proposed by Claude, not decided).
   Proposed: this ticket stores a codename per problem, and the content skill writes a set's parts as one name plus a letter (for example "Name A", "Name B"). That works with either answer, so the set question can wait for the `modes-timer` grill (feature 5), where sets are modelled.

**Notes:**

- **Proposed values for JSU-1, to confirm at triage:** pool Orbit; block kind practical; family "JS utility" (the bank's round family in its coverage check); shape `F7` (its bank entry); time box 20 minutes (its Target); chains from none; hints an empty list until some are written. JSU-1 was built before the pools existed, so these describe it rather than place it in a session.
- The Ascension pool is empty today, so the codename rules are checked with a test fixture only. Per `CLAUDE.md`, the fixture is made up and clearly marked, never a real problem.
- This ticket adds no Ascension problem. Never show, quote or summarise one to the human.
- Drafts stay keyed by problem ID (`src/pad/draftStore.ts`). An Ascension problem's ID must not hint at the problem (build notes, "Opening a problem"); that is a content rule for the skill, not code here.
- The content skill's own checks (time box against real pilot times, hint wording, no code in hints) belong to the skill, not this ticket.
- Changes to `src/problems/JSU-1/manifest.ts` count as content, but JSU-1 is the exception in `CLAUDE.md`, so they can go in this ticket's PR. Put them in their own commit.
