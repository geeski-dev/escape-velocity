# Spec: `pad-react-preview` — React problems with a live preview, several files, types and styles

Status: ready-for-agent

Feature 2 of v0 in `docs/product.md`. Decided in the grill of Dec 26 2026, rounds 1 to 3 and a last
round on focus (questions Q1 to Q42, mapped to tests under "Traceability"). Terms follow `GLOSSARY.md`;
new terms are listed under "Glossary changes". Respects D1 to D13 in `DECISIONS.md`; where this spec
narrows one, it says so and proposes an entry.

## Problem Statement

The pad runs one TypeScript file against hidden tests, and nothing else. The user can't practise the
problems most front-end interviews are made of: React components with props, state, keyboard focus and
styling, written across a few files, with a preview to click around in. Type-level requirements pass
silently, because the compiler only strips types, so no data-model block can be built yet. The pad's
layout was made for one file and has no place for a preview. And the content skill is being built now:
until a problem's file format is final, any React problem it writes would have to be written twice.

## Solution

A React problem opens with several real files, for example `App.tsx`, `App.css` and `main.tsx`, each in
its own editor tab and listed in a Files tab. Pressing Run (or Cmd+Enter) compiles every file once and
starts two sandboxes from that compile: a hidden **test sandbox** that runs the hidden tests with React
Testing Library and user-event, and a visible **preview sandbox** that renders the app from the entry file
for the user to click around in, with no cutoff. CSS files and, on problems that switch it on, Tailwind
style both. Problems that require `typecheck` also get type rows: the user's type errors and the problem's
hidden type tests, checked by the repo's own TypeScript off the main thread.

The pad takes a CoderPad-like layout for every problem: a side panel with Problem and Files on the left,
the editor and the Preview filling most of the screen, and a full-width bottom panel with Console and Test
output. Panels collapse and, once the Preview exists, resize by dragging. The user can add files of their
own and delete them again. While the tests hold keyboard focus, nothing the user types or clicks can
change a result.

## User Stories

"The user" is the person practising. "The maintainer" is the same person reviewing and extending the app.
"The content skill" is the agent that writes problems.

**Layout**

1. As the user, I want the Problem and the Files list in one side panel on the left, as two tabs, so that the editor and the Preview get most of the screen.
2. As the user, I want the editor and the Preview side by side, taking most of the width and height, so that I can write and see the result at once.
3. As the user, I want Console and Test output as two tabs in one full-width bottom panel, so that output never squeezes the editor.
4. As the user, I want Run, Debug, Stop and the status to stay at the top left, so that they are where my hands already go.
5. As the user, I want the bottom panel to switch to Test output when results arrive, so that I see the verdict of each Run without clicking.
6. As the user, I want the bottom panel to stay on Console when my code did not compile or threw while loading, so that I see why there are no results.
7. As the user, I want each bottom tab's label to carry a live summary (errors for Console, passed count for Test output), so that I know what's in a tab without opening it.
8. As the user, I want the editor to take the Preview's space on a problem with no preview, so that a TypeScript problem isn't half empty.
9. As the user, I want the same layout at every width, including my 1,182 px split screen, so that nothing jumps when I resize the window.
10. As the user, I want to collapse the side panel and the bottom panel, so that I can give the editor and the Preview the whole screen.
11. As the user, I want to drag the dividers between panels to resize them, so that I can make room for whatever I'm working on.
12. As the user, I want panel sizes and collapsed panels remembered across reloads, so that the pad opens the way I left it.
13. As the user, I want to double-click a divider to reset its sizes, so that I can undo a bad drag at once.
14. As the user, I want no panel to be dragged shut by accident, so that I never lose a panel I can't find again.
15. As the user, I want the editor to re-measure itself when its box changes, so that text never hides behind a panel edge.

**Files and tabs**

16. As the user, I want a React problem to give me real files such as `App.tsx`, `App.css` and `main.tsx`, so that the pad works like the project I'd write in an interview.
17. As the user, I want every file open as an editor tab, so that switching files is one click.
18. As the user, I want the Files tab to list the same files and select a file's tab when I click it, so that I can find a file either way.
19. As the user, I want each file to keep its own undo history, so that Cmd+Z in one tab never changes another.
20. As the user, I want my files to import each other by `./Name`, with or without the extension, so that imports work as they do in a real project.
21. As the user, I want an import of a file that doesn't exist to fail with "There is no file named X.", so that a typo isn't a mystery.
22. As the user, I want `import './App.css'` to style my app, so that I can write CSS the normal way.
23. As the user, I want to add a file of my own, so that I can pull a hook or a component into its own file as I would in an interview.
24. As the user, I want to delete a file I added, after one confirmation, so that I can undo a split I don't want.
25. As the user, I want starter files to be impossible to rename or delete, so that I can't break the problem's contract by accident.
26. As the user, I want a new file's name refused when it clashes with another file (ignoring case), uses a reserved name, has a folder in it, or isn't `.ts`, `.tsx` or `.css`, so that every name the pad accepts works.
27. As the user, I want my files' drafts kept separately, so that a reload restores every file as I left it.
28. As the user, I want the JSU-1 draft I saved before this feature to still open, so that no work is lost to the new format.
29. As the user, I want Reset to put every starter file back and delete my added files, after one confirmation that names the files it will delete, so that I can start over cleanly.
30. As the user, I want Cmd+Z in a tab after a Reset to bring back that file's code, so that a Reset by mistake costs nothing for starter files.
31. As the user, I want the confirmation to say that deleted files can't be brought back, so that I'm never surprised.

**Errors that point at the right file**

32. As the user, I want compile errors, stack frames and type errors to name the file and line (`App.tsx:12:5`), so that I know where to look.
33. As the user, I want to click such a location and land in that file's tab at that line, so that fixing an error is one click away.

**Preview**

34. As the user, I want the Preview to render my app from the entry file, so that I see what I built.
35. As the user, I want the entry file to be a normal file I can see and edit, so that I can change the sample data my preview shows.
36. As the user, I want a problem with no entry file to render its default export, so that simple problems still have a preview.
37. As the user, I want the Preview to refresh only when I press Run or Cmd+Enter, so that one press refreshes tests and preview together and my code never runs half-typed.
38. As the user, I want "Press Run to see the preview." before the first Run, so that an empty pane isn't a mystery.
39. As the user, I want the Preview to stay alive while I click around, with no cutoff, so that I can try my app for as long as I like.
40. As the user, I want a Reload button that restarts my app from the last Run's code, so that I can reset its state without running the tests again.
41. As the user, I want a preview that stops responding to be removed with "The preview stopped responding." and a Reload button, so that a stuck app never hangs my pad.
42. As the user, I want a healthy preview never to be removed because my tab was in the background or my machine was asleep, so that coming back to the pad never costs me my app.
43. As the user, I want a Debug Run to keep the Preview alive at a breakpoint, so that I can debug my app in DevTools.
44. As the user, I want Stop to end both sandboxes and say "Stopped. Press Run to see the preview.", so that one button ends everything.
45. As the user, I want my preview's console output in Console as its own "Preview" group, live as I click, so that I can debug with `console.log`.
46. As the user, I want the preview's uncaught errors in Console with frames in my files, and counted in the Console tab's label, so that no error goes unseen.
47. As the user, I want the bottom panel not to switch tabs on a preview error, so that it never jumps while I'm clicking.
48. As the user, I want a render that throws to show an overlay with the message, the file and line, and Reload, so that a blank preview is never a mystery.
49. As the user, I want a file that doesn't compile, is stuck or throws while loading to leave the Preview unstarted with that reason, so that I fix the cause, not the symptom.
50. As the user, I want my preview unable to take focus until I click into it, so that pressing Run never pulls focus out of the editor.
51. As the user, I want Cmd+Enter to run from inside the Preview, so that I don't have to click back into the editor first.

**Tests in the sandbox**

52. As the user, I want hidden tests on React problems to drive my components like a person would (clicks, typing, Tab, arrow keys), so that a pass means the component really works.
53. As the user, I want React problems run in StrictMode, so that effects that break on a double mount fail in tests as they would in real React.
54. As the user, I want tests that need the clock to work with typing and clicking, so that debounced and timed UI can be tested without hanging.
55. As the user, I want random-move tests to use the same seed every Run, with the seed in the message when one fails, so that a failure repeats exactly.
56. As the user, I want focus, layout, scrolling and `IntersectionObserver` to be real in the test sandbox, so that keyboard and infinite-scroll problems are tested honestly.
57. As the user, I want the tests to give focus back to where it was before the Run, so that I can keep typing.
58. As the user, I want nothing I type or click during a Run to change a result, so that a result is never my keyboard's fault.
59. As the user, I want clicks on the editor and the Preview ignored during an ordinary Run, with a busy cursor, so that an ignored click is never a mystery.
60. As the user, I want buttons and tabs, Stop included, to keep working during a Run, so that I'm never locked out.
61. As the user, I want Cmd+Enter and Ctrl+Enter to start a new Run even while the tests hold focus, so that I can restart a Run from the keyboard.
62. As the user, I want a Run to tell me when focus left the tests, naming the test that was running, so that a failed focus test is never a mystery.
63. As the user, I want that notice to say, in a Debug Run, that focus tests aren't reliable there, so that DevTools doesn't send me chasing a false failure.
64. As the user, I want a Debug Run to block no clicks, so that a paused test never leaves the pad ignoring me.

**Types**

65. As the user, I want type errors in my files reported as a "Types check" row on problems that check types, so that a type-level requirement can fail.
66. As the user, I want each hidden type test as its own named row, so that I know which type requirement I missed.
67. As the user, I want type rows never to quote a hidden file, so that type tests stay hidden like runtime tests.
68. As the user, I want runtime rows never to wait for type rows, so that a slow check doesn't slow my feedback.
69. As the user, I want "checking…" on type rows until they arrive, and "Types not checked: took longer than 10 s" if they never do, so that I always know where the check stands.
70. As the user, I want JSX and React types understood by the editor, so that a correct component never shows red underlines.

**Styling**

71. As the user, I want my CSS files to style the Preview and the tests alike, so that a test about what's visible sees what I see.
72. As the user, I want Tailwind classes to work on problems that switch Tailwind on, so that I can practise with the tool many teams use.
73. As the user, I want Tailwind's CSS ready before my app renders, so that no test or screenshot sees the unstyled page.

**Opening made-up problems**

74. As the maintainer, I want the made-up problems at `/made-up` and `/made-up/<id>` under `pnpm dev`, so that I can check a React problem by hand before any real one exists.
75. As the maintainer, I want the made-up route absent from the production build and the main menu, so that it never reaches practice.

**Content**

76. As the content skill, I want the file format final before I write a React problem, so that no problem is written twice.
77. As the content skill, I want one fixed form for hidden type tests (`typeTest('name', () => { ... })` blocks), so that I can write data-model blocks without guessing.
78. As the content skill, I want hidden tests to import user files by `./Name` and helpers from `pad:test` only, so that there is one way to write a test.
79. As the content skill, I want a check that each manifest's file list matches its starter and reference folders, so that a missing file fails in CI, not in the pad.
80. As the content skill, I want wrong solutions to hold only the files they change, so that a wrong solution is small and its change is obvious.
81. As the maintainer, I want JSU-1 to run unchanged in the new format, so that feature 1's proof still holds.

**Maintenance**

82. As the maintainer, I want each ticket to record the suite's time before and after, so that slow growth is caught early.
83. As the maintainer, I want a "make the suite faster" ticket proposed when the median passes 45 s, with time and memory measured, so that the commit hook stays bearable.
84. As the maintainer, I want the test sandbox's placement proven by running it before anything builds on it, so that focus and observer tests never rest on a guess.

## Implementation Decisions

### Modules

Pure logic lives in modules with no I/O. I/O stays at the edges: the compiler, the sandboxes, the type
checker's Worker and browser storage.

| Module | Kind | Responsibility | Change |
|---|---|---|---|
| **Problems** | data | The manifest type, each problem's folder, the made-up problems. | Files list, entry file, Tailwind switch; folder layout |
| **Runner** | deep module, I/O inside | One interface: takes a problem and the user's files, emits events. Hides the compiler, both sandboxes, both runtimes, the type checker and stack mapping. | Several files, preview, type rows, focus events |
| **Type checker core** | pure | Given files, the hidden type test and type libraries, returns the type rows. Runs inside the runner's Worker; tested in Node. | New |
| **Tailwind class names** | pure | Pulls candidate class names out of file text. | New |
| **Watchdog** | pure | Decides whether the preview has stopped responding, from pings, answers, visibility and time. | New |
| **File rules** | pure | Which names a file may have, and what a relative import may name. | New |
| **Run view** | pure | Turns the runner's events into what the bottom panel, its tab labels, the status and the Preview pane show. | Type rows, Preview group, notices, labels, pane states |
| **Draft store** | I/O edge | Reads, writes and removes a draft per file, and the list of added files. | Per-file keys |
| **Draft migration** | pure | Decides how an old single-file draft moves to the per-file key. | New |
| **Pad** | UI | Side panel, editor tabs, Preview pane, bottom panel, Run controls, the shield. | New layout |
| **Routes** | UI | Ticket 23's routes, plus the dev-only made-up route. | Made-up route |

### Problem data

A problem stays a folder of real files with a typed manifest (D2). Inside the folder:

- **Starter files** in a starter folder, under their real names (`App.tsx`, `App.css`, `main.tsx`; `solution.ts` for JSU-1).
- **The reference solution** in a reference folder, under the same names.
- **Wrong solutions**, one folder each, holding only the files that wrong solution changes; every other file comes from the reference solution.
- **The hidden test**, `.ts` for a `ts` problem and `.tsx` for a `react-ts` problem.
- **The hidden type test**, when the problem has one.

The manifest gains:

- **files:** the user file names, in tab order.
- **entry file:** the file the Preview renders, or none. `react-ts` only.
- **tailwind:** whether Tailwind styles the problem. `react-ts` only.

Rules, checked by a Node test over every problem, real and made-up:

- The files list equals the starter folder's names and the reference folder's names.
- The first file on the list is the one the contract describes: its starter text contains the manifest's
  contract string, ignoring whitespace. For JSU-1 that is `solution.ts`; for a `react-ts` problem, the
  main component's file, which is also the file the preview falls back to with no entry file.
- Each wrong solution's files are on the list.
- The entry file, if any, is on the list.
- Every name passes the file rules.
- A `ts` problem has no entry file, no Tailwind and no React package in its allowed imports.
- A problem with a hidden type test has `typecheck` in its requires.
- Test names are unique (as today), and `typeTest` names are unique.

**JSU-1** moves its starter into the starter folder and its reference solution into the reference folder,
and each wrong solution becomes a folder holding its `solution.ts`. Its files list is `solution.ts`. Its
hidden test is unchanged: it still imports `./solution`.

**Made-up problems** are clearly marked as made up and are never practice problems: none solves or
resembles a bank problem or a sprint block. "Made-up" is the one word for them across the repo, and their
IDs start with `MADE-UP-`:

- **MADE-UP-REACT-1:** props set in its entry file, user-event with the clock, `rng`, and several files including a CSS file.
- **MADE-UP-TYPES-1:** a `ts` problem with `typecheck` and hidden type tests.
- **MADE-UP-TW-1:** Tailwind.
- The focus and `IntersectionObserver` tickets add cases to MADE-UP-REACT-1 or a small made-up problem of their own.

Each has a reference solution and wrong solutions, so the machine checks prove it. The comment on the
existing made-up manifests changes from "never appear in the app" to "only on the dev-only made-up route".

### Runner interface

Extends feature 1's interface; everything not named here stays as it is.

- **Run** takes the user's files (name to text), the problem (hidden test, hidden type test or none,
  `requires`, allowed imports, stack, files list, entry file, Tailwind), a cutoff, a start limit, a type
  check limit, and the element that holds the Preview (none for a `ts` problem). It returns a handle that
  discards the Run and reloads the preview.
- A **Debug Run** (cutoff null) also turns off the preview watchdog and the click shield. It keeps the
  start limit and the type check limit.
- The **type check limit** is one named constant, 10,000 ms by default, and can be passed in.
- Starting a Run discards any earlier Run at once, before the new compile begins: both its sandboxes,
  the old preview included, are removed then, and its ports are closed, so none of its events reaches
  the page from that moment. Nothing of the old preview stays on screen while the new Run starts (see
  "Preview pane states"). The type checker's Worker stays (see "Type checker").

New events. Every event says whether it comes from the tests or the preview.

| Event | Carries | When |
|---|---|---|
| preview starting | nothing | The test sandbox said "loaded"; the preview sandbox is being made. |
| preview started | nothing | The preview sandbox is alive. |
| preview console | level, text, error or none | The app logged. Its own cap of 1,000 calls, counted from each Run or Reload. |
| preview uncaught | error | An uncaught error or unhandled rejection in the app. |
| preview render error | error | A render threw and React unmounted the app (React 19's `onUncaughtError`). |
| preview unresponsive | nothing | The watchdog removed the preview sandbox. |
| preview not started | reason: compile error, load error, stopped while loading, did not start | The test sandbox never said "loaded". |
| types | list of rows: name, passed, messages (file, line, column, text) | The type check finished. |
| types not checked | reason: limit reached, checker failed | The type check didn't finish. |
| focus left | test name or none | The test sandbox's window lost focus to a trusted blur during the tests. |

- Type events may arrive before or after "tests done". Runtime events never wait for them.
- **Reload** discards the preview sandbox only and starts a fresh one from the last Run's compile. It never
  recompiles, so it never runs the editor's current text, and it runs no tests.
- An **error** carries frames in the user's files, each naming its file (see "Stack frames").

### Compiler

- **One compile per Run.** It reads every user file, the hidden test and, for a `react-ts` problem, the
  entry file. It returns the test bundle, the preview bundle, the CSS, and source maps naming each user file.
- **Loaders:** `.ts` as TypeScript, `.tsx` as TSX with React's automatic JSX runtime, `.css` as CSS.
- **Resolution (file rules):** a relative import is `./Name` or `./Name.ext` and must name a file in the
  set. Otherwise it is a compile error: "There is no file named X." Folders and `../` are compile errors.
  Hidden tests import user files the same way, never with `import * as` (content rule C9, reworded).
- **Import rule:** a package must be on the problem's allowed imports, as today. The React runtime now
  provides `react` and `react-dom` (and their JSX runtime entries), so an allowed React import resolves.
  Hidden tests import only `pad:test` and user files.
- **Missing-export rule (D10):** applied to each user file a hidden test imports. The exports-only build
  marks packages external (F2-5) but still includes the other user files, so re-exports count. The step
  that strips TypeScript before acorn reads the hidden test also turns JSX into plain calls (F2-6).
- **The preview bundle's entry:** the entry file if the problem has one; otherwise a generated mount of the
  first file's default export, with no props. Hidden tests never import the entry file, so the
  missing-export rule ignores it.
- **CSS:** CSS files imported by user code are bundled into one stylesheet, in import order. Plain global
  CSS: no CSS modules. `url()` loads stay blocked by the policy.
- **Tailwind**, when the problem switches it on: the page takes candidate class names from every user
  file's text and builds the CSS with the installed `tailwindcss`'s `compile()`, before either sandbox
  starts. Tailwind's own stylesheet (with Preflight) comes first, then the user's CSS files in import
  order, each passed through Tailwind so `@theme` and `@apply` work. Without the switch, no Tailwind and
  no Preflight. The ticket starts by proving that `compile()` runs in the page with the installed version.

### Sandboxes

- **Two per Run, from one compile.** Each is a fresh iframe with `sandbox="allow-scripts"`, the runtime
  inlined in `srcdoc`, and the policy below. D1 stands: a fresh iframe per Run.
- **The policy** keeps D9's no-network rule and adds `style-src 'unsafe-inline'`, so a stylesheet can be
  applied. Fonts, images and other `url()` loads stay blocked. This narrows D9 on purpose; see D17.
- **The test sandbox** is hidden from the user and drawn at a fixed 1280×800, so layout doesn't depend on
  the pad's width or the browser window's size. For a `react-ts` problem it has
  `allow="focus-without-user-activation"`; for a `ts` problem it has no `allow` attribute, as today, so
  nothing in it can take focus. It has the cutoff, as today.
- **Placement** is decided by running it first (the placement ticket). It is drawn off-screen; if that fails, in view
  but invisible (for example behind the pad, transparent, ignoring pointer input). In the chosen placement
  focus, layout, `requestAnimationFrame` and `IntersectionObserver` must all work, and focus events from
  a script's `focus()` must be trusted. Chromium may throttle off-screen cross-origin frames, and a sandboxed
  frame counts as cross-origin. The check runs at a browser window of 1280×800 and at smaller ones,
  1,182 px wide included, and confirms the layout box and the `IntersectionObserver` entries are the same
  at every size. The same ticket runs 20 Runs in 20 s with the trace tools and records start times and
  renderer counts against D11's revisit line. The result is D14.
- **The preview sandbox** fills the Preview pane. It has no `allow` attribute, so it can't take focus until
  the user clicks into it. It has no cutoff, no fake clock and no tests.
- **Staggered start:** the preview sandbox is made only once the test sandbox says "loaded". A file that
  doesn't compile, throws while loading, is stopped while loading or never starts leaves the preview
  unstarted, with that reason. So a file stuck at the top level holds one core, not two.
- **Discarded together** by the next Run (as it starts, before its compile), Stop or the pad going away.
  Reload discards the preview only.

### Runtimes

- **Two runtime strings**, chosen by stack: the **plain runtime** (today's, for `ts` problems, JSU-1
  included) and the **React runtime**, which adds React, react-dom, React Testing Library and user-event.
- The React runtime is built with React's development build, so RTL's `act` exists, and sets React's act
  environment flag for the tests.
- **One React runtime, two modes:**
  - **Test mode** runs the hidden tests as today.
  - **Preview mode** mounts the preview bundle with `createRoot` and React 19's `onUncaughtError`, and
    answers the watchdog's pings. It has no test API and no clock.
- Both modes capture the console, each with its own cap.

### The test API (`pad:test`)

Feature 1's `test`, `expect` and `clock` stay. Added for `react-ts` problems:

- `render(ui)`, always wrapped in StrictMode (bank §0.5); `screen`; `within`; `act`.
- `user`: a user-event instance set up for each test. When the problem requires `clock`, it advances the
  fake clock, and the runtime provides the `jest` stand-in RTL looks for (the spike's shim), so user-event
  never hangs under the fake clock.
- `rng`: a seeded generator, the same seed for every Run and every test. It offers a float, an integer
  below a bound and a pick from a list. When a test that used it fails, its message ends with the seed. It
  doesn't replace `Math.random` in user code. The mock API's seeded failures are feature 3's.
- `frames(n)`: waits for `n` real animation frames, using `requestAnimationFrame` saved before the clock
  fakes it. Used to wait for `IntersectionObserver` and layout.
- `IntersectionObserver` is the browser's own, never a shim (bank §0.5: shims only where the sandbox's
  origin blocks an API). Tests scroll for real. If the placement check shows it never fires, the
  `IntersectionObserver` ticket stops and proposes a shim rather than building one.
- Cleanup between tests stays as feature 1 has it, and RTL's `cleanup` runs before each test.

### Type checker

- **When:** only for problems whose `requires` holds `typecheck`.
- **Where:** a Worker in the page, started for the same compile, running the repo's TypeScript 6.0.3
  through a small hand-written host. No new package. It runs no user code, so it stays warm across Runs.
- **Limit:** if the check takes longer than the type check limit, the page ends the Worker, starts a new
  one and emits "types not checked". The Test output row reads "Types not checked: took longer than 10 s".
  The next Run checks again. A Debug Run keeps the limit.
- **What it checks:** every user file, entry file included, and the hidden type test. Not the hidden
  runtime test, so its types can neither add noise nor leak. Type libraries: the standard ES and DOM
  libraries; for `react-ts` problems, the installed `@types/react` (19.3.3) and `@types/react-dom`; and a
  declaration of `typeTest` for the checker alone.
- **Rows**, in this order, after the runtime rows:
  1. **Types check:** passes with no type error in the user's files. Otherwise it fails and lists each
     error with its file, line and text.
  2. **One row per `typeTest('name', () => { ... })` block** in the hidden type test. A block fails on any
     type error inside it, or on an `@ts-expect-error` line with no error under it. Its messages give the
     diagnostic text and never a position or a line from the hidden file.
  3. **Type tests did not load:** a failed row when the hidden type test has a type error outside every
     block. The block rows are then shown as not run. Never quotes the file.
- **The hidden type test's form** (for the content skill): top-level `typeTest` calls only. `typeTest` never
  runs. Inside a block go plain type assertions and `@ts-expect-error` lines.
- **The editor:** Monaco gets every user file as a model, so imports across files resolve in the editor,
  and the same React types as extra libraries, so JSX shows no false errors. Hidden files never reach
  Monaco. Monaco's own TypeScript is 5.9.3; where its underlines and the type rows disagree, the rows win.
- **CSS imports:** `import './App.css'` shows no underline in the editor and no error in the type rows.
  How TypeScript 6.0.3 and Monaco's 5.9.3 treat a side-effect import of a `.css` file hasn't been
  checked, so the CSS ticket runs both on it first. If either reports it, the checker's type libraries
  and Monaco's extra libraries get one declaration for `*.css` modules, and the ticket records which
  needed it. A `.css` import of a file that doesn't exist is still caught, by the compiler's "There is no
  file named X.". Proven by the tests "CSS import: no underline" (seam 2) and "CSS import: types check
  passes" (seam 3).

### Stack frames

- The source map names each user file, so frames, compile errors and type errors name the file and line
  (`App.tsx:12:5`).
- Frames in the hidden test, the runtime or a package are left out, as today.
- **Click to open:** clicking a location in Console, in a compile error or in a type row selects that
  file's tab, puts the cursor on that line and focuses the editor.

### Focus during a Run

- **A Run takes focus only when a test focuses something** in the test sandbox (a script's `focus()`,
  directly or through user-event). Until then focus stays where the user left it, typed keys reach the
  editor as usual, and there is no shield. A `ts` problem's tests never focus anything, and its test
  sandbox has no `allow` attribute, so a `ts` problem's Run never takes focus, never shows the shield and
  never drops a key. Everything below applies only once a test has taken focus.
- **The tests keep focus** until they end, are cut off or are stopped. Then focus returns to where it was
  before the Run (the editor or the Run button), but only if focus is still in the test sandbox.
- **Dropped input:** the test sandbox drops every trusted keyboard, pointer, mouse, wheel, touch, input,
  clipboard and drag event, with capture listeners on its window. Events from user-event are untrusted, so
  tests are unaffected. Cmd+Enter and Ctrl+Enter are passed to the page instead of dropped, so a Run can be
  restarted from the keyboard. Focus and blur events can't be filtered this way, because a script's
  `focus()` produces trusted ones.
- **The shield, ordinary Runs only:** from when the test sandbox takes focus until its tests end, it is
  cut off or it is stopped:
  - A transparent shield with a busy cursor covers the editor and the Preview. It is needed for both:
    Monaco focuses itself in its own handler, and clicks inside the preview iframe never reach the page.
  - Everywhere else, a capture `mousedown` listener on the page cancels the default without stopping the
    event. Focus doesn't move, but buttons and tabs (Stop, the side-panel and bottom-panel tabs) still
    respond. Text selection in the side panel can't start meanwhile.
  - The 5 s cutoff caps how long this lasts. A Debug Run has no shield.
- **Focus left:** when the test sandbox's window gets a trusted `blur` between the plan and "tests done",
  the Run reports it. A notice sits above the rows in Test output. It never says what took the focus,
  because the sandbox only knows it left.
  - Ordinary Run: "Focus left the tests during "‹test name›". A test that checks focus or blur may have failed because of that. Press Run again and keep this window in front."
  - Debug Run: "Focus left the tests during "‹test name›". That is expected when you use DevTools. Tests that check focus or blur aren't reliable in a Debug Run."
  - With no test running at that moment, both say "during this Run" in place of the test name.
- **The preview** forwards Cmd+Enter and Ctrl+Enter to the page, so Run works from inside it.

### Watchdog

- The page pings the preview sandbox every second. With no answer for 3 s, counting only time while the
  tab is visible, the preview is removed and the runner emits "preview unresponsive".
- While the tab is hidden it counts nothing. When the tab is shown again, the count starts over. When the
  page's own one-second tick arrives more than 2 s late (the machine slept, or the tab was frozen), the
  count starts over too.
- A Debug Run has no watchdog, so a breakpoint in the app can be held.
- The rule is the pure **watchdog** module. Its inputs are ticks with their time, answers, and visibility
  changes; its output is whether the preview has stopped responding.

### What the panels show

**Bottom panel**

- **Console** shows the Run's output as today, then a **Preview** group with the app's output, live.
  Preview uncaught errors appear there with frames, and count toward the Console label.
- **Test output** shows the runtime rows, then the type rows. The focus-left notice sits above the rows.
- **Tab switching:**
  - It switches to Test output when the plan arrives.
  - It switches to Console on a compile error or a load error.
  - Nothing else switches it: no type rows, no preview event.
- **Labels:**
  - Console: the number of errors, from the Run and the preview, when there are any.
  - Test output: the passed count, for example "5/8". When type rows are still checking, the label says so.
- **Type rows count** in Test output's "N of M passed" summary and in its label, once they arrive: M is
  every runtime row plus every type row, and N the rows that passed. Until the "types" event, only the
  runtime rows are counted, and both say the type check is pending: "5 of 8 passed · checking types" and
  "5/8 · checking". "Types not checked" and "Type tests did not load" each count as one row not passed;
  block rows shown as not run count in M.

**Run controls and status** (replaces feature 1's status table for every problem):

- **Stop shows whenever a sandbox with no cutoff is alive:** a Debug Run's test sandbox, from its
  "started" until the Run is discarded, or any Run's preview sandbox, from "preview started" until it is
  removed (by Stop, the next Run, Reload, the watchdog or the pad going away). A `ts` problem has no
  preview, so its ordinary Run still has no Stop. This changes feature 1's rule that Stop shows only in a
  Debug Run; D15 records the change to D12.
- **Pressing Stop** discards the Run: both sandboxes are removed at once, the test in progress becomes
  "stopped" and later ones "not run" (as feature 1 does for a Debug Run), the status reads "Stopped by
  you", and the Preview pane reads "Stopped. Press Run to see the preview."
- **The status names the sandbox it describes.** Feature 1's three texts that say "sandbox" now say
  "test sandbox", for every problem, and the mounted-pad tests that assert them change with them. While
  a preview sandbox is alive in an ordinary Run, the status adds "· Preview live: press Stop to end it."
  "· checking types" goes before it while type rows are pending after "tests done".
- Debug sits beside Run in every row, as in feature 1.

| State | Run controls | Status text |
|---|---|---|
| Compiler preparing | "Preparing…", disabled | — |
| Compiler failed | disabled | as feature 1 |
| Ready, no Run yet | "Run" | — |
| Compiling, or running before the tests are done | "Run"; "Stop" if the preview is alive | "Running…" |
| The code did not compile | "Run" | "Did not compile" |
| Tests done, or the file threw while loading; test sandbox alive | "Run"; "Stop" if the preview is alive | "Test sandbox live: listening for late output" (was "Sandbox live: …") |
| Test sandbox stopped at the cutoff while the file was still loading | "Run" (the preview never started) | "Stopped after 5 s: your file was still running or paused" (unchanged: it names no sandbox, and no preview exists) |
| Test sandbox stopped at the cutoff in any other case | "Run"; "Stop" if the preview is alive | "Test sandbox stopped after 5 s" (was "Sandbox stopped after 5 s") |
| The test sandbox did not start within the start limit | "Run" | "The test sandbox did not start. Press Run to try again." (was "The sandbox did not start. …") |
| A Debug Run with a sandbox alive | "Run" and "Stop" | "Debug Run: no cutoff. Press Stop to end it." (unchanged: Stop ends both) |
| Stopped by the user, in any Run | "Run" | "Stopped by you" |

For example, a `react-ts` Run after the cutoff with the app still running reads "Test sandbox stopped
after 5 s · Preview live: press Stop to end it." A `ts` Run reads as before, with "test sandbox" in place
of "sandbox". Feature 1's "Stopped after 5 s: your file was still running or paused" names no sandbox
and stays.

**Preview pane states**

| State | The pane shows |
|---|---|
| Before the first Run, and after Reset | "Press Run to see the preview." |
| Starting, from the moment Run is pressed until "preview started" | "Starting the preview…". The last preview was removed as the Run started, so it is not shown. |
| Running | the app |
| Not started, when the new preview never starts | why: "The preview didn't start: your files didn't compile." / "…threw while loading." / "…were stopped while loading." / "…the test sandbox did not start." Each ends "See Console." where Console has the detail. Nothing of the last preview comes back. |
| Render error | an overlay with the error's message, its file and line, and Reload |
| Unresponsive | "The preview stopped responding." In an ordinary Run it adds "Use Debug to hold a breakpoint." Reload. |
| Stopped | "Stopped. Press Run to see the preview." |

A Reload button is present whenever there is a last Run to reload.

### Pad

**Layout, for every problem** (replaces ticket 19's layout; "Narrow layout" and "Wide layout" are retired):

- **Side panel**, left: tabs Problem and Files. Below 1,200 px of pad width it starts narrower.
- **Editor** and **Preview**, middle and right, taking most of the width and height. Below 1,200 px they
  split 50/50. A `ts` problem has no Preview, and the editor takes its space.
- **Bottom panel**, full width: tabs Console and Test output, with room for a third.
- Run, Debug, Stop and the status stay at the top left.
- **The re-layout ticket** has fixed sizes and collapse buttons for the side panel and the bottom panel,
  so nothing ticket 19 gave is lost.
- **The drag-to-resize ticket**, after the Preview exists, uses `react-resizable-panels`:
  - dividers between side panel, editor, Preview and bottom panel;
  - minimum sizes, so no panel can be dragged shut;
  - sizes and collapsed panels remembered across reloads;
  - double-click a divider to reset;
  - Monaco re-measures when its box changes.

**Editor tabs and Files**

- Every file is an editor tab, always open, with no close button.
- The Files tab lists the same files. Clicking one selects its tab.
- Each file has its own Monaco model and undo history, and its language follows its extension.
- **Adding files** (last ticket): Files has a New file control.
  - Names follow the file rules: flat, `.ts`, `.tsx` or `.css`, unique against every other file ignoring
    case. Reserved names are refused: the hidden test's internal names and `pad:test`.
  - An added file opens as a tab and appears in Files with a delete button and one confirmation.
  - Starter files can't be renamed or deleted, and there is no renaming of added files either.
  - Hidden tests can't import added files, and the missing-export rule is unchanged.
  - The type checker, Monaco and the preview include added files when they are imported.

**Drafts**

- The key is `escape-velocity:draft:<problem ID>/<file name>`, one per file.
- The added files' names are listed under `escape-velocity:files:<problem ID>`, a new prefix that can't
  collide with the old single-file key.
- **Migration:** on first read, if a problem's new keys are empty and the old `escape-velocity:draft:<problem ID>`
  exists, its text is copied to the problem's single file (JSU-1's `solution.ts`). The old key is removed
  only once the copy is saved. The rule lives in the pure **draft migration** module, so feature 5 can add
  a second migration beside it.
- Storage failures are handled as ticket 12 does: nothing throws, and the pad says when storage failed.

**Reset**

- One confirmation, then every starter file goes back to its starter as an undoable edit in its own model,
  as ticket 12 does for one file. Cmd+Z in a tab brings back that file.
- Added files are deleted and their drafts removed. The confirmation names them: "This also deletes
  App.hooks.ts and Card.tsx. Deleted files can't be brought back."
- The Preview goes back to "Press Run to see the preview."

**Routes**

- Ticket 23's routes stay as built.
- Under `pnpm dev` only, `/made-up` lists the made-up problems with ticket 23's menu component, and
  `/made-up/<id>` opens one in the pad. The production build has neither route, and the main menu never
  links to them. Which routes exist is decided by one pure function of "is this a dev build", so the
  production case can be tested.

### Styling the app

- Only the existing theme tokens (D6).
- The shield's busy cursor and the Preview overlay use existing tokens.

### Dependencies

Proposed under the dependency rule. Versions are the registry's on Dec 26 2026. The human installs all
four once, before the first ticket of this feature, so no ticket stops for an install. Ticket 23 installs
`react-router` itself.

| Package | Version | Why | Alternative considered | First needed |
|---|---|---|---|---|
| `@testing-library/react` | 16.3.3 | `render`, `screen`, `within` and `act` in the React runtime | Hand-written render and query helpers | React in the test sandbox |
| `@testing-library/dom` | 10.4.2 | Peer of both packages above and below; the queries RTL re-exports | None: it is required by both | React in the test sandbox |
| `@testing-library/user-event` | 14.6.15 | Real keyboard semantics: typing, Tab, arrow keys, focus movement (bank §0.2) | RTL's `fireEvent`: a synthetic `keydown` doesn't move focus or type | React in the test sandbox |
| `react-resizable-panels` | 4.28.1 | Drag to resize, minimum sizes, remembered sizes, collapse | Hand-built dividers | Drag to resize |

- Peer ranges, from the registry:
  - `@testing-library/react` wants React, react-dom and their types at 18 or 19, and `@testing-library/dom` 10.
  - `@testing-library/user-event` wants `@testing-library/dom` 7.21.4 or later.
  - `react-resizable-panels` wants React and react-dom at 18 or 19, and `@types/react` 18.2.6 or later.
- The repo has React 19.3.1, `@types/react` 19.3.3 and `@types/react-dom` 19.3.0.
- No other package is added: TypeScript 6.0.3, `tailwindcss` 4.3.5, React and their types are already installed.

### Config changes that need the human's approval

Each is made in the ticket that needs it, and asks first.

- **Vite:** a second sandbox runtime build (the React runtime) beside the plain one; the type checker's
  Worker; importing type libraries and Tailwind's stylesheets as text.
- **ESLint and TypeScript:** the patterns that keep starters out of lint and `tsc` (D3) move to the starter
  folders; reference and wrong-solution folders are checked as today's files are.
- **`package.json`:** the four dependencies above.
- **Vitest:** no change planned. If the suite-speed ticket proposes one, it asks then.

### Proposed `DECISIONS.md` entries

Drafts for the human to approve before they are committed, each in the ticket that makes it true. D13 is
ticket 23's. Status proposed; dates are the day each is committed.

**D14 — The test sandbox's placement**
- **Decision:** filled in by the placement ticket from what was run: off-screen, or in view but invisible, at 1280×800.
- **Why:** focus, layout, `requestAnimationFrame` and `IntersectionObserver` must be real in tests (bank §0.5), and a `display: none` frame has none of them.
- **Cost:** filled in by the placement ticket, including the 20-Runs measurement.
- **Rejected alternative:** the placement not chosen, with the reason it failed; a hidden `display: none` frame.
- **Revisit when:** Chromium changes how it throttles hidden or off-screen frames, or a test needs a different viewport.

**D15 — A Run starts two sandboxes from one compile: tests and preview**
- **Decision:** each Run compiles once and starts a hidden test sandbox with the cutoff, then, once it says "loaded", a visible preview sandbox with no cutoff, kept alive by a watchdog that pauses while the tab is hidden. A Debug Run turns off the cutoff and the watchdog. D1 stands: a fresh iframe per Run. Narrows D11 and D12 for the preview, which has no cutoff in any Run.
  - Changes D12: its "Only the Debug button starts one" now holds for the test sandbox only, since every Run's preview has no cutoff. Stop shows whenever a sandbox with no cutoff is alive (a Debug Run's test sandbox, or any Run's preview), not only in a Debug Run. A `ts` problem's ordinary Run still has no Stop.
- **Why:** a preview has to stay usable while the user clicks, and each test cleans up after itself, so what one sandbox leaves on screen is the last test's render, not the app. Starting the preview after "loaded" keeps a stuck file to one core.
- **Cost:** two renderer processes per Run, each lingering about 10 s after removal; a preview stuck in a loop burns a core until the watchdog removes it and about 10 s after; Reload needs the last compile kept.
- **Rejected alternative:** one sandbox kept alive after the tests; a live preview that rebuilds as the user types (the user's call: code never runs half-typed).
- **Revisit when:** the 20-Runs measurement or later use shows slow starts, or a problem needs the preview and tests to share state.

**D16 — A problem has several files, and drafts are kept per file**
- **Decision:** a problem folder holds starter and reference folders under real file names, wrong solutions holding only the files they change, and a hidden test that imports user files by `./Name`. The manifest lists the files and names the entry file. Drafts move to one key per file, with the old single-file key migrated once. Extends D2.
- **Why:** React problems are written as several files, and the content skill needs the format final before it writes one. Read-only files wait for feature 3.
- **Cost:** a draft-key migration now and probably another in feature 5; every problem's files list must match its folders, checked by a test.
- **Rejected alternative:** one file per problem until feature 3 (React problems would be written twice); one draft key per problem holding every file.
- **Revisit when:** feature 3 adds read-only files, or feature 5 needs a fresh draft per re-solve.

**D17 — The sandbox policy allows inline styles**
- **Decision:** the Content Security Policy gains `style-src 'unsafe-inline'`. Everything else in D9 stays: no network, and `url()` loads in CSS stay blocked. Narrows D9.
- **Why:** CSS files and Tailwind's CSS reach the sandboxes as an inline stylesheet, which `default-src 'none'` blocks.
- **Cost:** user code can add inline styles freely, which is harmless in a sandbox with no network. Problems that need fonts or images can't have them.
- **Rejected alternative:** a stylesheet by URL (needs network); styles applied by script from a constructed stylesheet (more code, the same effect).
- **Revisit when:** a problem needs images, fonts or another loaded resource, or feature 3 changes the policy for the mock API (O2).

**D18 — Types are checked by the repo's TypeScript in a Worker**
- **Decision:** `typecheck` runs TypeScript 6.0.3 from the repo's own install in a Worker, through a small hand-written host. It checks the user's files and the hidden type test, never the hidden runtime test, under a 10 s limit. Hidden files never reach Monaco.
- **Why:** it is the same compiler that runs `pnpm typecheck` and that the content skill's machine checks use, so the pad and the gate agree, and the hidden type tests can't leak through the editor's autocomplete.
- **Cost:** about 9 MB of compiler script, loaded only for problems that check types; Monaco's TypeScript (5.9.3) may disagree with the rows on edge cases; type libraries are bundled as text and must follow the installed versions.
- **Rejected alternative:** Monaco's built-in TypeScript worker (a different version, and the hidden type test would sit in the editor's language service); `@typescript/vfs` (a new package for what a short host does).
- **Revisit when:** TypeScript or Monaco upgrades leave the two far apart, or the check's load time is felt.

**D19 — Tailwind's CSS is built in the page by the installed `tailwindcss`**
- **Decision:** for a problem that switches Tailwind on, the page pulls class names from the user's files and builds the CSS with `tailwindcss`'s `compile()` before either sandbox starts. The same CSS goes to both sandboxes.
- **Why:** styles exist before render, so they can't race the tests; nothing runs on `requestAnimationFrame`, which the fake clock fakes; no new package.
- **Cost:** the preview's Tailwind moves with the app's own, so upgrading one upgrades both; class names built at run time from pieces of strings aren't found (Tailwind's own rule).
- **Rejected alternative:** `@tailwindcss/browser` inside the sandbox: a new package, styles after render, and scheduling the clock can stall.
- **Revisit when:** `compile()` stops working in the page, or the app and the preview need different Tailwind versions.

**D20 — React problems use React Testing Library and user-event, in a second runtime**
- **Decision:** a React runtime with React's development build, RTL and user-event sits beside today's plain runtime, chosen by the problem's stack. Hidden tests reach them only through `pad:test`, with `render` in StrictMode and `user` wired to the clock when the problem requires it.
- **Why:** hidden tests query by role and label and drive the real keyboard (bank §0.2); a `ts` problem shouldn't pay React's parse cost every Run.
- **Cost:** two runtime builds to keep; the development build of React ships inside a production build of the pad (as the spike found).
- **Rejected alternative:** one runtime for every problem; hidden tests importing the libraries directly.
- **Revisit when:** a problem needs a library the React runtime doesn't hold.

**D21 — The pad's panels resize with `react-resizable-panels`**
- **Decision:** the side panel, editor, Preview and bottom panel are resizable panels with minimum sizes, remembered sizes and collapse, from `react-resizable-panels`.
- **Why:** the user's call, for the CoderPad-like layout; dividers, keyboard resizing and remembered layouts are its whole job.
- **Cost:** a dependency and its upgrades.
- **Rejected alternative:** hand-built dividers.
- **Revisit when:** the layout needs something the library can't do.

**D22 — The suite has a time budget per ticket**
- **Decision:** each ticket records the suite's time before and after, as the median of three runs on a quiet machine. When the median passes 45 s, the next ticket is "make the suite faster", proposed to the human with time and memory measured. As a backstop, a ticket stops and tells the human if it adds more than 5 s or the suite passes 60 s. No test is trimmed or skipped to get under. This replaces D5's revisit line ("more than about 30 seconds"); the rest of D5 stands.
- **Why:** the suite already takes 21 to 25 s with 467 tests (Dec 26), this feature adds many browser tests, and the commit hook runs the whole suite on every commit.
- **Cost:** three timed runs per ticket; the suite will get slower before it gets faster.
- **Rejected alternative:** keeping the 30 s stop (builds would halt on it within this feature); no budget at all.
- **Revisit when:** the suite-speed ticket lands, or the commit hook stops running the whole suite.

## Testing Decisions

**What makes a good test here.** As in feature 1: a test drives a public seam and checks what the user
would see, meaning the runner's events, a row, a label, a pane's text or a computed style. It doesn't reach
into the iframes, the compiler plugin, the Worker or component state. Expected values come from a real
source or are themselves checked by a test; none are written from memory.

**Trusted input.** Every test about dropped keys and clicks, the shield, the busy cursor, focus handback or
Cmd+Enter during a Run uses real input from the browser driver (Vitest's browser `userEvent` and `page`,
driven by Playwright), which produces trusted events. A test that dispatches its own events produces
untrusted ones and proves nothing here, so none is written. Cases real input can't drive are hand checks,
listed under "Hand checks".

**Seam 1: the runner's interface (Chromium project).** The highest seam for nearly all behaviour. Tests call
Run with real files from JSU-1 and the made-up problems, and assert on events.

*Placement (the placement ticket), kept as runner tests so the result stays checked:*
- In the test sandbox, a made-up hidden test sees a focused element after `focus()`, a non-zero layout box
  at the fixed size, `requestAnimationFrame` firing with the clock off, and an `IntersectionObserver` entry
  after a real scroll.
- The focus event from a script's `focus()` is trusted.
- **The window's size changes nothing:** the tests above run with the browser window at 1280×800, at
  1,182×800 and at one smaller than both (set with Vitest's `page.viewport`, as the layout tests do; the
  suite's default is 414×896). The layout box and the `IntersectionObserver` entries are the same at
  every size.

*Files and compile:*
- JSU-1's reference passes all eight tests, each wrong solution fails exactly its set, and the starter fails
  all eight, as before (D16 changes nothing for JSU-1).
- A made-up problem with several files: imports by `./Name` and `./Name.tsx` resolve, re-exports count for
  the missing-export rule, and a missing export in a second file is reported against that file.
- "There is no file named X." for an unknown relative file; folder and `../` imports are compile errors.
- A user file importing `react` with a missing export gives the missing-export error, not "could not
  resolve" (F2-5).
- A TSX hidden test with JSX is read by the missing-export rule (F2-6).
- An error thrown at a known line in a second file, in a test and in the preview each report that file and
  line.

*React in the test sandbox:*
- MADE-UP-REACT-1: the reference passes; each wrong solution fails its set. Its cases cover props, user-event
  typing and Tab, user-event with the clock installed (no hang), and a StrictMode double mount.
- `rng`: two Runs draw the same sequence; a failing test that used it ends its message with the seed.
- `frames(n)` resolves with the clock installed.
- `IntersectionObserver`: a made-up infinite-scroll case passes when it scrolls for real and waits with `frames(n)`.

*Preview:*
- A Run of MADE-UP-REACT-1 gives "preview starting" after "loaded", then "preview started".
- The entry file's render reaches the preview: `main.tsx` logs a value, and "preview console" carries it.
- No entry file: the first file's default export renders.
- A file stuck at the top level (a loop that ends by itself, as feature 1's stuck-Run tests use) gives
  "preview not started" and never a "preview starting".
- A load error and a compile error each give "preview not started" with their reason.
- A render that throws gives "preview render error" with frames in the user's file. An uncaught error in a
  click handler gives "preview uncaught".
- The preview's console cap sends one notice and then nothing, counted from each Run or Reload.
- A preview that stops answering (a made-up app that loops on a timer) gives "preview unresponsive" within
  the watchdog's limit. In a Debug Run the same app is never removed until the Run is discarded.
- Visibility: with the watchdog's visibility input stubbed to hidden, a stuck preview isn't removed, and
  when stubbed back to visible the count starts over.
- Reload after the editor's text changed runs the last Run's compile (the logged value is the old one), and
  runs no tests.
- Stop and the next Run discard both sandboxes; events from a discarded preview are ignored. The next Run
  discards the old preview as it starts, before its compile: from a made-up app that logs on a timer,
  nothing more reaches the page once Run is pressed, even when the new Run doesn't compile.

*Styling (both sandboxes, read as computed style):*
- **A CSS file reaches the test sandbox:** a made-up hidden test reads `getComputedStyle` on an element
  styled only by `App.css` (a width and a `display: none`) and sees both values.
- **A CSS file reaches the preview:** the same problem's `main.tsx` logs the same computed values, and
  "preview console" carries them.
- **Tailwind reaches the test sandbox:** MADE-UP-TW-1's hidden test reads computed styles for a few utility
  classes, including `hidden` and an arbitrary value, and a Preflight reset on a heading.
- **Tailwind reaches the preview:** the same values logged from MADE-UP-TW-1's `main.tsx`.
- **No Tailwind without the switch:** MADE-UP-REACT-1 using a Tailwind class name gets no style from it, and
  Preflight is absent.
- **`compile()` runs in the page:** the Tailwind ticket's first test builds CSS for a known class list with
  the installed `tailwindcss`, in Chromium, before anything builds on it.
- **`url()` stays blocked:** a CSS file with a `background-image: url(…)` and an `@font-face` source each
  give a `securitypolicyviolation` event and no resource entry, in the test sandbox (the hidden test checks)
  and in the preview (logged). Feature 1's `fetch` and image tests still pass under the changed policy.

*Types:*
- MADE-UP-TYPES-1: the reference gives every type row passed. Each wrong solution fails exactly its
  `typeTest` rows, and one fails only "Types check".
- Type rows arrive as a "types" event, and runtime rows arrive without waiting for them (a type check made
  slow by a deep type still lets "tests done" come first).
- With a short injected limit, a slow check gives "types not checked", and the next Run checks again.
- A `react-ts` problem using JSX type-checks with no errors.
- No type event for a problem without `typecheck`.

*Focus and input (real input only):*
- A made-up test holds focus on an input while it waits on a real timer. Meanwhile the driver types real
  keys. The input's value is unchanged and the test passes.
- During that wait, real Cmd+Enter starts a new Run.
- A Debug Run of the same problem: a real click on the editor makes the runner emit "focus left" with that
  test's name.

**Seam 2: the mounted pad (Chromium project).** Tests mount the real pad, or the routes where routes are the
point.

*Layout:*
- At 1,182 px and 1,280 px: the side panel, editor, Preview and bottom panel are visible with no
  horizontal scroll, with the side panel open and collapsed.
- A `ts` problem has no Preview, and the editor takes its width.
- The bottom panel collapses and comes back. The editor grows by what was freed, as Monaco measures it.
- Typed code survives every collapse and expand.
- Resize, in its ticket:
  - a real drag on a divider changes the sizes, and minimum sizes hold;
  - sizes and collapse survive a remount;
  - a double-click resets the sizes;
  - Monaco's measured width follows.

*Bottom panel:*
- A Run with results shows Test output; a compile error and a load error show Console.
- A preview error later doesn't switch tabs.
- The labels show the error count and the passed count, and "checking" while type rows are pending.

*Run controls and status:*
- A `ts` problem's ordinary Run never shows Stop.
- A `react-ts` ordinary Run shows Stop from "preview started", and the status adds "· Preview live: press
  Stop to end it." once the test sandbox is stopped at the cutoff.
- The statuses read "Test sandbox live: listening for late output", "Test sandbox stopped after 5 s" and
  "The test sandbox did not start. Press Run to try again." (feature 1's tests, updated).

*Tabs and Files:*
- Every file has a tab, and no tab can be closed.
- Clicking a file in Files selects its tab.
- Typing in one tab and pressing Cmd+Z in another leaves the first unchanged.
- **Click to open (Q26):** clicking a frame's location in Console, a compile error's location and a type
  row's location each select that file's tab with the cursor on that line.
- **CSS import: no underline:** MADE-UP-REACT-1's `App.tsx`, which holds `import './App.css'`, has no
  `squiggly-error` on that line once Monaco has checked it.

*Drafts:*
- Typing in two files writes two keys.
- Remounting shows both.
- A saved old-format JSU-1 draft opens as JSU-1's code, moves to the new key, and the old key is gone.
- Storage that throws shows the notice, and a Run still works.

*Reset:*
- Reset, once confirmed, puts every file back and removes the drafts.
- Cmd+Z in each tab brings that file back (ticket 12's test, per file, over two files).
- The Preview shows "Press Run to see the preview."

*Preview pane:*
- "Press Run to see the preview." before the first Run.
- The app after a Run, and a real click in it reaches the app (its log arrives in the Preview group).
- Typing in the editor without Run leaves the Preview unchanged (Q6).
- A Run where the preview didn't start shows the reason.
- Pressing Run with a preview showing: the pane shows "Starting the preview…" and no longer holds the
  last app; if the new Run doesn't compile, it shows the reason and the last app doesn't come back.
- The render-error overlay with Reload.
- The unresponsive message, with "Use Debug…" in an ordinary Run.
- Stop's message.
- Reload restarts the app.
- After a real click into the Preview, real Cmd+Enter starts a Run.
- The preview can't take focus on mount: a made-up app with `autoFocus` leaves the editor focused after Run.

*Focus during a Run (real input only):*
- Focus returns to the editor after a Run started with Cmd+Enter from the editor, and to the Run button
  after one started by clicking it.
- During an ordinary Run's tests:
  - a real click on the editor leaves the editor unfocused and its text unchanged;
  - a real click on the Preview doesn't reach the app;
  - the shield's computed cursor is the busy one;
  - once the preview has started, a real click on Stop ends the Run: the test in progress reads
    "stopped", the status "Stopped by you", and the pane "Stopped. Press Run to see the preview.";
  - a real click on a bottom-panel tab switches it;
  - a real drag in the side panel selects no text.
- During a Debug Run, a real click on the editor focuses it, and the Debug notice shows the test's name.
- During a `ts` made-up problem's Run, while its test waits on a real timer, real typing in the editor
  reaches it, and no shield appears.

*Routes:*
- `/made-up` lists the made-up problems, and `/made-up/MADE-UP-REACT-1` opens it in the pad.
- The main menu has no link to them.

*Adding files (last ticket):*
- A real New file with a valid name adds a tab and a Files entry. Invalid, clashing (ignoring case) and
  reserved names are refused with a message.
- The added file's draft and the added-files list are saved and survive a remount.
- Delete asks once and removes the tab, the drafts and the list entry. Starter files have no delete.
- Reset's confirmation names the added files, and after it they are gone.
- An added file imported by `App.tsx` reaches the preview and the type rows. A hidden test importing a
  name the starter doesn't have still fails the missing-export rule.

**Seam 3: pure modules (Node project).**

- **Type checker core**, on real TypeScript 6.0.3, with MADE-UP-TYPES-1's files and its reference and wrong
  solutions:
  - each `typeTest` block passes for the reference and fails for the wrong solution meant to break it;
  - an unused `@ts-expect-error` fails its block;
  - a type error outside every block gives "Type tests did not load", with the block rows not run;
  - "Types check" lists each error in the user's files with file and line;
  - no message carries a position or line from the hidden type test;
  - **CSS import: types check passes:** MADE-UP-REACT-1's reference files, whose `App.tsx` imports
    `./App.css`, give "Types check" passed.
- **Watchdog:** with a fake time source:
  - three seconds without an answer while visible means stuck;
  - an answer resets the count;
  - hidden time doesn't count;
  - showing the tab starts the count over;
  - a tick more than 2 s late starts the count over;
  - a genuinely stuck preview is still found after a late tick.
- **File rules:**
  - accepted and refused names (extension, folder, case-insensitive clash, reserved names);
  - what a relative import may name, with and without an extension.
- **Draft migration:**
  - an old key with no new keys moves;
  - existing new keys win;
  - no old key does nothing;
  - the old key is removed only after the copy is saved.
- **Run view:**
  - type rows after runtime rows, and "checking…" until they arrive;
  - "Types not checked: took longer than 10 s";
  - the Preview group and its cap notice;
  - both focus-left wordings, with a test name and with "during this Run";
  - tab-label summaries;
  - type rows counted in "N of M passed" and the label once they arrive, with "· checking types" and
    "· checking" before, and "Types not checked" counted as not passed;
  - the tab-switching rule;
  - every row of the status table, and when Stop shows: never for a `ts` ordinary Run, from "preview
    started" in a `react-ts` one, throughout a Debug Run;
  - every Preview pane state from its events, "Starting the preview…" from the moment Run is pressed
    included.
- **Problem data:**
  - for every problem, real and made-up, the rules under "Problem data";
  - for each made-up problem, that it is marked made-up;
  - the first listed starter file's text contains the manifest's contract string, ignoring whitespace.
- **Tailwind class names:** for fixed file texts, the candidates include every class in `className` strings,
  template literals and arrays. That Tailwind builds CSS from them is checked on seam 1.
- **Routes:** the route list for a production build has no made-up route; for a dev build it has both.

**Hand checks**, each written into its ticket's acceptance criteria:

- **Split screen:** the re-layout at 1,182 px, Grant's split-screen width, with the side panel open and
  collapsed; again with drag to resize.
- **Background and sleep:** the tab in the background for over 5 minutes, then the machine asleep and
  woken. A healthy preview survives both; a stuck one is still removed. (Grant's hand check.)
- **Switching windows mid-Run:** in an ordinary Run with a focus test waiting, switch to another app. The
  ordinary-Run notice names the test. Real input in the test browser can't switch apps.
- **DevTools in a Debug Run:** pause at a breakpoint in the preview past 3 s, and it stays. Click into
  DevTools during a test, and the Debug notice shows.
- **Paste, drag and wheel into the test sandbox during a Run** change nothing. The suite's real keyboard
  covers typing. Paste needs a system clipboard, and drag and wheel into a hidden frame aren't reliably
  driven.
- **Clicks into the test sandbox itself** are dropped if the chosen placement is in view. If it is
  off-screen, real input can't reach it at all, so there is nothing to drive. The pointer listeners stay as
  a defence.
- **Touch** can't happen on this machine. The touch listeners are a defence only, with no test and no
  hand check.
- **The made-up route is absent from a production build:** build it and confirm `/made-up` is the
  not-found screen.

**Limits and rules.**

- The suite-time budget (D22) replaces "stop past about 30 seconds" in every ticket of this feature:
  - record the time before and after, as the median of three quiet runs;
  - past a 45 s median, the next ticket is the suite-speed ticket, measuring time and memory (the suite
    needed about 10 GB free at its peak on Dec 26, and parallel browser files raise that);
  - stop and tell the human if a ticket adds more than 5 s or the suite passes 60 s;
  - never trim or skip a test to get under.
- Chromium is the only browser checked.
- Monaco's internals and Tailwind's output are not tested beyond what is named above. As in feature 1,
  mounted-pad tests may use Monaco's API to set and read text, place the cursor, focus the editor, list
  models and look for the `squiggly-error` class.
- Stuck tests use loops that end by themselves just after their cutoff (feature 1's `getStuck()`), never
  an endless loop.

**Prior art.**
- The runner's browser tests and their helpers, for seam 1.
- The mounted-pad tests, for seam 2; the draft tests are the model for drafts and Reset with Cmd+Z.
- The run view's Node tests, for seam 3.
- Ticket 22's made-up manifests, for marking made-up problems.
- The spike notes, for the user-event shim and the act flag.

## Traceability

Where each grill decision is tested. "H" means a hand check above. Decisions that are planning, naming or
process have no test, and say so.

| Q | Decision | Tested on |
|---|---|---|
| Q1, Q12 | Order of tickets | Not tested: planning |
| Q2, Q13 | Made-up problems, what they exercise | 3 (problem data), 1 (runs) |
| Q2, Q13 | Made-up route, dev only | 2 (routes), 3 (route list), H (production build) |
| Q3 | Two sandboxes from one compile | 1 |
| Q4 | Fixed size; placement proven by running it, at several window sizes | 1 (placement tests, at three window sizes) |
| Q5, Q14 | Entry file is a normal visible file; fallback to the default export | 1, 2 (Files lists it) |
| Q6 | Preview refreshes on Run only | 2 (typing leaves Preview unchanged) |
| Layout call | Side panel, editor and Preview, bottom panel | 2, H (split screen) |
| Layout call | Bottom panel switching and labels | 2, 3 (run view) |
| Q8 | Imports through `pad:test` and `allowedImports` | 1 |
| Q9 | `rng` seed and message | 1 |
| Q10, Q28 | Type rows, timing, limit, checker, React types; type rows in the summary and label | 1, 2 (label, JSX underlines), 3 (checker core, run view counts) |
| Q11 | Exports-only build marks packages external | 1 |
| Q15, Q33 | Watchdog, Debug, Stop (shown while a sandbox with no cutoff is alive), status texts naming the sandbox, hidden tab, sleep | 3 (watchdog, run view status and Stop), 1 (stubbed visibility), 2 (messages, Stop shown, statuses), H (background and sleep) |
| Q16 | Preview console group, uncaught, overlay, no tab switch | 1, 2, 3 |
| Q17, Q34 | Focus taken only when a test focuses something; handback, dropped input, preview can't take focus, Cmd+Enter in preview | 1, 2 (real input, a `ts` Run takes no focus), H (paste, drag, wheel, clicks into the sandbox) |
| Q18 | Staggered start; 20-Runs measurement | 1 (stuck file never starts the preview); measurement recorded in the placement ticket and D14, not a test |
| Q19 | Reload from the last compile; the old preview discarded as a new Run starts | 1, 2 |
| Q20 | `ts` problem has no Preview | 2 |
| Q21 | One layout, resize, collapse, retired terms | 2, H (split screen); glossary, not tested |
| Q22 | File format; JSU-1 moved | 3 (problem data), 1 (JSU-1 unchanged) |
| Q23 | Per-file drafts and migration | 3 (migration), 2 (old draft opens) |
| Q24, Q38 | Fixed starter files; adding and deleting own files | 2, 3 (file rules), 1 (added files in preview and types) |
| Q25 | Imports between files | 1, 3 (file rules) |
| Q26 | Errors name the file; click to open | 1 (frames), 2 (click to open) |
| Q27, Q39 | Reset every file; Cmd+Z per file; added files named and final | 2 |
| Q29 | CSS files in both sandboxes; `url()` blocked; `import './App.css'` with no underline or type error | 1 (computed styles, violation events), 2 (CSS import: no underline), 3 (CSS import: types check passes) |
| Q30 | Tailwind compiled in the page, both sandboxes | 1 (`compile()` proof, computed styles), 3 (class names) |
| Q31 | Names for the new parts | Not tested: glossary |
| Q32 | "Made-up" everywhere | 3 (marked made-up) |
| Q35 | Two runtimes | 1 (JSU-1 unchanged), 3 (a `ts` problem lists no React package) |
| Q36 | `typeTest` form | 3 (checker core) |
| Q37 | Real `IntersectionObserver`, `frames(n)` | 1 |
| Q40 | Suite-time budget | Not tested: process, recorded per ticket (D22) |
| Q41 | Shield, busy cursor, buttons and tabs respond, no text selection, Cmd+Enter forwarded | 2 (real input), 1 (Cmd+Enter during a Run) |
| Q42 | Focus-left notice and its two wordings | 3 (wordings), 1 and 2 (Debug, real click), H (ordinary Run, switching apps) |

**Covered only by a hand check:**
- the ordinary-Run focus-left notice from switching apps;
- a breakpoint held in the preview with DevTools;
- paste, drag and wheel during a Run;
- clicks into the test sandbox, if it is placed in view;
- a healthy preview surviving a background tab and sleep;
- the production build having no made-up route.

## Out of Scope

- Read-only files and the check that protects hidden tests: feature 3, with the mock API and the debugging
  problems.
- The mock API, its request log and anything that makes a request.
- Live refresh of the Preview as the user types. No ticket for it.
- Renaming files, folders of files, closing tabs.
- CSS modules, and `url()` loads (fonts, images).
- STATE-1 and SCHEMA-1 themselves, and any other real problem: they come through the content skill, in
  content PRs. No second JSU-1-style exception.
- A third bottom tab, "Tests", showing hidden tests blurred with a click to unblur (Orbit only, recorded as
  help used). It changes O6 when it is built.
- AI assistance, a sidebar or a third side-panel tab.
- Moving worked examples to editor tabs: the content track's call.
- Ticket 20 (retrying at the renderer process limit): not being built.
- Mode behaviour, timers, theming and Ascension rules (features 5 and 7), including whether Ascension
  offers a Debug Run or type rows.
- Interview mode switching off autocomplete, underlines and hover hints (feature 4).
- A fresh draft per re-solve (feature 5).
- Browsers other than Chromium.

## Further Notes

**Known gaps, recorded on purpose**

- Keys typed while the tests hold focus are lost, except Cmd+Enter and Ctrl+Enter.
- A Debug Run has no shield, so a click can pull focus out of the tests; the Debug notice says so when it
  happens.
- Switching to another window or app mid-Run can still blur the tests in any Run; the notice says so.
- Monaco's underlines (TypeScript 5.9.3) may rarely disagree with the type rows (6.0.3); the rows win.
- A pass can still be forged by user code (O11). The preview sandbox doesn't change that.
- While paused in a Debug Run, DevTools still shows the hidden tests (D12's known gap).
- The preview sandbox can still navigate itself and send one request, as the test sandbox can (feature 1's
  known gap).

**Content rules this spec sets for the content skill**

- Hidden tests import user files by `./Name`, no extension, never `import * as` (C9, reworded).
- The entry file's sample data never repeats hidden-test data.
- Hidden type tests use the `typeTest` form above.
- Wrong solutions hold only the files they change.

**Glossary changes**, each in the ticket that makes it true:

- Retire "Narrow layout" and "Wide layout".
- Add "Side panel" (the left panel, with the tabs Problem and Files), "Bottom panel" (the full-width
  panel, with the tabs Console and Test output), "Files tab", "Editor tab" (one per file), "Entry file"
  (`main.tsx`), "Test sandbox", "Preview sandbox" and "Made-up problem".
- "Draft" becomes per file.
- "Preview" keeps its name.

**Other docs**

- `docs/product.md` already moves editable multi-file into feature 2 (this PR).
- `docs/question-bank.md` §0.1 gains the new manifest fields in the ticket that adds them, and its
  "Reserved fields" line about starter files changes to match.

**Order** (one line is roughly one ticket; `/to-tickets` sets the final cut; nothing is marked to cut):

1. Ticket 23 (menu and routes) merges first.
2. Placement check.
3. Re-layout.
4. File format, drafts per file, the runner taking several files, imports between files, frames naming files, the made-up route.
5. `typecheck`.
6. Editor tabs and the Files tab.
7. React in the test sandbox.
8. The preview sandbox and pane.
9. Drag to resize.
10. Keyboard focus, handback, dropped input and the shield.
11. `rng`.
12. CSS files.
13. Tailwind.
14. `IntersectionObserver`.
15. Adding and deleting your own files.

If something can't fit, it is raised at the Dec 31 checkpoint, not cut in the spec.
