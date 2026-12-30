# 31: Type checks that can't finish or load

**What to build:** When types can't be checked, the user is told why: the check took too long, the checker broke, or their file is missing a type the tests import.

**Blocked by:** 30 (Type rows in Test output)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker (Limit, Rows, Missing type exports). User stories: 69, 88. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The type check limit is one named constant, 10 s, and can be passed in. When it is reached, the page ends the Worker, starts a new one and emits "types not checked". The row reads "Types not checked: took longer than 10 s". A Debug Run keeps the limit.
- [ ] With a short limit passed in, a slow check gives "types not checked", and the next Run checks again.
- [ ] A checker that fails also emits "types not checked", with that reason, and never leaves the rows on "checking…". The row reads "Types not checked: the type checker crashed" (wording approved by the human on 2026-12-30).
- [ ] A type error in the hidden type test outside every block gives a failed "Type tests did not load" row, with the block rows shown as not run. It never quotes the file.
- [ ] That row says "No export named X.", or "No default export.", against the user's file for each name the hidden type test imports that the file doesn't export. It compares names with the file's real exports, re-exports included, and never reads the wording of TypeScript's messages (D10).
- [ ] Node tests cover a type not exported, one misnamed, a missing default, an empty user file and a re-exported type. A runner test covers MADE-UP-TYPES-1 with one `export` removed and with one type renamed.
- [ ] "Types not checked" and "Type tests did not load" each count as one row not passed. Block rows shown as not run count in the total.
- [ ] `docs/question-bank.md` §0.1 no longer says data-model blocks wait for `typecheck`.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
