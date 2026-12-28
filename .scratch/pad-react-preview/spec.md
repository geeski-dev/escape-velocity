# Spec: `pad-react-preview` — React problems with a live preview, several files, types and styles

Status: ready-for-agent

Feature 2 of v0 in `docs/product.md`. Decided in the grill of Dec 26 2026, rounds 1 to 3 and a last
round on focus (questions Q1 to Q42, mapped to tests under "Traceability"), then changed by the verdicts in
`red-team.md` (RT1 to RT8 below). Terms follow `GLOSSARY.md`;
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
starts two sandboxes from that compile, one after the other: a hidden **test sandbox** that runs the hidden
tests with React Testing Library and user-event, then, once the tests finish, a visible **preview sandbox**
that renders the app from the entry file for the user to click around in, with no cutoff. CSS files and, on problems that switch it on, Tailwind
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
26. As the user, I want a new file's name refused when it clashes with another file (ignoring case), uses a reserved name, has a folder in it, or isn't `.ts`, `.tsx` or `.css`, so that every name the pad accepts works. The same goes for a script whose name, without its `.ts` or `.tsx`, is another script's name or another file's whole name (`App.css.ts` beside `App.css`), for any name TypeScript reads as a declaration file (`App.d.ts`, `App.d.css.ts`), and for a name with nothing, or only spaces, before its first dot.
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
44. As the user, I want Stop to end every sandbox and say "Stopped. Press Run to see the preview.", so that one button ends everything.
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
59. As the user, I want clicks on the editor ignored while an ordinary Run's tests hold focus, with a busy cursor, so that an ignored click is never a mystery.
60. As the user, I want every button and tab on show to keep working during a Run, so that I'm never locked out.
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

**Added by the red-team**

85. As the user, I want a form in my app to submit by click and by Enter, in the tests and in the Preview, so that I can write `<form onSubmit>` the normal way.
86. As the user, I want `main.tsx` to call `createRoot` itself, as it does in a real project, so that nothing about the file is special to the pad.
87. As the user, I want the Preview to say when my app threw while loading or the preview never started, so that the pane is never blank or stuck on "Starting the preview…".
88. As the user, I want a type I forgot to export named, against my file, so that a missing `export` isn't a mystery.
89. As the user, I want an unused variable or parameter not to fail "Types check", so that only real type errors count.
90. As the user, I want a Run to tell me when the tab was hidden during the tests, so that a failed animation or observer test is never a mystery.
91. As the user, I want finished tests unable to take focus, so that a late timer in my code never pulls me out of the editor.

**Added by the sandbox check (ticket 24)**

92. As the user, I want my app to start only once the tests have finished, and the Preview pane to say so while they run, so that my app can never slow, freeze or change a test.

## Implementation Decisions

### Modules

Pure logic lives in modules with no I/O. I/O stays at the edges: the compiler, the sandboxes, the type
checker's Worker and browser storage.

| Module | Kind | Responsibility | Change |
|---|---|---|---|
| **Problems** | data | The manifest type, each problem's folder, the made-up problems. | Files list, entry file, Tailwind switch; folder layout |
| **Runner** | deep module, I/O inside | One interface: takes a problem and the user's files, emits events. Hides the compiler, both sandboxes, both runtimes, the type checker and stack mapping. | Several files, preview, type rows, focus events |
| **Type checker core** | pure | Given files, the hidden type test and type libraries, returns the type rows. Runs inside the runner's Worker; tested in Node. | New |
| **Type check options** | data | The one list of compiler options, read by the Worker, by Monaco and by the content skill's machine check. | New |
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
- **Wrong solutions**, one folder each, holding only the files that wrong solution changes; every other file comes from the reference solution. Ticket 28 builds the step that lays one over the other.
- **The wrong solutions' list**, `wrongSolutions/index.ts`: each wrong solution's name, the files it changes and the hidden tests it fails. Only tests import it.
- **The hidden test**, `.ts` for a `ts` problem and `.tsx` for a `react-ts` problem.
- **The hidden tests' names**, `testNames.ts`, in order.
- **The hidden type test**, when the problem has one.
- **Temporary: a one-line re-export** beside the hidden test for each user file it imports (`solution.ts` for JSU-1). The hidden test imports `./solution`, which `tsc` looks for beside it, and the reference solution is a folder down. It is not a user file and not on the files list. Ticket 30 decides whether the type checker's core replaces it; until then a problem needs one.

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
- No file of a wrong solution has the same text as the reference solution's file of that name.
- `wrongSolutions/index.ts` lists every wrong solution's folder, so a test runs each.
- The entry file, if any, is on the list.
- Every name passes the file rules.
- A `ts` problem has no entry file, no Tailwind and no React package in its allowed imports. A React package is
  one that only the React runtime provides, React Testing Library and user-event included.
- A `react-ts` problem has `react` in its allowed imports, so its entry file can use StrictMode.
- A problem with a hidden type test has `typecheck` in its requires.
- Test names are unique (as today), and `typeTest` names are unique.

**JSU-1** moves its starter into the starter folder and its reference solution into the reference folder,
and each wrong solution becomes a folder holding its `solution.ts`. Its files list is `solution.ts`. Its
hidden test is unchanged: it still imports `./solution`.

**Made-up problems** are clearly marked as made up and are never practice problems: none solves or
resembles a bank problem or a sprint block. "Made-up" is the one word for them across the repo, and their
IDs start with `MADE-UP-`:

- **MADE-UP-REACT-1:** props set in its entry file, user-event with the clock, `rng`, several files including a CSS file, and a form.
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
  start limit, for both sandboxes, and the type check limit.
- The **type check limit** is one named constant, 10,000 ms by default, and can be passed in.
- The **start limit** (D11) also covers the preview sandbox: the same value, counted from "preview
  starting" and again from each Reload.
- Starting a Run discards any earlier Run at once, before the new compile begins: whatever it has alive,
  the old preview included, is removed then, and its ports are closed, so none of its events reaches
  the page from that moment. Nothing of the old preview stays on screen while the new Run starts (see
  "Preview pane states"). The type checker's Worker stays (see "Type checker").

New events. Every event says whether it comes from the tests or the preview.

| Event | Carries | When |
|---|---|---|
| preview starting | nothing | The tests finished ("tests done", or cut off after "loaded"); the preview sandbox is being made. A Stop starts no Preview. |
| preview started | nothing | The preview sandbox is alive. Sent before any of the user's code runs in it. |
| preview did not start | nothing | The preview sandbox gave no sign of life within the start limit. It is removed. |
| preview load error | error | The preview bundle threw while loading, for example in `main.tsx`, which the test sandbox never loads. |
| preview console | level, text, error or none | The app logged. Its own cap of 1,000 calls, counted from each Run or Reload. |
| preview uncaught | error | An uncaught error or unhandled rejection in the app. |
| preview render error | error | A render threw and React unmounted the app (React 19's `onUncaughtError`). |
| preview unresponsive | nothing | The watchdog removed the preview sandbox. |
| preview not started | reason: compile error, load error, stopped while loading, did not start | The test sandbox never said "loaded". |
| types | list of rows: name, passed, messages (file, position or none, text) | The type check finished. |
| types not checked | reason: limit reached, checker failed | The type check didn't finish. |
| focus left | test name or none | The test sandbox's window lost focus to a trusted blur during the tests. |
| tab hidden | test name or none | The tab was hidden between the plan and "tests done", or was already hidden when the plan arrived. Sent once per Run. |

- Type events may arrive before or after "tests done". Runtime events never wait for them.
- In an ordinary Run of a `react-ts` problem, "tests done" is the test sandbox's last event, and "stopped" doesn't
  follow it. No preview event comes before "tests done" or "stopped".
- **Reload** discards the preview sandbox only and starts a fresh one from the last Run's compile. It never
  recompiles, so it never runs the editor's current text, and it runs no tests.
- An **error** carries frames in the user's files, each naming its file (see "Stack frames").

### Compiler

- **One compile per Run.** It reads every user file, the hidden test and, for a `react-ts` problem, the
  entry file. It returns the test bundle, the preview bundle, the CSS, and source maps naming each user file.
- **Loaders:** `.ts` as TypeScript, `.tsx` as TSX with React's automatic JSX runtime, `.css` as CSS.
- **Resolution (file rules):** a relative import is `./Name` or `./Name.ext` and must name a file in the
  set. Otherwise it is a compile error: "There is no file named X." Folders and `../` are compile errors.
  The name's case must match, as on a disk that tells `App` from `app`: `./app` doesn't find `App.tsx`.
  When only the case differs, the error names the file: "There is no file named app. Did you mean
  App.tsx?" (ticket 27).
  Hidden tests import user files the same way, never with `import * as` (content rule C9, reworded).
- **Import rule:** a package must be on the problem's allowed imports, as today. The React runtime now
  provides `react` and `react-dom` (and their JSX runtime entries), so an allowed React import resolves.
  Hidden tests import only `pad:test` and user files.
- **`react-dom/client`** can be imported by any user file of a `react-ts` problem, listed or not, because a
  normal `main.tsx` needs it. `react-dom` itself still has to be on the list.
- **Missing-export rule (D10):** applied to each user file a hidden test imports. The exports-only build
  marks packages external (F2-5) but still includes the other user files, so re-exports count. The step
  that strips TypeScript before acorn reads the hidden test also turns JSX into plain calls (F2-6).
- **The preview bundle's entry:** the entry file if the problem has one; otherwise a generated mount of the
  first file's default export, in StrictMode, with no props. The generated mount imports `createRoot` as an
  entry file does, so both report render errors the same way. Hidden tests never import the entry file, so the
  missing-export rule ignores it.
- **CSS:** CSS files imported by user code are bundled into one stylesheet, in import order. Plain global
  CSS: no CSS modules. `url()` loads stay blocked by the policy.
- **Tailwind**, when the problem switches it on: the page takes candidate class names from every user
  file's text and builds the CSS with the installed `tailwindcss`'s `compile()`, before either sandbox
  starts. Tailwind's own stylesheet (with Preflight) comes first, then the user's CSS files in import
  order, each passed through Tailwind so `@theme` and `@apply` work. Without the switch, no Tailwind and
  no Preflight. The ticket starts by proving that `compile()` runs in the page with the installed version.

### Sandboxes

- **Two per Run, one after the other, from one compile.** Each is a fresh iframe with `sandbox="allow-scripts allow-forms"`, the runtime
  inlined in `srcdoc`, and the policy below. D1 stands: a fresh iframe per sandbox.
- **The policy** keeps D9's no-network rule and adds `style-src 'unsafe-inline'`, so a stylesheet can be
  applied. Fonts, images and other `url()` loads stay blocked. This narrows D9 on purpose; see D17.
- **Forms are settled by running them first** (the sandbox check ticket). A throwaway React form, whose
  `onSubmit` cancels the submit, is submitted by click and by Enter in both kinds of sandbox: through
  user-event as in the test sandbox, by real input as in the preview. React and the preview sandbox aren't
  built yet at that point, so that ticket keeps a plain-form test, and the React form tests are kept by the
  tickets that build each (34 and 36).
  - If `onSubmit` doesn't fire with only `allow-scripts`, the sandbox check ticket makes the change itself:
    both sandboxes become `sandbox="allow-scripts allow-forms"` and the policy gains `form-action 'none'`.
    D23 records it as a change to D1 and D9. The later tickets inherit it.
  - If it does fire, the ticket records that here, D23 is dropped and nothing else changes.
  - Either way, the same check proves that a form the user doesn't cancel sends nothing and doesn't navigate
    the sandbox.
  - **Result (ticket 24, Dec 26 2026, Chromium 161):** it doesn't fire. With only `allow-scripts`, neither a
    click nor Enter reached `onSubmit`, through user-event or by real input. With `allow-forms` and
    `form-action 'none'` all four did, and a form nobody cancelled sent nothing and left the same document
    answering. `allow-forms` without `form-action` sent the form and lost the document. So D23 stands and
    ticket 24 made the change.
- **The test sandbox** is hidden from the user and drawn at a fixed 1280×800, so layout doesn't depend on
  the pad's width or the browser window's size. For a `react-ts` problem it has
  `allow="focus-without-user-activation"`; for a `ts` problem it has no `allow` attribute, as today, so
  nothing in it can take focus. It has the cutoff, as today. How long it lives after its tests is under "The
  Preview starts after the tests finish".
- **Placement** is decided by running it first (the sandbox check ticket). Three placements are tried, in this order:
  1. off-screen;
  2. in view but invisible (for example behind the pad, transparent), ignoring pointer input;
  3. in view, invisible, ignoring pointer input, and scaled to fit the window, so none of it is clipped.

  Ticket 49 replaced the third with a fourth, **which is the one used:** the third, but almost transparent
  (opacity 0.01) and with a line of it 1 px high left uncovered by the app along the window's top edge.
- **What a placement must pass:** focus, layout, `requestAnimationFrame` and `IntersectionObserver` all work,
  and focus events from a script's `focus()` are trusted. Chromium may throttle off-screen cross-origin
  frames, and a sandboxed frame counts as cross-origin.
  - The check covers an `IntersectionObserver` with an explicit `root` and one with no `root`. With no
    `root` it measures against the top-level page's viewport, even from inside the sandbox, so a placement
    that is off-screen or clipped can fail there alone.
  - It runs at a browser window of 1280×800 and at smaller ones, 1,182 px wide included. The layout box and
    the `IntersectionObserver` entries must be the same at every size.
  - It covers many animation frames in a row (60) on a page that changes in each, with the app covering the
    sandbox (ticket 49). Two frames of a still page, with nothing over it, prove nothing.
  - It runs in a browser that shows scrollbars, as a real window does (ticket 49).
- **If every placement fails,** the ticket stops and reports to the human before anything builds on it.
- The same ticket runs 20 Runs in 20 s with the trace tools and records start times and renderer counts
  against D11's revisit line. The placement is D14.
- **Result (ticket 24):** the third placement. Off-screen, no animation frame fired; in view but not scaled, an
  observer with no `root` saw the target clipped at 1,182 px. The numbers are in ticket 24's Results.
- **Correction (ticket 49):** the third placement passed ticket 24's checks but not real use. Chromium slows an
  iframe that is never drawn to one frame a second, and in the pad it never was. The fourth placement gets every
  frame. It needs the uncovered line and the opacity together. The numbers are in ticket 49.
- **Scrollbars are hidden in the test sandbox,** on its page and on every element that scrolls, because macOS shows
  or hides them by setting and by mouse or trackpad. They still scroll. The Preview keeps its normal ones.
- **The preview sandbox** fills the Preview pane. It has no `allow` attribute, so it can't take focus until
  the user clicks into it. It has no cutoff, no fake clock and no tests.
- **The Preview starts after the tests finish** (decided by the human on Dec 26 2026, after ticket 24). Nothing of
  the app runs while the tests do.
  - **Why:** two sandboxes on the page at once share one process, in Chromium and in Chrome. While one loops, the
    other is frozen. An app stuck in a loop would have frozen the tests while their cutoff kept counting, and a long
    test would have looked to the watchdog like a stuck app.
  - **"Finish" means** "tests done", or cut off after "loaded" because a test hung. Then the Preview starts, whatever
    the results were.
  - **Never started:** a file that doesn't compile, throws while loading, is stopped while loading or never starts
    leaves the preview unstarted, with that reason. So does pressing Stop during a Debug Run's tests: Stop ends the
    whole Run.
  - **An ordinary Run of a `react-ts` problem has one sandbox alive at a time.** At "tests done" the runner removes
    the test sandbox and clears its cutoff, then makes the preview sandbox. At the cutoff it has already removed the
    test sandbox. So "stopped" never follows "tests done", and late output from finished tests is lost; the Preview
    shows that behaviour live.
  - **The old sandbox is removed before the new one is added,** always: here, on Reload and when a new Run starts. A
    sandbox added first lands in the old one's process and waits for its loop to end (3.5 s in ticket 24's probe).
    Removed first, even in the same step, a looping one held nothing up (7 ms).
  - **The last test's own errors must not be lost:** Chromium reports an unhandled rejection a moment after the code
    that caused it, which could be after "tests done". So the test sandbox waits for that before it sends "tests done".
    Not run yet; ticket 43 proves it.
  - **A `ts` problem keeps today's behaviour:** no Preview, and its test sandbox lives on to the cutoff, reporting
    late output.
  - **A Debug Run's Preview starts at "tests done" too,** and not before: a test that is paused or hangs holds it back
    until it finishes. A Debug Run has no cutoff, and its test sandbox stays alive until the Run is discarded, for late
    output and breakpoints (D12). From then on the two sandboxes share a thread: see "Known gaps".
  - **The entry file** is never loaded by the test sandbox. One that is stuck at its own top level is caught by the
    watchdog, and one that throws gives "preview load error".
- **Discarded together,** whichever are alive, by the next Run (as it starts, before its compile), Stop or the
  pad going away. Reload discards the preview only.

### Runtimes

- **Two runtime strings**, chosen by stack: the **plain runtime** (today's, for `ts` problems, JSU-1
  included) and the **React runtime**, which adds React, react-dom, React Testing Library and user-event.
- The React runtime is built with React's development build, so RTL's `act` exists, and sets React's act
  environment flag for the tests.
- **One React runtime, two modes:**
  - **Test mode** runs the hidden tests as today.
  - **Preview mode** evaluates the preview bundle, which mounts itself, and answers the watchdog's pings.
    It has no test API and no clock.
- **The entry file is a normal file.** `main.tsx` imports `createRoot` from `react-dom/client` and calls it
  on the element with the id `root`. The preview runtime puts that element in the page before the bundle
  runs. The file may use StrictMode, or not.
- **Render errors:** in preview mode the runtime's `react-dom/client` wraps `createRoot`. The wrapper passes
  every option through and adds an `onUncaughtError` that emits "preview render error", then calls the
  file's own `onUncaughtError` if it passed one. In test mode `react-dom/client` is React's own.
  - Run on Dec 26 2026 in a sandboxed iframe under today's policy (Chromium 161, React 19.3.1, StrictMode):
    a throw on mount and a throw after a click each reported exactly once; a handler the file passed ran as
    well; a healthy app reported nothing. With React's own `createRoot` the same throw reached only the
    window's `error` event.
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
  origin blocks an API). Tests scroll for real. That it fires is part of what a placement must
  pass, so it is settled before this feature's other tickets start.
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
  libraries; for `react-ts` problems, the installed `@types/react` (19.3.4), `@types/react-dom` and
  `csstype`; and a declaration of `typeTest` for the checker alone. `@types/react` imports `csstype`, which
  isn't a direct dependency, so its text is read from where `@types/react` resolves it. No package is added.
- **Options:** one list, in the **type check options** module. The Worker uses all of it, Monaco every option
  it also has, and the content skill's machine check runs the type checker core with it, so the pad and the
  gate can't disagree.

  | Option | Value | Why |
  |---|---|---|
  | `strict` | true | Set outright: it is TypeScript 6's default but not Monaco's 5.9.3 |
  | `noUnusedLocals`, `noUnusedParameters` | false | Unused code is not a type error |
  | `target` | ES2023 | As the repo |
  | `lib` | ES2023, DOM, DOM.Iterable | As the repo; 5.9.3 still keeps DOM.Iterable apart |
  | `module`, `moduleResolution` | ESNext, bundler | `./Name` with no extension |
  | `moduleDetection` | force | An empty file still counts as a module |
  | `allowImportingTsExtensions` | true | `./Name.tsx` |
  | `jsx` | react-jsx | The automatic runtime, as the compiler has it |
  | `types` | none | Nothing is picked up unless it is listed above |
  | `skipLibCheck`, `noEmit` | true | Only the user's files and the hidden type test are checked |

  Every other option keeps its default. `pnpm typecheck` stays the repo's own check, with the repo's extra
  rules (unused code, `verbatimModuleSyntax`, `erasableSyntaxOnly`, fallthrough). A reference solution passes
  both; the user's code is held only to this list.
- **Rows**, in this order, after the runtime rows:
  1. **Types check:** passes with no type error in the user's files. Otherwise it fails and lists each
     error with its file, line and text.
  2. **One row per `typeTest('name', () => { ... })` block** in the hidden type test. A block fails on any
     type error inside it, or on an `@ts-expect-error` line with no error under it. Its messages give the
     diagnostic text and never a position or a line from the hidden file.
  3. **Type tests did not load:** a failed row when the hidden type test has a type error outside every
     block. The block rows are then shown as not run. Never quotes the file.
- **Missing type exports:** the type version of the missing-export rule. For each name the hidden type test
  imports from a user file that the file doesn't export, the "Type tests did not load" row says "No export
  named X." ("No default export." for a default), the runtime rule's words, against the user's file and with
  no position. The checker compares the imported names with the file's real exports, re-exports included. It
  never reads the prose of TypeScript's messages (D10). Any other error outside a block keeps the plain row.
- **The hidden type test's form** (for the content skill): top-level `typeTest` calls only. `typeTest` never
  runs. Inside a block go plain type assertions and `@ts-expect-error` lines.
- **The editor:** Monaco gets every user file as a model, so imports across files resolve in the editor,
  and the same React types as extra libraries, so JSX shows no false errors. Hidden files never reach
  Monaco. Monaco's own TypeScript is 5.9.3; where its underlines and the type rows disagree, the rows win.
- **CSS imports:** `import './App.css'` shows no underline in the editor and no error in the type rows.
  With the options above, TypeScript 6.0.3 reports it (error 2882, run on Dec 26 2026), so the checker's type
  libraries get one declaration for `*.css` modules. Monaco's 5.9.3 hasn't been checked: the CSS ticket runs
  it first, gives Monaco's extra libraries the same declaration if it reports it too, and records whether it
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
  before the Run (the editor or the Run button), but only if the test sandbox still has it, or if nothing
  does because the sandbox that had it was removed.
- **"Where it was before the Run":** the page remembers the focused element when a Run starts, and keeps that
  first place until focus is actually handed back. Cmd+Enter while the tests hold focus starts a new Run
  without changing it, however many times it is pressed. Focus goes back when the last of those Runs ends in
  any way, a compile error, a load error or a sandbox that did not start included. If the user has moved
  focus somewhere themselves by then, nothing is handed back and the place is forgotten.
- **After "tests done" the test sandbox can't take focus.** For a `react-ts` problem:
  - **In an ordinary Run it is removed,** then focus is handed back, as above, and then the Preview starts.
  - **In a Debug Run it lives on** until the Run is discarded, so the page does three things in one step when
    "tests done" arrives, before the Preview starts:
    1. hands focus back, as above;
    2. sets the test sandbox's iframe to `display: none`, so nothing in it can be focused;
    3. from then on, gives focus straight back to the element that had it if the iframe still takes it, which
       only `window.focus()` can do.
  - Run on Dec 26 2026 (Chromium 161), on a sandbox that had held focus and on one that hadn't. With no lock,
    a late `focus()`, a dialog's `showModal()`, a label's click and `window.focus()` each took focus. Step 2
    alone stopped all but `window.focus()`; steps 2 and 3 together stopped all four, and typing kept reaching
    the page. `inert` or `visibility: hidden` on the iframe stopped none of them. A late `autofocus` took no
    focus even with no lock.
  - In a Debug Run, late timers, console output and uncaught errors still arrive. Animation frames, layout and
    observers stop in the test sandbox at that point; the preview still has them.
  - A `ts` problem's test sandbox can never take focus, so nothing changes for it.
- **Dropped input:** the test sandbox drops every trusted keyboard, pointer, mouse, wheel, touch, input,
  clipboard and drag event, with capture listeners on its window. Events from user-event are untrusted, so
  tests are unaffected. Cmd+Enter and Ctrl+Enter are passed to the page instead of dropped, so a Run can be
  restarted from the keyboard. Focus and blur events can't be filtered this way, because a script's
  `focus()` produces trusted ones.
- **The shield, ordinary Runs only:** from when the test sandbox takes focus until its tests end, it is
  cut off or it is stopped:
  - A transparent shield with a busy cursor covers the editor, because Monaco focuses itself in its own
    handler. The Preview pane needs none: no app is alive while the tests run, only the pane's own text.
  - Everywhere else, the Preview pane included, a capture `mousedown` listener on the page cancels the default
    without stopping the event. Focus doesn't move, but buttons and tabs (Run, Debug, the side-panel and
    bottom-panel tabs) still respond. Stop isn't on show: an ordinary Run has it only once the Preview is alive. Text selection in the side panel can't start meanwhile.
  - The 5 s cutoff caps how long this lasts. A Debug Run has no shield.
- **Focus left:** when the test sandbox's window gets a trusted `blur` between the plan and "tests done",
  the Run reports it. A notice sits above the rows in Test output. It never says what took the focus,
  because the sandbox only knows it left.
  - Ordinary Run: "Focus left the tests during "‹test name›". A test that checks focus or blur may have failed because of that. Press Run again and keep this window in front."
  - Debug Run: "Focus left the tests during "‹test name›". That is expected when you use DevTools. Tests that check focus or blur aren't reliable in a Debug Run."
  - With no test running at that moment, both say "during this Run" in place of the test name.
- **Tab hidden:** animation frames and observers stop in a hidden tab. When the tab is hidden between the plan
  and "tests done", or already is when the plan arrives, a notice sits in the same place, with the same rule
  for the test's name. If focus left too, both notices show, this one first. Wording approved by the human on
  Dec 26 2026:
  - Ordinary Run: "This tab was hidden or fully covered during "‹test name›". Animation frames and IntersectionObserver stop while it is, so a test that waits for them may have failed or been cut off. Press Run again and keep this tab in view."
  - Debug Run: "This tab was hidden or fully covered during "‹test name›". Animation frames and IntersectionObserver stop while it is, so a test that waits for them may have failed. Press Debug again and keep this tab in view."
- **The preview** forwards Cmd+Enter and Ctrl+Enter to the page, so Run works from inside it.

### Watchdog

- Pings begin at "preview started"; until then the start limit applies. The page pings the preview sandbox
  every second. With no answer for 3 s, counting only time while the
  tab is visible, the preview is removed and the runner emits "preview unresponsive".
- While the tab is hidden it counts nothing. When the tab is shown again, the count starts over. When the
  page's own one-second tick arrives more than 2 s late (the machine slept, or the tab was frozen), the
  count starts over too.
- In an ordinary Run the preview is the only sandbox alive, so nothing but the app itself can make it miss an answer.
- A Debug Run has no watchdog, so a breakpoint in the app can be held.
- The rule is the pure **watchdog** module. Its inputs are ticks with their time, answers, and visibility
  changes; its output is whether the preview has stopped responding.

### What the panels show

**Bottom panel**

- **Console** shows the Run's output as today, then a **Preview** group with the app's output, live.
  Preview uncaught errors, load errors and render errors appear there with frames, and count toward the
  Console label.
- **Test output** shows the runtime rows, then the type rows. The focus-left and tab-hidden notices sit above the rows.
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
- **Pressing Stop** discards the Run: every sandbox it has alive is removed at once, the test in progress becomes
  "stopped" and later ones "not run" (as feature 1 does for a Debug Run), the status reads "Stopped by
  you", and the Preview pane reads "Stopped. Press Run to see the preview."
- **The status names the sandbox it describes.** Feature 1's three texts that say "sandbox" now say
  "test sandbox", for every problem, and the mounted-pad tests that assert them change with them. An ordinary
  `react-ts` Run has no test sandbox left after "tests done", so it says "Tests finished". While
  a preview sandbox is alive in an ordinary Run, the status adds "· Preview live: press Stop to end it."
  "· checking types" goes before it while type rows are pending after "tests done".
- Debug sits beside Run in every row, as in feature 1.

| State | Run controls | Status text |
|---|---|---|
| Compiler preparing | "Preparing…", disabled | — |
| Compiler failed | disabled | as feature 1 |
| Ready, no Run yet | "Run" | — |
| Compiling, or running before the tests are done | "Run" (no preview is alive yet) | "Running…" |
| The code did not compile | "Run" | "Did not compile" |
| Tests done on a `ts` problem, or the file threw while loading on any; test sandbox alive | "Run" | "Test sandbox live: listening for late output" (was "Sandbox live: …") |
| Tests done on a `react-ts` problem; test sandbox removed | "Run"; "Stop" if the preview is alive | "Tests finished" (new; approved by the human on Dec 26 2026) |
| Test sandbox stopped at the cutoff while the file was still loading | "Run" (the preview never started) | "Stopped after 5 s: your file was still running or paused" (unchanged: it names no sandbox, and no preview exists) |
| Test sandbox stopped at the cutoff in any other case | "Run"; "Stop" if the preview is alive | "Test sandbox stopped after 5 s" (was "Sandbox stopped after 5 s") |
| The test sandbox did not start within the start limit | "Run" | "The test sandbox did not start. Press Run to try again." (was "The sandbox did not start. …") |
| A Debug Run with a sandbox alive | "Run" and "Stop" | "Debug Run: no cutoff. Press Stop to end it." (unchanged: Stop ends both) |
| Stopped by the user, in any Run | "Run" | "Stopped by you" |

For example, a `react-ts` Run whose tests are done reads "Tests finished · Preview live: press Stop to end
it.", and one whose test hung reads "Test sandbox stopped after 5 s · Preview live: press Stop to end it." A `ts` Run reads as before, with "test sandbox" in place
of "sandbox". Feature 1's "Stopped after 5 s: your file was still running or paused" names no sandbox
and stays.

**Preview pane states**

| State | The pane shows |
|---|---|
| Before the first Run, and after Reset | "Press Run to see the preview." |
| Waiting for the tests, from the moment Run or Debug is pressed until "preview starting" | "The preview starts when the tests finish." (approved by the human on Dec 26 2026). The last preview was removed as the Run started, so it is not shown. |
| Starting, from "preview starting" until "preview started", and after Reload | "Starting the preview…" |
| Running | the app |
| Not started, when the new preview never starts | why: "The preview didn't start: your files didn't compile." / "…threw while loading." / "…were stopped while loading." / "…the test sandbox did not start." Each ends "See Console." where Console has the detail. Nothing of the last preview comes back. |
| Preview did not start | "The preview did not start. Press Reload to try again." and Reload |
| Preview load error | "The preview didn't load: your app threw while loading.", the error's message, its file and line, and Reload. The sandbox stays alive, as after a render error. |
| Render error | an overlay with the error's message, its file and line, and Reload |
| Unresponsive | "The preview stopped responding." In an ordinary Run it adds "Use Debug to hold a breakpoint." Reload. |
| Stopped | "Stopped. Press Run to see the preview." |

A Reload button is present once the last Run's Preview has started or tried to ("preview starting"), until the next
Run. It is never there while the tests run, or when the Preview was not started: reloading would run the app
alongside the tests, or a file that can't load.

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
    case. Reserved names are refused: the hidden test's internal names and `pad:test`. So is a name with
    nothing, or only spaces, before its first dot (`..ts`, ` .ts`).
  - A `.ts` or `.tsx` name is also refused when another script file has the same name without its extension,
    ignoring case (`App.ts` beside `App.tsx`), because `./App` would match both and TypeScript picks `App.ts`.
    The same goes for a script whose name without its extension is another file's whole name (`App.css.ts`
    beside `App.css`).
  - Any name TypeScript reads as a declaration file is refused, `App.d.ts` and `App.d.css.ts` alike: it would
    give types with no code behind them.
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
- The repo has React 19.3.1, `@types/react` 19.3.4 and `@types/react-dom` 19.3.0.
- No other package is added: TypeScript 6.0.3, `tailwindcss` 4.3.5, React and their types are already installed.

### Config changes that need the human's approval

Each is made in the ticket that needs it, and asks first.

- **Vite:** a second sandbox runtime build (the React runtime) beside the plain one; the type checker's
  Worker; importing type libraries (`csstype` included) and Tailwind's stylesheets as text.
- **ESLint and TypeScript:** the patterns that keep starters out of lint and `tsc` (D3) move to the starter
  folders; reference and wrong-solution folders are checked as today's files are.
- **`package.json`:** the four dependencies above.
- **Vitest:** no change planned. If the suite-speed ticket proposes one, it asks then.

### Proposed `DECISIONS.md` entries

Drafts for the human to approve before they are committed, each in the first ticket that makes any of it true. D13 is
ticket 23's. D15 is ticket 43's: it removes the test sandbox at "tests done", which is D15's narrowing of D11, before
ticket 36 builds the Preview. Tickets 36, 37, 39 and 40 finish what D15 describes. Status proposed; dates are the day
each is committed.

**D14, D22 and D23** were settled by ticket 24 and are in `DECISIONS.md`. Their drafts are gone from here so there is
one copy. D25 corrects D14. It is ticket 49's.

**D15 — A Run starts two sandboxes from one compile: the tests, then the preview**
- **Decision:** each Run compiles once and starts a hidden test sandbox with the cutoff. When its tests finish ("tests done", or cut off after "loaded"), it starts a visible preview sandbox with no cutoff, kept alive by a watchdog that pauses while the tab is hidden. In an ordinary Run of a `react-ts` problem the test sandbox is removed first, so only one sandbox is alive at a time. The preview sandbox has D11's start limit too. D1 stands: a fresh iframe per sandbox.
  - A Debug Run turns off the cutoff and the watchdog. Its preview starts at "tests done", and its test sandbox stays alive until the Run is discarded (D12), so from then on the two share a thread. That is a recorded gap.
  - Narrows D11: a `react-ts` problem's ordinary Run ends its test sandbox at "tests done", not at the cutoff, and the preview has no cutoff in any Run. A `ts` problem is unchanged.
  - Changes D12: its "Only the Debug button starts one" now holds for the test sandbox only, since every Run's preview has no cutoff. Stop shows whenever a sandbox with no cutoff is alive (a Debug Run's test sandbox, or any Run's preview), not only in a Debug Run. A `ts` problem's ordinary Run still has no Stop.
- **Why:** a preview has to stay usable while the user clicks, and each test cleans up after itself, so what one sandbox leaves on screen is the last test's render, not the app. The two run one after the other because Chromium gives sandboxes that are on the page together one process: in ticket 24, while one looped for 2 s the other was silent for 2 s. An app in a loop would have frozen the tests while their cutoff counted.
- **Cost:** the Preview appears only after the tests, up to the 5 s cutoff later when one hangs. Late output from finished tests is lost on React problems. Each sandbox's process lingers about 10 s after removal; a preview stuck in a loop burns a core until the watchdog removes it and about 10 s after. Reload needs the last compile kept. The old sandbox must be removed before the new one is added, or the new one waits for the old one's loop.
- **Rejected alternative:** both at once, starting the preview at "loaded" (this entry's first draft, which wrongly counted two processes); one sandbox kept alive after the tests; a live preview that rebuilds as the user types (the user's call: code never runs half-typed). A separate process for each was not researched.
- **Revisit when:** later use shows slow starts, or a problem needs the preview and tests to share state.

**D16 — A problem has several files, and drafts are kept per file**
- **Decision:** a problem folder holds starter and reference folders under real file names, wrong solutions holding only the files they change, and a hidden test that imports user files by `./Name`. The manifest lists the files and names the entry file. Drafts move to one key per file, with the old single-file key migrated once. Temporary: a one-line re-export beside the hidden test, one for each user file it imports, lets the hidden test type-check until ticket 30 (`.scratch/pad-react-preview/issues/30-type-rows.md`) decides whether the type checker's core replaces it. Extends D2.
- **Why:** React problems are written as several files, and the content skill needs the format final before it writes one. Read-only files wait for feature 3.
- **Cost:** a draft-key migration now and probably another in feature 5; every problem's files list must match its folders, checked by a test.
- **Rejected alternative:** one file per problem until feature 3 (React problems would be written twice); one draft key per problem holding every file.
- **Revisit when:** feature 3 adds read-only files, feature 5 needs a fresh draft per re-solve, or ticket 30 decides how hidden tests and wrong solutions are type-checked.

**D17 — The sandbox policy allows inline styles**
- **Decision:** the Content Security Policy gains `style-src 'unsafe-inline'`. Everything else in D9 stays, and so does D23's `form-action 'none'`: no network, and `url()` loads in CSS stay blocked. Narrows D9.
- **Why:** CSS files and Tailwind's CSS reach the sandboxes as an inline stylesheet, which `default-src 'none'` blocks.
- **Cost:** user code can add inline styles freely, which is harmless in a sandbox with no network. Problems that need fonts or images can't have them.
- **Rejected alternative:** a stylesheet by URL (needs network); styles applied by script from a constructed stylesheet (more code, the same effect).
- **Revisit when:** a problem needs images, fonts or another loaded resource, or feature 3 changes the policy for the mock API (O2).

**D18 — Types are checked by the repo's TypeScript in a Worker**
- **Decision:** `typecheck` runs TypeScript 6.0.3 from the repo's own install in a Worker, through a small hand-written host. It checks the user's files and the hidden type test, never the hidden runtime test, under a 10 s limit. The compiler options are one list, shared by the Worker, Monaco and the content skill's machine check: strict, with unused locals and parameters allowed. Hidden files never reach Monaco.
- **Why:** it is the same compiler, with the same options, that the content skill's machine check uses, so the pad and the gate can't disagree, and the hidden type tests can't leak through the editor's autocomplete.
- **Cost:** about 9 MB of compiler script, loaded only for problems that check types; Monaco's TypeScript (5.9.3) may disagree with the rows on edge cases; type libraries, `csstype` included, are bundled as text and must follow the installed versions. `pnpm typecheck` is stricter than the pad about unused code, so a reference solution must pass both.
- **Rejected alternative:** Monaco's built-in TypeScript worker (a different version, and the hidden type test would sit in the editor's language service); `@typescript/vfs` (a new package for what a short host does).
- **Revisit when:** TypeScript or Monaco upgrades leave the two far apart, or the check's load time is felt.

**D19 — Tailwind's CSS is built in the page by the installed `tailwindcss`**
- **Decision:** for a problem that switches Tailwind on, the page pulls class names from the user's files and builds the CSS with `tailwindcss`'s `compile()` before either sandbox starts. The same CSS goes to both sandboxes.
- **Why:** styles exist before render, so they can't race the tests; nothing runs on `requestAnimationFrame`, which the fake clock fakes; no new package.
- **Cost:** the preview's Tailwind moves with the app's own, so upgrading one upgrades both; class names built at run time from pieces of strings aren't found (Tailwind's own rule).
- **Rejected alternative:** `@tailwindcss/browser` inside the sandbox: a new package, styles after render, and scheduling the clock can stall.
- **Revisit when:** `compile()` stops working in the page, or the app and the preview need different Tailwind versions.

**D20 — React problems use React Testing Library and user-event, in a second runtime**
- **Decision:** a React runtime with React's development build, RTL and user-event sits beside today's plain runtime, chosen by the problem's stack. Hidden tests reach them only through `pad:test`, with `render` in StrictMode and `user` wired to the clock when the problem requires it. The entry file mounts itself: in the preview, the runtime's `react-dom/client` wraps `createRoot` to report render errors.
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

**D25 — A sliver of the test sandbox is always drawn, so its frames never slow down**
- **Decision:** the test sandbox stays where D14 put it, behind the app and scaled to fit the window, but at opacity 0.01, not 0. The app leaves a line 1 px high uncovered along the window's top edge, so the browser really draws part of the sandbox. It needs both: with either one alone the frames stay slow. The test sandbox hides the scrollbar of every element that scrolls in it, its page included; the Preview keeps its normal ones. This corrects D14: "transparent" no longer holds, and nor does its claim that this placement passed everything. The rest of D14 stands, its fixed size, scale, immediate layout and focus rule included.
- **Why:** Chromium slows an iframe to one frame a second once more than three of its frames in a row were never drawn. In the pad, under D14, none ever was. On Dec 27 2026, a hidden test that changed the page each frame got 4 or 5 frames in 2 s at every window size tried, in Chromium and in Chrome, and 121 with the strip at opacity 0.01. On Dec 28, at 1280×800, the strip at opacity 0 gave 5, and so did opacity 0.01 with the sandbox fully covered. Ticket 24 asked for only two frames of a still page, with nothing covering the sandbox, so it missed this. One of its tests then failed now and then, when a sixth frame came after the 5 s cutoff.
- **Cost:** every screen a Run starts from has to leave the strip uncovered; a test in the mounted pad catches one that doesn't. The test page is on screen at 1% in that line. It relies on how Chromium decides that a frame was drawn, which no standard describes. Hidden tests never see a scrollbar, on the page or in a scrolling element, though the Preview and a user's own window may show one.
- **Rejected alternative:** the sandbox above the app at opacity 0.01 (also 121 frames, but it then covers the editor, and all of it is on screen at 1%); a longer cutoff (the frames would still come once a second, so tests would pass slowly or not at all); leaving the scrollbar (positions differ by 15 px between machines, and with a mouse or a trackpad).
- **Revisit when:** the 60-frame test fails after a Chromium upgrade, a screen can't leave the strip uncovered, or a problem needs to test a scrollbar.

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

*Placement (the sandbox check ticket), kept as runner tests so the result stays checked:*
- In the test sandbox, a made-up hidden test sees a focused element after `focus()`, a non-zero layout box
  at the fixed size, `requestAnimationFrame` firing with the clock off, and an `IntersectionObserver` entry
  after a real scroll, both with an explicit `root` and with none.
- The focus event from a script's `focus()` is trusted.
- **The window's size changes nothing:** the tests above run with the browser window at 1280×800, at
  1,182×800 and at one smaller than both (set with Vitest's `page.viewport`, as the layout tests do; the
  suite's default is 414×896). The layout box and the `IntersectionObserver` entries are the same at
  every size.
- **Every animation frame comes** (ticket 49): in the mounted pad, a made-up hidden test moves something in each of
  60 frames, far from the uncovered line, and finishes inside the cutoff.
- **No scrollbar in the test sandbox** (ticket 49): the test browser shows scrollbars, and the observer tests, one
  scrolling the page and one an element, still see the same positions.
- **No scrollbar on the pad's own page** (ticket 49), at the four window sizes. One would make the scale too large.

*Forms, kept as runner tests:*
- A plain DOM form's `submit` handler runs by click and by Enter in the test sandbox (ticket 24, the sandbox
  check). The Enter is a real key, so ticket 44 changes that half: once the test sandbox drops real keys, the test
  asserts that a real Enter there is dropped and submits nothing.
- A made-up React form's `onSubmit` fires by click and by Enter in the test sandbox, through user-event
  (ticket 34), and by real click and real Enter in the preview (ticket 36).
- A form the user doesn't cancel, pointed at a URL the test watches, sends no request, and the sandbox still
  answers afterwards from the same document, in the test sandbox (ticket 24) and the preview (ticket 36).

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
- An ordinary Run of MADE-UP-REACT-1 gives "tests done", then "preview starting", then "preview started", and never
  "stopped". There is never more than one sandbox on the page.
- A test that hangs after "loaded" gives "stopped", then "preview starting", and the Preview starts at once though
  the test's loop is still going.
- The last test leaves an unhandled rejection: "uncaught" arrives before "tests done".
- A Debug Run gives "preview starting" only at "tests done", with both sandboxes then alive, and a late log from the
  test sandbox still arrives. While a test waits, there is no preview event.
- The entry file's render reaches the preview: `main.tsx` logs a value, and "preview console" carries it.
- No entry file: the first file's default export renders, and one that throws gives "preview render error".
- `main.tsx` with its own `createRoot` call, with and without StrictMode: a throw on mount and a throw after a
  click each give exactly one "preview render error" and no "preview uncaught". An `onUncaughtError` the file
  passes still runs (it logs, and "preview console" carries it).
- `react-dom/client` resolves without being on the allowed imports; `react-dom` alone doesn't.
- A `main.tsx` that throws at its top level gives "preview load error" with that file and line, after every test
  has reported.
- A preview sandbox held back from starting (as feature 1's start tests do) gives "preview did not start"
  within a short injected start limit, in an ordinary Run and a Debug Run, and its later events are ignored.
- A `main.tsx` stuck at its top level gives "preview started", then "preview unresponsive".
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
- Stop and the next Run discard whichever sandboxes are alive; events from a discarded preview are ignored. The next Run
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
- MADE-UP-TYPES-1 with one `export` removed, and with one type renamed: the "Type tests did not load" row says
  "No export named X." against the user's file, and the block rows are not run.
- An unused variable and an unused parameter leave "Types check" passed.

*Focus and input (real input only):*
- A made-up test holds focus on an input while it waits on a real timer. Meanwhile the driver types real
  keys. The input's value is unchanged and the test passes.
- During that wait, real Cmd+Enter starts a new Run.
- After "tests done", a component whose late timers call `focus()`, `showModal()` and `window.focus()` leaves
  the page's focus where it was, in an ordinary Run and a Debug Run, and real typing keeps reaching the
  editor. The same component's late log arrives in the Debug Run only: an ordinary Run has removed the sandbox.
- With the sandbox's visibility stubbed to hidden during a test, the Run emits "tab hidden" once, with that
  test's name.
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
- A `react-ts` ordinary Run shows no Stop while its tests run and shows it from "preview started". The status then
  reads "Tests finished · Preview live: press Stop to end it.", or, when a test hung, "Test sandbox stopped after
  5 s · Preview live: press Stop to end it."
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
- Pressing Run with a preview showing: the pane shows "The preview starts when the tests finish." and no longer
  holds the last app; if the new Run doesn't compile, it shows the reason and the last app doesn't come back.
- The render-error overlay with Reload.
- A preview load error shows its text, the file and line, and Reload; the bottom panel doesn't switch tabs.
- A preview that did not start shows its text, and Reload starts it.
- The unresponsive message, with "Use Debug…" in an ordinary Run.
- Stop's message.
- Reload restarts the app. There is no Reload while the tests run.
- After a real click into the Preview, real Cmd+Enter starts a Run.
- The preview can't take focus on mount: a made-up app with `autoFocus` leaves the editor focused after Run.

*Focus during a Run (real input only):*
- Focus returns to the editor after a Run started with Cmd+Enter from the editor, and to the Run button
  after one started by clicking it.
- Cmd+Enter pressed twice while the tests hold focus: when the last Run ends, focus is back in the editor. The
  same holds when that last Run doesn't compile.
- During an ordinary Run's tests:
  - a real click on the editor leaves the editor unfocused and its text unchanged;
  - a real click on the Preview pane, which holds no app yet, leaves the tests' focus alone;
  - the shield's computed cursor over the editor is the busy one;
  - a real click on Run starts a new Run;
  - a real click on a bottom-panel tab switches it;
  - a real drag in the side panel selects no text.
- During a Debug Run, a real click on the editor focuses it, and the Debug notice shows the test's name.
- During a Debug Run's tests, a real click on Stop ends the Run: the test in progress reads "stopped", the status
  "Stopped by you", and the pane "Stopped. Press Run to see the preview." No Preview starts.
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
  - a type not exported, a misnamed one, a missing default and an empty user file each give the missing-export
    words against the user's file, and a re-exported type counts as exported;
  - an unused local and an unused parameter pass, and an implicit `any` fails;
  - React's `style` prop is checked, which needs `csstype`;
  - every option Monaco is given has the same value as in the type check options;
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
  - `..ts` and ` .ts` are refused: nothing, or only spaces, before the first dot;
  - `App.ts` beside `App.tsx`, the reverse, and `app.ts` are refused, and `App.css` beside `App.tsx` is not;
  - `App.css.ts` beside `App.css`, and the reverse, are refused;
  - `Name.d.ts`, `App.d.ts` and `App.d.css.ts` are refused;
  - what a relative import may name, with and without an extension, and that its case must match, with
    "Did you mean App.tsx?" when only the case differs.
- **Draft migration:**
  - an old key with no new keys moves;
  - existing new keys win;
  - no old key does nothing;
  - the old key is removed only after the copy is saved.
- **Run view:**
  - type rows after runtime rows, and "checking…" until they arrive;
  - "Types not checked: took longer than 10 s";
  - the Preview group and its cap notice;
  - both focus-left wordings and both tab-hidden wordings, with a test name and with "during this Run", and
    the order when both show;
  - tab-label summaries;
  - type rows counted in "N of M passed" and the label once they arrive, with "· checking types" and
    "· checking" before, and "Types not checked" counted as not passed;
  - the tab-switching rule;
  - every row of the status table, and when Stop shows: never for a `ts` ordinary Run, from "preview
    started" and never before in a `react-ts` one, throughout a Debug Run;
  - every Preview pane state from its events, "The preview starts when the tests finish." from the moment Run is
    pressed included, and when Reload shows.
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
- **Hiding the tab mid-Run:** in a Run whose test waits on `frames(n)`, switch to another browser tab and come
  back. The tab-hidden notice names the test, in an ordinary Run and in a Debug Run.
- **DevTools in a Debug Run:** pause at a breakpoint in the preview past 3 s, and it stays. Click into
  DevTools during a test, and the Debug notice shows.
- **Paste, drag and wheel into the test sandbox during a Run** change nothing. The suite's real keyboard
  covers typing. Paste needs a system clipboard, and drag and wheel into a hidden frame aren't reliably
  driven.
- **Clicks into the test sandbox itself** can't happen: it is in view but ignores the pointer, so a click goes
  through to the pad. Ticket 24 keeps a mounted-pad test of that. The pointer listeners stay as a defence.
- **Whether the test sandbox can be seen** (ticket 49): during a Debug Run whose test shows a large, bright, moving
  box, look along the window's top edge and everywhere else, over dark and light parts of the pad. Nothing should
  show, flicker or change colour.
- **Touch** can't happen on this machine. The touch listeners are a defence only, with no test and no
  hand check.
- **The made-up route is absent from a production build:** build it and confirm `/made-up` is the
  not-found screen.

**Limits and rules.**

- The suite-time budget (`CLAUDE.md`, "Suite time"; D22) replaces "stop past about 30 seconds" in every ticket
  of this feature:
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
| Q4 | Fixed size; placement proven by running it, at several window sizes | 1 (placement tests, at three window sizes, with and without a `root`) |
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
| Q17, Q34 | Focus taken only when a test focuses something; handback, dropped input, preview can't take focus, Cmd+Enter in preview | 1, 2 (real input, a `ts` Run takes no focus), H (paste, drag, wheel) |
| Q18 | The Preview starts after the tests finish; 20-Runs measurement | 1 (order of events, one sandbox at a time, a hung test, a stuck file never starts the preview), 2 (pane text); measurement recorded in the sandbox check ticket and D14, not a test |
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
| RT1 | Forms submit in both sandboxes; an uncancelled form sends nothing | 1 |
| RT2 | `main.tsx` calls `createRoot` itself; the wrapper reports render errors | 1 |
| RT3 | Third placement, observer with no `root`; tab-hidden notice | 1, 3 (wordings), H (hiding the tab) |
| RT4 | Preview load error, preview did not start, start limit, pings from "preview started" | 1, 2 |
| RT5 | A missing type export is named | 1, 3 (checker core) |
| RT6 | One list of type check options; unused code passes; `csstype` | 1, 3 (checker core) |
| RT7 | Names that differ only by script extension, and `.d.ts`, refused | 3 (file rules) |
| RT8 | No focus after "tests done"; the first remembered place is kept | 1, 2 (real input) |

**Covered only by a hand check:**
- the ordinary-Run focus-left notice from switching apps;
- the tab-hidden notice from really hiding the tab;
- a breakpoint held in the preview with DevTools;
- paste, drag and wheel during a Run;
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
- Hiding or fully covering the tab mid-Run stops animation frames and observers in any Run; the notice says so.
- **Late output from finished tests is lost on a `react-ts` problem's ordinary Run,** because its test sandbox is
  removed at "tests done". A `ts` problem's still arrives until the cutoff.
- In a Debug Run, after "tests done", a late animation frame or observer in the test sandbox never fires; late
  timers do.
- **In a Debug Run, after "tests done", the test sandbox and the Preview share one thread.** A loop or a breakpoint
  in either freezes the other, and there is no cutoff or watchdog to end it. A Preview made while a late timer of
  the tests loops or is paused may reach its start limit, and Reload can't free an app that is looping, because the
  test sandbox keeps the process alive. Stop, then Debug, clears all of these.
- Monaco's underlines (TypeScript 5.9.3) may rarely disagree with the type rows (6.0.3); the rows win.
- **A user's file that reads a name through another file's empty re-export fails when it runs.** `b.ts` has
  `export { x } from './c'`, `c.ts` has no `x`, and `a.ts` imports `x` from `./b` and calls it. esbuild
  can't tell `x` from a type, so it compiles, and the call throws a `ReferenceError` that names `x2`,
  esbuild's name for it. The missing-export rule catches the same re-export when the hidden test is the
  one that imports the name (ticket 27).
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
- "Start limit" covers the preview sandbox as well as the test sandbox.
- "Preview" keeps its name.

**Other docs**

- `docs/product.md` already moves editable multi-file into feature 2 (this PR).
- `docs/question-bank.md` §0.1 gains the new manifest fields in the ticket that adds them, and its
  "Reserved fields" line about starter files changes to match.

**Order.** The tickets are 24 to 49 in `issues/`; numbers continue from feature 1's. Each names what blocks it.
Nothing is marked to cut. They are built in number order, with three exceptions:

- **Ticket 24, the sandbox check, comes first,** before ticket 23 (menu and routes). It is the one ticket that
  can change the plan. Ticket 23 comes second.
- **Ticket 43 (the tests hand focus back) comes soon after ticket 34** (React in the test sandbox), and before ticket
  36 (the Preview). Until it lands, every React Run whose tests focus something leaves focus in the hidden sandbox.
  It also removes the test sandbox at "tests done", which ticket 36 builds on.
- **Ticket 49 (draw the test sandbox for real) comes before ticket 28.** It corrects the placement ticket 24 chose, which
  tickets 34 and 42 build on.

If something can't fit, it is raised at the Dec 31 checkpoint, not cut in the spec.
