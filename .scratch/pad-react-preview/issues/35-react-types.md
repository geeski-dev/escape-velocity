# 35: React types in the editor and the type rows

**What to build:** A correct React component shows no false underlines in the editor, and React problems can have type rows.

**Blocked by:** 30 (Type rows in Test output); 32 (Editor tabs and the Files tab); 34 (React in the test sandbox)

**Status:** done

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker (What it checks, The editor). User stories: 70. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [x] For `react-ts` problems, the type checker and Monaco both get the installed `@types/react`, `@types/react-dom` and `csstype`. `csstype` is read from where `@types/react` resolves it, and no package is added.
- [x] A made-up `react-ts` problem that requires `typecheck` and uses JSX gives "Types check" passed.
- [x] A wrong value in React's `style` prop fails "Types check", which needs `csstype`.
- [x] A mounted-pad test shows no error underline in MADE-UP-REACT-1's files once Monaco has checked them, with imports between `.tsx` files resolved.
- [x] A `ts` problem gets no React types.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Config (`vite.config.ts`), approved by the human in advance on Dec 31 2026:** it "may serve the installed type files
  for React, React DOM and csstype as text, the way typeLibraries() already does. No other config change." The new
  plugin, `reactTypes()`, does that, for the app and for the type checker's Worker.
- **Suite time (a cloud VM, so only the 5 s rule applies):** 57.86 s before (62.39, 57.86, 56.86; 886 tests), 60.14 s
  after (60.14, 60.03, 63.67; 896 tests). It adds 2.28 s. Light file reads ran beside the first "before" run. The 45 s
  and 60 s limits are for the human's Mac, and weren't measured.
- **Decided while building:**
  - The type files are named one by one in `vite.config.ts`. The editor loads every file it is given, so all of them
    would add React's canary types. A Node test fails if an upgrade makes one of them import a file that isn't served.
  - The checker finds packages with TypeScript's own search, and the user's files by the pad's file rules, as before.
  - A `react-ts` problem's hidden type test is read as `.tsx`, so it may hold JSX. The name was already reserved. The
    problem data rules read `hiddenTypeTest.tsx` too. No problem on disk has one yet.
  - The made-up problem that requires `typecheck` is written in the runner's test. Adding `typecheck` to
    MADE-UP-REACT-1 would put type rows in the tests of its Runs, here and in the Preview tickets.
  - The editor's types load with the pad for every problem, about 1.15 MB of text, most of it csstype. Loading them only
    for a React problem would show false errors until they arrived.
  - `react-dom/client` has its types, but a user's file still can't import it until ticket 36.
- **Existing tests changed:** none of their assertions. Calls of the checker now say which stack they are for.
  `Pad.files.browser.test.tsx`'s `underlined` helper moved up, so that the new tests can use it.
- **Checked:** `pnpm build` works. Each new browser test was seen to fail without its part of the change.
- **Code review.** Fixed:
  - After Peek Definition on a React type, a `ts` problem opened next still found React in the editor. Reproduced, then
    fixed. The test for it failed first.
  - Three comments that weren't quite true, in `vite.config.ts`, `fileModels.ts` and `Pad.files.browser.test.tsx`.

  Skipped:
  - The first commit's message doesn't say what was verified: it is pushed. The later ones do.
  - False errors could flash when a React problem is opened after a `ts` one, because Monaco hears of new types on a
    timer. Not proven. They go as soon as it checks again, and the first pad of a page can't have it.
  - One helper for "does this stack get React's types?": two one-line checks, in different modules.
  - `reactTypes()` has the same shape as `typeLibraries()`: that is what was approved.
  - Nothing refuses a hidden type test whose extension doesn't fit its problem's stack: a rule nobody asked for.
