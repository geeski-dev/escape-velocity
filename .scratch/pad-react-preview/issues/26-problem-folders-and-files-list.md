# 26: Problem folders and the files list

**What to build:** A problem is a folder of real files under their real names, listed in its manifest, and a test checks every problem against the same rules. JSU-1 moves to the new format and works exactly as before. After this ticket the content skill can rely on the file format.

**Blocked by:** 23 (A main menu, a list per pool, and a route per problem (`.scratch/pad-run-ts/issues/`))

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Problem data; D16; Config changes. User stories: 76, 79 to 81. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A problem folder holds a starter folder and a reference folder with the same real file names, and one folder per wrong solution holding only the files it changes. Every other file of a wrong solution comes from the reference solution.
- [ ] The manifest gains **files** (the names, in tab order), **entry file** (or none) and **tailwind**. The last two are for `react-ts` only. Nothing reads them yet.
- [ ] The pure **file rules** module says which names a file may have: flat, `.ts`, `.tsx` or `.css`, never `.d.ts`, not reserved, and not clashing with another name on the list. The spec's "Adding files" gives the clash rules. Node tests cover the accepted and refused names in the spec's "File rules" list.
- [ ] JSU-1's starter, reference solution and wrong solutions move to the new folders. Its files list is `solution.ts`. Its hidden test is unchanged.
- [ ] JSU-1's reference solution passes all eight tests, each wrong solution fails exactly its set, and the starter fails all eight, as before.
- [ ] A Node test runs every rule under the spec's "Problem data" over every problem, except the rules about hidden type tests, which are ticket 30's. Each rule is shown to fail on a clearly marked made-up manifest that breaks it.
- [ ] **Ask first (config):** the ESLint and TypeScript patterns that keep starters out of lint and type-checking (D3) move to the starter folders. Reference and wrong-solution folders are checked as today's files are.
- [ ] `docs/question-bank.md` §0.1 lists the new manifest fields, and its "Reserved fields" line about starter files changes to match.
- [ ] D16 is committed once the human approves it.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- The pad still shows one editor, and a Run still takes one file. Ticket 27 changes the Run, ticket 29 the drafts and ticket 32 the editor.
- The one part of the format still to come is the hidden type test, in ticket 30.
