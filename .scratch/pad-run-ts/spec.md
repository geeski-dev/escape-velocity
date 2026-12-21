# Spec: `pad-run-ts` — the pad runs TypeScript against hidden tests

Status: ready-for-agent

Feature 1 of v0 in `docs/product.md`. Decided in the grill of Dec 19 2026. Terms follow `GLOSSARY.md`.

## Problem Statement

The user wants to practise coding-interview problems in conditions close to a real interview pad, on their
own machine. Today the repo is an untouched Vite starter page. There is nowhere to open a problem, write
TypeScript, run it, read what it printed, or learn which requirements the code meets.

## Solution

The app opens straight into the pad with the seed problem JSU-1 (debounce with cancel and flush). The user
reads the problem, writes TypeScript in a Monaco editor, and presses Run. The runner compiles the code in
the page, executes it with JSU-1's hidden tests in a sandbox, and reports back. The console shows what the
code printed. The tests panel shows each hidden test's name, its result and, when it fails, what was
observed. The hidden test source is never shown.

The pad keeps the user's draft in the browser, so a reload loses nothing.

## User Stories

"The user" is the person practising. "The maintainer" is the same person reviewing and extending the app.

**Opening the problem**

1. As the user, I want the app to open straight into the pad with JSU-1, so that I can start a rep without choosing anything.
2. As the user, I want to see the problem's ID, title, difficulty, Target and Window, so that I know what I am attempting and roughly how long it should take.
3. As the user, I want to see the prompt, the contract and the Core requirements, so that I know exactly what the hidden tests will hold me to.
4. As the user, I want tags, traps, stretch items, warmups and "seen at" kept out of the pad, so that the pad doesn't hand me hints.
5. As the user, I want inline code in the problem text shown as code, so that names like `cancel()` are easy to read.
6. As the user, I want the editor to open with the starter, which holds only the contract's exported signature and an empty body, so that the design is mine to write.
7. As the user, I want the contract's signature exactly as an interviewer would give it, `any` included, so that practice matches the real thing.

**Writing code**

8. As the user, I want a Monaco editor with TypeScript highlighting, so that writing code feels like a real pad.
9. As the user, I want strict TypeScript errors underlined as I type, so that I see type mistakes early.
10. As the user, I want type errors never to block Run, so that I can run unfinished code.
11. As the user, I want the editor's built-in TypeScript suggestions and hover information left on, so that this feature behaves like an ordinary editor until interview mode exists.
12. As the user, I want the editor to have the widest column, so that the code has the most room.
13. As the user, I want the editor to work with no network connection, so that the app runs on one machine with nothing fetched from a CDN.

**Keeping my draft**

14. As the user, I want my draft saved on every edit, so that a reload or a crash doesn't lose my work.
15. As the user, I want the draft restored when I come back, so that I continue where I stopped.
16. As the user, I want drafts keyed by problem ID, so that later problems don't overwrite this one.
17. As the user, I want a "Reset to starter" control that asks me to confirm inside the page, so that I can start over without wiping my work by accident.
18. As the user, I want the pad to keep working if the browser refuses to store the draft, so that a storage problem never stops a rep.

**Running**

19. As the user, I want one Run button that runs my code and the hidden tests together, so that a Run is a single action.
20. As the user, I want Cmd+Enter or Ctrl+Enter to do the same as the Run button, so that I can run without leaving the keyboard.
21. As the user, I want Run to read "Preparing…" and be disabled until the compiler is ready, so that I know why I can't run yet.
22. As the user, I want to be told if the compiler fails to load, so that I know to reload instead of waiting.
23. As the user, I want pressing Run during a Run to discard the old one and start again, so that I never wait on a stale or stuck Run.
24. As the user, I want every Run to start from a fresh sandbox, so that one Run can never affect the next.
25. As the user, I want a Run to take well under a second in the normal case, so that I can run as often as I like.

**Compile errors and broken files**

26. As the user, I want a syntax error reported in the console with file, line and column, so that I can find it.
27. As the user, I want the tests panel to say the tests did not run when my code doesn't compile, so that I don't mistake an old result for a new one.
28. As the user, I want an import of any package outside the problem's allowed list to fail at compile time with a message naming the package, so that I learn immediately that the problem doesn't provide it.
29. As the user, I want a missing or renamed `debounce` export reported as a compile error, so that I know the contract is broken.
30. As the user, I want an error thrown while my file loads shown in the console, with the tests panel saying the tests did not run, so that I can tell a crash from a failed test.

**Tests panel**

31. As the user, I want the tests panel to show a "Run to see results" hint before my first Run, so that an empty panel isn't confusing.
32. As the user, I want each hidden test listed by name with passed or failed, in a fixed order, so that I can see which behaviours work.
33. As the user, I want a "5 of 8 passed" summary, so that I can see progress at a glance.
34. As the user, I want a failed test to show a message that states what was observed, never the cause or the fix, so that the diagnosis stays my job.
35. As the user, I want the raw expected and actual values shown as a second, quieter line, so that I have the numbers when I want them.
36. As the user, I want a test that fails because my code threw to show the error's name and message, so that I can tell a crash from a wrong result.
37. As the user, I want all tests to run even after one fails, so that one bug doesn't hide the others.
38. As the user, I want never to see the source of a hidden test anywhere in the pad, so that the tests stay hidden.
39. As the user, I want time inside tests to be faked, so that a debounce test with a long wait still finishes instantly.

**Console**

40. As the user, I want `console.log`, `info`, `warn`, `error` and `debug` output shown in the console, visibly distinguished by level, so that I can debug by printing.
41. As the user, I want objects and arrays printed expanded and readable, following Node's conventions, so that output looks like the terminal I know.
42. As the user, I want every log also sent to the browser's real console, so that DevTools shows live objects I can expand.
43. As the user, I want the console cleared at the start of every Run, so that everything I see belongs to this Run.
44. As the user, I want a Clear button, so that I can empty the console between Runs.
45. As the user, I want logs made during a test grouped under that test's name, so that I can tell which test produced them.
46. As the user, I want logs made outside any test, from my top-level scratch code or from late timers, shown ungrouped and never attached to the nearest test, so that grouping never misleads me.
47. As the user, I want output capped at 1,000 entries per Run with a visible notice, so that a log inside a loop can't freeze the page and I know output was cut.
48. As the user, I want a value the console can't format never to break the console, so that one odd value doesn't hide the rest of my output.

**Late output and the time limit**

49. As the user, I want the sandbox kept alive after the tests report, so that output from my own real timers still arrives.
50. As the user, I want the sandbox stopped 5 seconds after it starts, so that an infinite loop can't run forever.
51. As the user, I want to see whether the sandbox is still live or has been stopped, so that missing late output is never a mystery.
52. As the user, I want an infinite loop in my code to leave the page responsive, so that I can fix it and run again.
53. As the user, I want the test that was running at the time limit labelled "timed out" and the remaining tests "not run", so that I know where it stuck.
54. As the user, I want a clear message when the time limit is reached before any test starts, so that I know my file never finished loading.

**Errors with line numbers**

55. As the user, I want a runtime error to show every stack frame that is in my file, in order, as file, line and column, so that I can go to the line.
56. As the user, I want frames from the hidden test and from the runner hidden, so that I never see positions in code I can't read.
57. As the user, I want uncaught errors from timer callbacks and unhandled promise rejections caught and shown with the same mapped frames, so that asynchronous mistakes are as easy to find as synchronous ones.

**Safety**

58. As the user, I want my code unable to reach the network, so that a Run can't call anything outside the page.
59. As the user, I want my code unable to read or change the app's page or its saved data, so that a mistake in a solution can't damage my draft.

**Maintaining the app**

60. As the maintainer, I want JSU-1 held in one folder of real files with a typed manifest, so that adding the next problem is a matter of adding a folder.
61. As the maintainer, I want the project's own checks to fail if the reference solution stops passing the hidden tests, so that a broken test is caught before I practise against it.
62. As the maintainer, I want every hidden test proven able to fail by at least one wrong solution, so that no test passes vacuously.
63. As the maintainer, I want a check that the starter's signature matches the manifest's contract, so that the two can't drift while the starter is outside type-checking.
64. As the maintainer, I want the runner tested in a real browser on every commit, so that sandbox behaviour is never assumed.
65. As the maintainer, I want the time limit injectable, so that the infinite-loop test doesn't add 5 seconds to every commit.
66. As the maintainer, I want colours and fonts to come only from named theme tokens, so that the later theme changes one file.

## Implementation Decisions

### Modules

Pure logic lives in modules with no I/O. I/O stays at the edges: the compiler, the iframe and browser storage.

| Module | Kind | Responsibility |
|---|---|---|
| **Problems** | data | The manifest type and JSU-1's folder. |
| **Runner** | deep module, I/O inside | One interface that takes the user's code and a problem, and emits events. Hides the compiler, the sandbox host, the sandbox runtime and stack mapping. |
| **Run view** | pure | Turns the runner's events into what the console and tests panel display. |
| **Console entry text** | pure | Turns one console call's arguments into the text of an entry, as Node would print them. A thin layer over `node-inspect-extracted`. Runs inside the sandbox; tested in Node. |
| **Draft store** | I/O edge | Reads, writes and removes a draft by problem ID. |
| **Pad** | UI | Problem panel, editor, Run control and status, tests panel, console. |

### Problem data

- Each problem is a folder in a problems area inside the app's source. JSU-1's folder holds a manifest, the starter, the hidden test, a reference solution and the wrong solutions.
- The manifest is a TypeScript module checked by the compiler. No Zod in this feature.
- Manifest fields:

| Field | Type | JSU-1 |
|---|---|---|
| id | string | `JSU-1` |
| title | string | Debounce with cancel and flush |
| type, format, stack | the bank's enumerations | `practical`, `js`, `ts` |
| difficulty | 1 to 5 | 2 |
| target, window | minutes, whole numbers | 20, 30 |
| prompt | string | moved from the bank entry |
| contract | string | the bank entry's signature, moved verbatim |
| core | list of strings | the bank entry's three Core lines, moved |
| requires | list of capability codes | `clock` |
| allowed imports | list of package names | empty |

- The manifest carries everything the problem panel shows. Once JSU-1 is implemented, the manifest is the only home for the text it carries. That text is cut from the bank entry, which keeps the ID and title, a pointer to the manifest, and the design notes the pad never shows (design bar, traps, stretch, redirects, warmups, "seen at"). As problems are built, the bank becomes a table of contents that points to each manifest.
- Prompt and Core strings may contain backtick code spans. A small helper renders them as inline code. No markdown library.
- The app bundle includes the manifest, the starter and the hidden test. The reference solution and wrong solutions are imported only by tests.
- The starter is the contract's exported signature with an empty body and no return type. It contains no lint-disable comments.
- The starter is treated as text: excluded from ESLint and from `tsc`. Everything else in a problem folder is linted and type-checked like app code, with one exemption: `no-explicit-any` is off for the problems area only.

### JSU-1's hidden tests

Eight tests, in this order. Nothing beyond JSU-1's Core is tested: return values, `wait: 0` and a multi-call burst with both edges on are untested.

1. Trailing: fires once, `wait` ms after the last call of a burst.
2. Trailing: uses the latest arguments.
3. Trailing: keeps `this`.
4. Leading: fires on the first call of each burst, and not again inside it. Sets `trailing: false` explicitly.
5. Leading and trailing: a single call fires once.
6. `cancel()` drops the pending call.
7. `flush()` runs the pending call now, and it doesn't fire again later.
8. `flush()` does nothing when nothing is pending.

- Test names are unique within a problem.
- Every assertion carries a message written for the user. A message states what was observed (for example "fired before the wait elapsed"). It never states the cause or the fix.

### The test API given to hidden tests

- `test(name, fn)`: registers a test. `fn` may be synchronous or return a promise. No `describe`, no hooks.
- `expect`: chai's `expect`.
- `clock`: the fake clock, from `@sinonjs/fake-timers`. Available only when the manifest's `requires` lists `clock`.
- Hidden tests import the test API by a fixed module name. It is a real typed module in the app's source, so hidden tests type-check; the compiler maps that name to the sandbox runtime.
- The hidden test imports the user's code as a sibling file. In the repo that sibling is the reference solution, which is what makes the hidden test type-check.

### Runner interface

- **Prepare.** Starts the compiler on page load. Reports one of: preparing, ready, failed (with the error text).
- **Run.** Takes the user's code, the problem's hidden test, its `requires`, its allowed imports, and a time limit. Emits events to a listener. Returns a handle that discards the Run.
- The time limit is one named constant, 5,000 ms by default, and can be passed in.
- Starting a Run discards any earlier Run: its sandbox is removed and its events are ignored from then on.

Events, in the order a normal Run emits them:

| Event | Carries | When |
|---|---|---|
| compile error | list of: file, line, column, text | Compilation failed. No sandbox is created. The Run ends. |
| started | nothing | The sandbox exists and the time limit is counting. |
| console | level, text, test name or none | The user's code logged. |
| load error | error | The user's file threw while loading. No tests run. |
| plan | ordered list of test names | Tests are registered, before any runs. |
| test | name, passed or failed, message, detail, error | One test finished. |
| uncaught | error, test name or none | An uncaught error or unhandled rejection outside a test's own result. |
| output capped | nothing | The console cap was reached. Sent once. |
| tests done | nothing | Every test has reported. The sandbox stays alive. |
| stopped | nothing | The time limit removed the sandbox. |

An **error** carries a name, a message and a list of frames. A frame is a file name, line and column in the user's file. Frames are empty until the line-numbers slice lands.

### Compiler

- esbuild-wasm runs in the page and bundles the user's file with the hidden test into one script. Compile errors come back with file, line and column.
- The user's file is named `solution.ts` in every message the user sees.
- Imports are resolved from an in-memory set of files. A package import is allowed only if it is the test API (hidden test only) or is on the manifest's allowed list. Anything else is a compile error whose text names the package.
- A missing `debounce` export is a compile error, because the hidden test imports it by name.
- The compiler also produces a source map for the line-numbers slice.

### Sandbox

- Each Run creates a fresh iframe with `sandbox="allow-scripts"` and no `allow-same-origin`. It is not visible.
- The sandbox runtime (test API, chai, fake-timers, console capture, error hooks) is bundled ahead of time into a string and inlined into the iframe's `srcdoc`. The iframe fetches nothing. One build step produces that string for the app and for both test projects.
- The sandbox carries this Content Security Policy: `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`. Both script allowances are part of the design: the runtime is inlined, and compiled code arrives by message and is evaluated. This is the baseline.
- **The sandbox and the policy are never loosened to make something pass.** If the policy breaks the runner in a way the spike didn't foresee, work stops, the human is told, and the policy is deferred to feature 3.
- The page accepts a message only if it comes from the current Run's iframe and carries the current Run's identifier. Everything else is ignored.
- The time limit counts from the "started" event, on the page's real clock. When it expires the page removes the iframe and emits "stopped".

### Inside a Run

- The user's file is evaluated once per Run. This is a recorded deviation from question bank §0.5 ("fresh module instance per test"). **Revisit when** the first problem with module-level state is implemented.
- Tests run in registration order. Every test runs even if earlier ones fail.
- When the manifest requires `clock`, the runner installs a fresh fake clock before each test and removes it after, whether the test passed, failed or threw. It uses fake-timers' default set of faked functions. Outside tests the real clock applies, so the user's own top-level timers run in real time.
- A failed assertion produces: message (the assertion's own message) and detail (chai's generated text, for example "expected 1 to equal 0").
- A test that fails because code threw produces: message (the error's name and message), no detail, and the error.
- A value thrown that is not an error object is reported by its formatted text, with no frames.
- After "tests done" the sandbox stays alive until the next Run or the time limit, so late output still arrives.

### What the panels show

Run control and status:

| State | Run control | Status text |
|---|---|---|
| Compiler preparing | "Preparing…", disabled | — |
| Compiler failed | disabled | "Compiler failed to load", with the error text and a prompt to reload |
| Ready, no Run yet | "Run" | — |
| Compiling or running | "Run" (pressing restarts) | "Running…" |
| Tests done, sandbox alive | "Run" | "Sandbox live: listening for late output" |
| Stopped by the time limit | "Run" | "Sandbox stopped after 5 s" |

Tests panel:

| Situation | Tests panel shows |
|---|---|
| Before the first Run | "Run to see results" |
| Compile error | "Tests did not run: your code did not compile." |
| Load error | "Tests did not run: your file threw an error while loading." |
| Stopped before any plan arrived | "Tests did not run: the time limit was reached while your file was loading." |
| Plan arrived | A flat list in plan order with a summary, "N of M passed" |
| Stopped mid-tests | The first test without a result is "timed out"; later ones are "not run" |

- Test labels are exactly: passed, failed, timed out, not run.
- A failed test shows its message, then the detail as a secondary line when there is one, then frames when there are any.
- Pressing Run clears the previous results and the console at once.

Console:

- Captured levels: `log`, `info`, `warn`, `error`, `debug`. `console.dir`, `console.table` and `console.trace` are shown as `log` entries of their arguments. Other console methods reach DevTools only.
- Every call is also passed to the sandbox's real console with its original arguments.
- An entry's text is what Node's `console.log` would print for the same arguments (see "Console entry text" below).
- Entries logged during a test appear under a heading with that test's name; the heading appears only if the test logged. Entries logged before the tests or after "tests done" are ungrouped.
- Compile errors, load errors and uncaught errors appear in the console as error entries. A compile error shows file, line and column.
- The cap is 1,000 entries per Run, enforced inside the sandbox. At the cap the sandbox stops sending and the console shows one notice that output was cut and DevTools has the rest. A single entry longer than 10,000 characters is cut with a visible marker.
- The Clear button empties the console and leaves the tests panel alone.

### Console entry text

- Formatting is done by `node-inspect-extracted`, a port of Node's own `util` formatting for the web. It is bundled into the sandbox runtime and lands in the console slice. There is no hand-written formatter.
- **Rule: an entry's text equals what Node's `util.format` returns for the same arguments.** The package's `format` function is used with its default options. That covers line wrapping, the column grouping Node applies to arrays of more than six items, the two-level depth limit, quoting of nested strings, and format specifiers such as `%s` and `%d`.
- Three exceptions to the rule:
  - An Error passed directly to a console method is shown as its name and message, plus its frames in the user's file once the line-numbers slice lands. Its raw stack text is never shown, because it holds positions in the compiled script.
  - A single entry longer than 10,000 characters is cut (see Console above).
  - If formatting a value throws, the entry falls back to `String(value)`, and to a fixed placeholder if that throws too. The console never throws.
- Known limits of the package, from its README: a Promise always prints as pending; WeakMap and WeakSet contents and Map and Set iterator state are not shown; `arguments` objects are not treated specially. The README doesn't name the Node version its code was taken from, so a difference from the local Node is possible.
- **Until this slice lands**, the console prints strings and numbers as they are and other values as JSON. It must never throw: any value JSON can't handle (circular references, bigint, `undefined`, functions) falls back to `String(value)`.

### Stack frames

- Lands in the line-numbers slice. Until then errors show name and message only.
- The page maps positions in the compiled script back to the user's file with the compiler's source map, using `@jridgewell/trace-mapping`.
- Every frame in the user's file is shown, in stack order, as `solution.ts:line:column`. Frames in the hidden test and the runner are dropped.
- Applies to: load errors, errors thrown inside a test, uncaught errors from timer callbacks, and unhandled promise rejections.
- A failed assertion shows no frames.
- Only Chromium's stack format is parsed.

### Pad

- The app opens directly into the pad with JSU-1. No router and no problem picker. The Vite starter page, its styles and its assets are removed.
- Three fixed columns: problem panel, editor, and a right column with the tests panel above the console. No draggable splitters.
- **The layout holds up at about 1,000 px wide**, because the user keeps Chrome DevTools open beside the pad. At 1,000 px: all three columns are visible, the page has no horizontal scrollbar, and the editor is still the widest column.
- Widths: the problem panel is about 22% with a 220 px minimum, the right column about 30% with a 280 px minimum, and the editor takes the rest (about 480 px at 1,000 px wide). Text in the problem panel, tests panel and console wraps. The editor scrolls sideways for long lines, and its minimap is off to save width.
- Below about 1,000 px the layout is not designed. No other responsive work.
- The problem panel shows ID, title, difficulty, Target, Window, prompt, contract and Core. It reads all of them from the manifest, never from the bank, and shows nothing else.
- Monaco comes from the `monaco-editor` package bundled into the app, with its workers wired for Vite. Nothing loads from a CDN.
- Editor settings: one file labelled `solution.ts`, TypeScript with strict checking, Monaco's built-in `vs-dark` theme, suggestions and hover on, minimap off.
- Cmd+Enter and Ctrl+Enter start a Run from the editor and from anywhere else in the pad.
- The draft is written to `localStorage` on every edit, under one key per problem ID. On load the pad shows the saved draft if one exists, including an empty one, and the starter otherwise.
- "Reset to starter" asks for confirmation inside the page (no browser dialog). On confirm it puts the starter in the editor and removes the saved draft.
- If storage is unavailable or full, the pad keeps working and shows a small notice that the draft isn't being saved.
- Test results and console output are not kept across a reload.

### Styling

- The app's UI is built with Tailwind 4 through its Vite plugin.
- Tokens live in one CSS theme file with exactly these names: `surface`, `panel`, `border`, `text`, `muted`, `accent`, `pass`, `fail`, `warn`, `font-ui`, `font-code`.
- **The values are in `docs/design-tokens.md`.** The theme file copies them from there; that doc is the source of truth for the values.
- The nine colour tokens become Tailwind `--color-*` theme variables and the two font tokens `--font-*` variables. Those are Tailwind 4's namespaces for colour and font utilities.
- Components take colour and font from these tokens only. No raw colour values in components.
- Only the eleven values are used. The doc's notes on headings, frame shape and the Ascension palette are not part of this feature.
- No font files and no CDN fonts in this feature. The browser falls back to the system fonts later in each stack, as the tokens doc says; font files belong to `base-theme` (feature 7).
- Matching Monaco's theme to the tokens also belongs to `base-theme`.

### Dependencies

Proposed under the dependency rule. The human runs each install. Each ticket that needs new packages opens with the exact command. Versions are the registry's on Dec 19 2026.

| Package | Version | Why | Alternative considered | First needed |
|---|---|---|---|---|
| `tailwindcss`, `@tailwindcss/vite` | 4.3.5 | App UI and theme tokens | Plain CSS | Slice 1a |
| `esbuild-wasm` | 0.28.2 | Compiles and bundles TypeScript in the page | `sucrase`: smaller, no bundling | Slice 1a |
| `@vitest/browser-playwright`, `playwright` | 5.1.2, 1.66.1 | Runner tests in real Chromium | jsdom: no real sandboxed iframe | Slice 1a |
| `chai`, `@types/chai` | 6.3.0, 5.2.3 | `expect` for hidden tests | Hand-written assertions | Slice 2 |
| `@sinonjs/fake-timers` | 15.5.0 | The `clock` capability | Hand-written fake timers | Slice 2 |
| `@monaco-editor/react`, `monaco-editor` | 4.7.0, 0.58.0 | The editor, bundled locally | Monaco's own API with no wrapper | Slice 3 |
| `node-inspect-extracted` | 3.3.6 | Console output that matches Node's, including arrays of more than six items | A hand-written formatter: it would differ from Node wherever Node wraps a value | Slice 4 |
| `@jridgewell/trace-mapping` | 0.3.31 | Maps stack frames to the user's lines | About 60 hand-written lines | Slice 5 |

- `@vitest/browser-playwright` must match the installed Vitest exactly (5.1.2).
- Playwright needs a one-time Chromium download, which the human runs.
- `node-inspect-extracted` has no dependencies of its own, is MIT-licensed, ships its own types and exports `inspect`, `format` and `formatWithOptions` (from its registry entry and README).
- chai 6.3.0 ships no types and no `@types/chai` 6.x exists. Vitest 5.1.2 declares this same pair. The changelog was not compared line by line; the type-checked hidden test and the Chromium run are the check.

### Config changes that need the human's approval

Each is made in the ticket that needs it and asks first.

- ESLint: `no-explicit-any` off for the problems area; starters ignored.
- TypeScript: starters excluded from `tsc`.
- Vitest: a new config with two projects.
- Vite: the Tailwind plugin and the sandbox-runtime build step.
- `package.json`: the dependencies above.

### Proposed `DECISIONS.md` entries

Drafts for the human to approve before they are committed. Dates are 2026-12-19, status proposed.

**D1 — The runner compiles in the page and runs in a fresh sandboxed iframe**
- **Decision:** esbuild-wasm bundles the user's file with the hidden test in the page. Each Run uses a new iframe (`sandbox="allow-scripts"`) with the runtime inlined and a no-network Content Security Policy. Results return by `postMessage`.
- **Why:** proven by the runner spike. No server is needed in v0, and an infinite loop or a crash can't harm the page.
- **Cost:** a 14 MB wasm download on first load; the runtime is re-parsed every Run; user code shares a realm with the test runner, so a pass can be forged (open decision O11).
- **Rejected alternative:** running code on a local server (no server exists in v0); `sucrase` (no bundling); an iframe served by Vite (needs an open CORS setting).
- **Revisit when:** a pass must be trustworthy, or a problem needs real Node APIs.

**D2 — Problems are folders with a TypeScript manifest, and the bank becomes their table of contents**
- **Decision:** each problem is a folder of real files with a typed manifest. When a problem is implemented, the text its manifest carries is cut from the question bank. The bank entry keeps the ID and title, a pointer to the manifest, and the design notes the pad never shows. Problems not yet implemented keep their draft text in the bank until they are built.
- **Why:** real files get editor support and type-checking. With each piece of text in one place, the pad and the bank can't disagree.
- **Cost:** until every problem is built, the bank is a mix of pointers and full draft entries. A problem's title appears in both places.
- **Rejected alternative:** parsing the bank's markdown at build time. Keeping the text in both places with the manifest winning (this entry's first draft, dropped on Dec 21 because it left room for drift).
- **Revisit when:** the bank browser (v2) needs to load problems the app hasn't implemented. A possible follow-up once this feature has proven the manifest's shape: a one-off chore that converts every remaining bank entry into a draft manifest by script, so the bank is only a table of contents.

**D3 — `no-explicit-any` is off for problem files only**
- **Decision:** one lint rule is exempted for the problems area. Starters are also outside ESLint and `tsc`, because an unfinished starter can't pass unused-parameter checks.
- **Why:** contracts are written as an interviewer would give them, `any` included, with no lint-disable comments in starter code.
- **Cost:** problem files can use `any` unnoticed; starters are checked only by tests.
- **Rejected alternative:** rewriting contracts to avoid `any`; lint-disable comments in the files.
- **Revisit when:** a problem file other than a contract starts leaning on `any`.

**D4 — No Zod until data arrives at run time**
- **Decision:** v0 validates problem data with the TypeScript compiler only. Zod arrives with the first data read at run time (v1's attempt log).
- **Why:** every problem in v0 is compiled into the app, so the compiler already checks it.
- **Cost:** nothing validates the data at run time.
- **Rejected alternative:** Zod schemas for manifests now.
- **Revisit when:** problems or attempts are loaded from a file, a database or a network call.

**D5 — Tests run in two Vitest projects: Node and headless Chromium**
- **Decision:** pure logic is tested in Node. The runner and one pad smoke test run in Vitest's browser mode with Playwright's Chromium. Both run on every `pnpm test`. Adds `@vitest/browser-playwright` and `playwright`.
- **Why:** a sandboxed iframe only behaves like one in a real browser, and the agent can't start a dev server; Vitest starts and stops its own.
- **Cost:** a browser download on each machine; slower tests; only Chromium is checked.
- **Rejected alternative:** jsdom (no real sandbox); Playwright end-to-end tests against a preview server.
- **Revisit when:** `pnpm test` takes more than about 30 seconds, or another browser must be supported.

**D6 — The app's UI uses Tailwind with a fixed set of theme tokens**
- **Decision:** Tailwind 4 styles the app. Colour and font come only from eleven named tokens in one theme file.
- **Why:** the human's choice; the later cosmic theme then changes values in one place.
- **Cost:** a build plugin and a second styling vocabulary next to Monaco's own theme.
- **Rejected alternative:** plain CSS files.
- **Revisit when:** `base-theme` (feature 7) needs tokens this set doesn't have.

**D7 — Console output is formatted by `node-inspect-extracted`**
- **Decision:** the console's entry text comes from `node-inspect-extracted`'s `format`, so it matches what Node prints. No hand-written formatter.
- **Why:** output should look like the terminal the user knows. A hand-written formatter would differ from Node wherever Node wraps a value, and Node wraps any array of more than six items.
- **Cost:** one more dependency inside the sandbox runtime; its known limits (Promise state, WeakMap and WeakSet contents); it may trail the local Node's formatting.
- **Rejected alternative:** a hand-written formatter matching Node only for one-line values (the grill's first answer, reversed on Dec 19).
- **Revisit when:** the package falls behind Node in a way the user notices, or the runtime's size becomes a problem.

## Testing Decisions

**What makes a good test here.** A test drives a public seam and checks what the user would see: events from the runner, the text of a console entry, rows in the pad. It doesn't reach into the iframe, the compiler plugin or component state. Expected values come from a real source or are themselves checked by a test; none are written from memory.

**Seam 1: the runner's interface (Chromium project).** The highest seam for nearly all behaviour. Tests call "run" with real JSU-1 files and assert on the events.

- The reference solution passes all eight tests.
- Each wrong solution names the exact set of tests it fails, and fails exactly those. Together the wrong solutions fail every test. The set covers the bank's three traps and "no debouncing at all", plus as many more as that rule needs.
- The starter compiles, fails all eight tests, and produces no load error.
- A syntax error gives a compile error with file, line and column, and no sandbox.
- A package import outside the allowed list gives a compile error naming the package. A missing `debounce` export gives a compile error.
- A file that throws while loading gives a load error and no plan.
- An infinite loop, run with a short injected time limit, gives "stopped"; one placed inside a test gives the "timed out" and "not run" picture.
- Console: each level arrives; entries carry the right test name or none; a late real-timer log arrives after "tests done"; the cap sends one notice and then nothing.
- Network: `fetch` from user code is rejected and an image request never loads.
- Isolation: user code can't read the page's document or storage.
- A second Run discards the first; a message that doesn't come from the current Run's iframe is ignored.
- Line numbers (last slice): an error thrown at a known line in user code, in a test, in a timer callback and in a rejected promise, reports that line in `solution.ts` and no other file.

**Seam 2: the mounted pad (Chromium project).** One smoke test. It mounts the real pad, presses Run on the starter and sees eight failed rows. It then mounts with the reference solution saved as the draft, presses Run and sees eight passed rows. With the viewport 1,000 px wide, it also checks that the page has no horizontal scroll and that the problem panel, editor, tests panel and console are all visible.

**Seam 3: pure modules (Node project).**

- Console entry text: for a fixed list of argument sets, the text equals the real `util.format` from the local Node. The list covers primitives, a string alone and inside a structure, nesting past the depth limit, an array of six items and one of seven, Map, Set, Date, a function, a class instance, a circular reference, several arguments, and a format specifier. No expected string is written by hand.
- If the package and the local Node disagree on a listed case, stop and tell the human. Don't edit the expected value or drop the case.
- Console entry text, the exceptions: an Error argument gives its name and message and no raw stack; an over-long entry is cut; a value whose formatting throws falls back without throwing.
- The temporary console formatting never throws on circular references, bigint, `undefined` or functions.
- Run view: given event sequences, the tests panel and console content match the tables above, including compile error, load error, both time-limit cases and the cap notice.
- Problem data: the starter's text contains the manifest's contract string exactly, ignoring whitespace; test names are unique.

**Limits and rules.**

- If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human. Don't trim tests.
- Chromium is the only browser checked and the only one supported in v0.
- Monaco's internals and Tailwind's output are not tested.

**Prior art.** The repo has no tests yet. The closest is the spike's check table in `docs/runner-spike-notes.md`, which this suite repeats and extends.

## Out of Scope

- React preview, CSS or Tailwind inside the sandbox, the mock API, multi-file problems, and any problem other than JSU-1.
- Interview mode switches, Orbit, Ascension, timers, Submit, saving attempts, snapshots.
- The cosmic theme, backgrounds, 3D, and matching Monaco's theme to the tokens.
- AI of any kind.
- A router, a problem picker, settings, draggable panels, responsive layout.
- Type errors as a test result (the `typecheck` capability, feature 2).
- A fresh module instance per test.
- Making a pass tamper-proof (open decision O11).
- Firefox and Safari.
- Prettier. It is a separate chore.
- Hiding the expected/actual line in Ascension (v1; recorded in the product doc).
- Zod.

## Further Notes

**Slices, for `/to-tickets`.** Six, each 30 to 60 minutes and demoable. If any looks over 60 minutes when tickets are written, split it and tell the human. Slice 2 is the likeliest to split.

| # | Slice | Demo |
|---|---|---|
| 1a | Tailwind and tokens, both test projects, a plain text box, Run compiles in the page and prints `console.log` through the sandbox | Type a log line, press Run, see it |
| 1b | The network policy, compile errors, the time limit with its status | A syntax error shows its line; `while (true) {}` shows the stop |
| 2 | JSU-1's folder, the bank's JSU-1 entry cut down to a pointer and its design notes, the test API with the runner-owned clock, the import rule, the tests panel, console grouping | The starter shows eight failures; a working debounce shows eight passes |
| 3 | Monaco, the problem panel, three columns, the keyboard shortcut, the draft and Reset, the smoke test | The whole pad; a reload keeps the code |
| 4 | Node's formatting through `node-inspect-extracted`, the cap and its notice, pass-through to DevTools | Log a nested object, a Map and a seven-item array; each prints as Node prints it |
| 5 | Mapped stack frames for errors, timer callbacks and rejections | Throw in a timer and see `solution.ts:12:5` |

**Stop-and-tell conditions.**

- The Content Security Policy breaks the runner: stop; it defers to feature 3.
- `node-inspect-extracted` can't be bundled into the sandbox runtime, or disagrees with the local Node on a listed test case: stop.
- `pnpm test` goes over about 30 seconds: stop.
- A slice looks over 60 minutes: split it and say so.

**Docs that change with this feature.**

- `GLOSSARY.md` gained Draft, Manifest, Starter, Reference solution and Wrong solution with this spec.
- In slice 2 the bank's JSU-1 entry is cut down to its ID and title, a pointer to the manifest, and its design notes. The text the manifest carries is removed from the bank.
- The human updates the stack line in `CLAUDE.md` for Tailwind.
- `docs/product.md` already records the out-of-scope notes from the grill (O2, O9, O12, O13, the Two modes table, the stack table).

**Choices made while writing this spec that the grill did not ask.** Each is small; the human can strike any of them.

- The "sandbox live / stopped" status line is how the time-limit stop is made visible on an ordinary Run. A console notice on every Run would be noise.
- `console.dir`, `table` and `trace` are shown as plain log entries; other console methods reach DevTools only.
- An Error passed directly to a console method shows its name and message, not its raw stack text.
- A single console entry is cut at 10,000 characters.
- The column widths and minimums that make the layout hold at 1,000 px, the editor's minimap being off, and the 1,000 px check in the smoke test.
- Only the eleven token values are used from `docs/design-tokens.md`; its frame-shape note (14 px radius, 1.5 px border) is not applied.
- Problem text renders backtick code spans with a small helper, with no markdown library.
- If draft storage fails, the pad keeps working and says so.
- A failed assertion shows no stack frames.
- The time limit counts from sandbox start, not from the press of Run.
- A message naming the case where the time limit is reached before any test starts.

**Known gaps carried forward.**

- User code can forge a pass (O11).
- Only Chromium is checked; an infinite loop is only known to be survivable there.
- The sandbox runtime is re-parsed on every Run.
- No top-level `await` in user code, because the compiled script is not a module.
