# Spec: `pad-run-ts` — the pad runs TypeScript against hidden tests

Status: ready-for-agent

Feature 1 of v0 in `docs/product.md`. Decided in the grill of Dec 19 2026. Revised Dec 21 2026 after the
red-team review (`red-team.md` in this folder). Terms follow `GLOSSARY.md`.

## Problem Statement

The user wants to practise coding-interview problems in conditions close to a real interview pad, on their
own machine. Today the repo is an untouched Vite starter page. There is nowhere to open a problem, write
TypeScript, run it, read what it printed, or learn which requirements the code meets.

## Solution

The app opens straight into the pad with the seed problem JSU-1 (debounce with cancel and flush). The user
reads the problem, writes TypeScript in a Monaco editor, and presses Run. The runner compiles the code in
the page, executes it with JSU-1's hidden tests in a sandbox, and reports back. The console shows what the
code printed. The test output panel shows each hidden test's name, its result and, when it fails, what was
observed. The hidden test source is never shown.

The pad keeps the user's draft in the browser, so a reload loses nothing.

## User Stories

"The user" is the person practising. "The maintainer" is the same person reviewing and extending the app.

**Opening the problem**

1. As the user, I want the app to open straight into the pad with JSU-1, so that I can start a rep without choosing anything.
2. As the user, I want to see the problem's ID, title, difficulty, Target and Window, so that I know what I am attempting and roughly how long it should take.
3. As the user, I want to see the prompt, the contract with its notes, and the Core requirements, so that I know exactly what the hidden tests will hold me to.
4. As the user, I want tags, shape, traps, stretch items, warmups and "seen at" kept out of the pad, so that the pad doesn't hand me hints.
5. As the user, I want inline code and bold in the problem text rendered, never shown as raw backticks or asterisks, so that names like `cancel()` are easy to read.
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
27. As the user, I want the test output panel to say the tests did not run when my code doesn't compile, so that I don't mistake an old result for a new one.
28. As the user, I want an import of any package outside the problem's allowed list to fail at compile time with a message naming the package, so that I learn immediately that the problem doesn't provide it.
29. As the user, I want a missing or renamed `debounce` export reported as a compile error that names the export, including when my file is empty or exports nothing, so that I know the contract is broken.
30. As the user, I want an error thrown while my file loads shown in the console, with the test output panel saying the tests did not run, so that I can tell a crash from a failed test.

**Test output panel**

31. As the user, I want the test output panel to show a "Run to see results" hint before my first Run, so that an empty panel isn't confusing.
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
46. As the user, I want logs made while no test is in progress, from my top-level scratch code or from late timers, shown ungrouped, so that a log is never put under a test that had finished or not yet started.
47. As the user, I want output capped at 1,000 entries per Run, in the pad's console and in DevTools, with a visible notice, so that a log inside a loop can't freeze the page or flood DevTools and I know output was cut.
48. As the user, I want a value the console can't format never to break the console, so that one odd value doesn't hide the rest of my output.

**Late output and the cutoff**

49. As the user, I want the sandbox kept alive after the tests report, so that output from my own real timers still arrives.
50. As the user, I want the sandbox stopped at the cutoff, 5 seconds after it starts, so that an infinite loop can't run forever.
51. As the user, I want to see whether the sandbox is still live or has been stopped, so that missing late output is never a mystery.
52. As the user, I want an infinite loop in my code to leave the page responsive, so that I can fix it and run again.
53. As the user, I want the test that was running at the cutoff labelled "cut off" and the remaining tests "not run", so that I know where it stuck. (It read "timed out" until ticket 16; the glossary's Cutoff entry won.)
54. As the user, I want a clear message when the cutoff comes before my file has finished loading, so that I can tell a stuck file from a normal Run.

**Errors with line numbers**

55. As the user, I want a runtime error to show every stack frame that is in my file, in order, as file, line and column, so that I can go to the line.
56. As the user, I want frames from the hidden test and from the runner hidden, so that I never see positions in code I can't read.
57. As the user, I want uncaught errors from timer callbacks and unhandled promise rejections caught and shown with the same mapped frames, so that asynchronous mistakes are as easy to find as synchronous ones.

**Safety**

58. As the user, I want requests made by my code (`fetch`, XHR, WebSocket, images, scripts and other resource loads) blocked by the sandbox's policy, so that a Run can't call out by any ordinary route. The policy doesn't stop the sandbox navigating itself; that is a known gap.
59. As the user, I want my code unable to read or change the app's page or its saved data, so that a mistake in a solution can't damage my draft.

**Maintaining the app**

60. As the maintainer, I want JSU-1 held in one folder of real files with a typed manifest, so that adding the next problem is a matter of adding a folder.
61. As the maintainer, I want the project's own checks to fail if the reference solution stops passing the hidden tests, so that a broken test is caught before I practise against it.
62. As the maintainer, I want every hidden test proven able to fail by at least one wrong solution, so that no test passes vacuously.
63. As the maintainer, I want a check that the starter's signature matches the manifest's contract, so that the two can't drift while the starter is outside type-checking.
64. As the maintainer, I want the runner tested in a real browser on every commit, so that sandbox behaviour is never assumed.
65. As the maintainer, I want the cutoff injectable, so that the infinite-loop test doesn't add 5 seconds to every commit.
66. As the maintainer, I want colours and fonts to come only from named theme tokens, so that the later theme changes one file.

## Implementation Decisions

### Modules

Pure logic lives in modules with no I/O. I/O stays at the edges: the compiler, the iframe and browser storage.

| Module | Kind | Responsibility |
|---|---|---|
| **Problems** | data | The manifest type and JSU-1's folder. |
| **Runner** | deep module, I/O inside | One interface that takes the user's code and a problem, and emits events. Hides the compiler, the sandbox host, the sandbox runtime and stack mapping. |
| **Run view** | pure | Turns the runner's events into what the console and test output panel display. |
| **Console entry text** | pure | Turns one console call's arguments into the text of an entry, as Node would print them. A thin layer over `node-inspect-extracted`. Runs inside the sandbox; tested in Node. |
| **Draft store** | I/O edge | Reads, writes and removes a draft by problem ID. |
| **Pad** | UI | Problem panel, editor, Run control and status, test output panel, console. |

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
| contract notes | list of strings, shown under the signature | one note: the bank's ``Defaults: `leading: false`, `trailing: true`.`` line, moved without the bold markers around it |
| core | list of strings | the bank entry's three Core lines, moved. Ticket 08 then added "with its own args and `this`" to the second |
| requires | list of capability codes | `clock` |
| allowed imports | list of package names | empty |

- The manifest carries everything the problem panel shows. Once JSU-1 is implemented, the manifest is the only home for the text it carries. That text is cut from the bank entry, which keeps the ID and title, a pointer to the manifest, its Tags and Shape, and the design notes the pad never shows (design bar, traps, stretch, redirects, warmups, "seen at"). As problems are built, the bank becomes a table of contents that points to each manifest.
- Prompt, contract-note and Core strings may contain backtick code spans and `**bold**` (Core line 1 has `**last**`). A small helper renders the first as inline code and the second as bold. The two don't nest, nothing else is interpreted, and there is no markdown library.
- The app bundle includes the manifest, the starter and the hidden test. The reference solution and wrong solutions are imported only by tests.
- The starter is the contract's exported signature with an empty body and no return type. It contains no lint-disable comments.
- The starter is treated as text: excluded from ESLint and from `tsc`. Everything else in a problem folder is linted and type-checked like app code, with one exemption: `no-explicit-any` is off for the problems area only.

### JSU-1's hidden tests

Eight tests, in this order. Nothing beyond JSU-1's Core is tested: return values, `wait: 0`, a multi-call burst with both edges on, and the `trailing: true` default next to `leading: true` are untested.

1. Trailing: fires once, `wait` ms after the last call of a burst.
2. Trailing: uses the latest arguments.
3. Trailing: keeps `this`.
4. Leading: fires only on the first call of each burst, with its arguments and `this`. Sets `trailing: false` explicitly. The arguments and `this` were added in ticket 08.
5. Leading and trailing: a single call fires once.
6. `cancel()` drops the pending call.
7. `flush()` runs the pending call now, and it doesn't fire again later.
8. `flush()` does nothing when nothing is pending.

- Hidden-test names are unique within a problem. A name is the test's identity: the Run view matches each result to its row by name, and the test API doesn't reject a duplicate. So each problem's own test enforces it, as JSU-1's does (`src/problems/JSU-1/JSU-1.test.ts`).
- Every assertion carries a message written for the user, given as `expect`'s second argument. A message states what was observed (for example "fired before the wait elapsed"). It never states the cause or the fix.

### The test API given to hidden tests

- `test(name, fn)`: registers a test. `fn` may be synchronous or return a promise. No `describe`, no hooks.
- `expect`: chai's `expect`. The test API passes each call straight through and notes the message given as the second argument, which is how a failure's message and detail are told apart (see "Inside a Run"). The noted message is also the only failure message the test output panel styles. A message given any other way, such as to `expect.fail`, is not noted.
- chai's shortening of long values is turned off (its `truncateThreshold` set to 0), so a detail shows whole values. Checked on chai 6.3.0: by default it cuts values at 40 characters.
- `clock`: the fake clock, from `@sinonjs/fake-timers`. Available only when the manifest's `requires` lists `clock`.
- Hidden tests import the test API by a fixed module name. It is a real typed module in the app's source, so hidden tests type-check; the compiler maps that name to the sandbox runtime.
- The hidden test imports the user's code as a sibling file. In the repo that sibling is the reference solution, which is what makes the hidden test type-check.
- That import is written `./solution`, with no extension. The compiler resolves no other path to the user's file, so `./solution.ts` does not compile.

### Runner interface

- **Prepare.** Starts the compiler on page load. Reports one of: preparing, ready, failed (with the error text).
- **Run.** Takes the user's code, the problem's hidden test, its `requires`, its allowed imports, a cutoff and a start limit. Emits events to a listener. Returns a handle that discards the Run.
- The **cutoff** is the point at which the runner removes a Run's sandbox. It is one named constant, 5,000 ms after the sandbox says it is alive ("started") by default, and can be passed in (ticket 21).
- A **Debug Run** passes no cutoff (null). Its sandbox lives until the Run is discarded, and it never emits "stopped". It keeps the start limit (ticket 16).
- The **start limit** is how long the runner waits, from making a Run's sandbox, for it to say it is alive. It is one named constant, 10,000 ms by default, and can be passed in. If it is reached first, the runner removes the sandbox and the Run ends with "did not start" (ticket 21).
- Starting a Run discards any earlier Run: its sandbox is removed and its events are ignored from then on.

Events, in the order a normal Run emits them. The last column is the slice each one first appears in.

| Event | Carries | When | Slice |
|---|---|---|---|
| compile error | list of: file, line and column or none, text | Compilation failed. No sandbox is created. The Run ends. | 1b |
| did not start | nothing | The sandbox did not say it was alive within the start limit. It is removed, and the Run ends. Nothing else is emitted. | ticket 21 |
| started | nothing | The sandbox is alive: it sends this as it takes the request, before any user code runs. The cutoff counts from it. Only the first is passed on (ticket 21). | 1a |
| console | level, text, test name or none, error or none | The user's code logged. The error is present only when the call's one argument was an Error. | 1a |
| load error | error | The user's file threw while loading. No tests run. | 1b |
| loaded | nothing | The compiled script finished evaluating without throwing. In slices 1a and 1b that is the user's file alone; from slice 2a it includes the hidden test registering its tests. | 1a |
| plan | ordered list of test names | Tests are registered, before any runs. Follows "loaded" at once. | 2a |
| test | name, passed or failed, message, detail, error | One test finished. | 2a |
| uncaught | error | An uncaught error or unhandled rejection. It never carries a test name. | 2c |
| output capped | nothing | The console cap was reached. Sent once. | 4 |
| tests done | nothing | Every test has reported. The sandbox stays alive. | 2a |
| stopped | nothing | The cutoff removed the sandbox. A Debug Run never emits it. | 1b |

An **error** carries a name, a message and a list of frames. A frame is a file name, line and column in the user's file (see "Stack frames"). Inside the runner, the sandbox sends an Error's raw stack text and the page maps it to frames; the raw stack never reaches a listener.

### Compiler

- esbuild-wasm runs in the page and bundles the user's file with the hidden test into one script. Compile errors come back with file, line and column.
- The user's file is named `solution.ts` in every message the user sees.
- Imports are resolved from an in-memory set of files. A package import is allowed only if it is the test API (hidden test only) or is on the manifest's allowed list. Anything else is a compile error whose text names the package, for example "This problem does not provide the package lodash."
- An import of a URL is a compile error at the import's own line and column: one with no scheme (`//…`), one with any scheme and `//` (`https://…`), and one with `http:`, `https:` or `data:` and no slashes (`https:esm.sh/x`, `data:text/javascript,…`). Its text is "Imports from a URL are not allowed: " and the URL as written (ticket 17).
- **The missing-export rule.** When the hidden test imports a name the user's file doesn't export, that is a compile error that names it, and no sandbox is made. This holds for a named import, a default import, and a name read from a namespace import as `solution.x`, `solution['x']` or `const { x } = solution`. Other reads from a namespace import are not followed (see "Known gaps"). The compiler checks it before it bundles, by comparing two lists (ticket 17, `DECISIONS.md` D10):
  - What the user's file exports: it is built alone in the esm format, and esbuild's metafile lists its exports.
  - What the hidden test imports from `./solution`: esbuild strips its TypeScript and lowers it to ES2022, so that acorn can read a file with a decorator, and acorn reads its named and default imports, and each name read or destructured from a namespace import.
- **The only way to export a name is `export`.** esbuild reads a file as CommonJS when it mentions `module` or `exports`, has a top-level `this`, calls `eval` directly, or uses `export =`. Such a file exports nothing, so `module.exports = { debounce }` and `export = { debounce }` don't export `debounce`. An empty file exports nothing too.
- When the user's file also fails to build on its own, only that error shows, and not the missing export.
- The error is reported against `solution.ts` with no line or column, because the import is in the hidden test. Its text is the runner's own: "No export named debounce." or, for a default import, "No default export." The console puts the file name in front, so the pad shows "solution.ts: No export named debounce.".
- A compile error says whether it is a missing export. The Run view goes by that, never by the error's text.
- The runner's own messages use no backticks, because the pad's console shows text as written.
- The compiler also produces a source map, which the page uses to map stack frames (see "Stack frames").

### Sandbox

- Each Run creates a fresh iframe with `sandbox="allow-scripts"` and no `allow-same-origin`. It is not visible.
- The sandbox runtime (test API, chai, fake-timers, console capture, error hooks) is bundled ahead of time into a string and inlined into the iframe's `srcdoc`. The iframe fetches nothing. One build step produces that string for the app and for both test projects.
- The sandbox carries this Content Security Policy: `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`. Both script allowances are part of the design: the runtime is inlined, and compiled code arrives by message and is evaluated. This is the baseline.
- The policy is delivered by a `<meta http-equiv="Content-Security-Policy">` tag in the `srcdoc`, placed before the runtime's script.
- The spike never tried the policy. Its notes say a CSP `<meta>` in `srcdoc` "could close" the open network and that it was "not added". Slice 1b is the first time `default-src 'none'` meets `srcdoc` and `new Function`.
- **Result (ticket 04, Dec 22 2026): the policy was tried and the runner works under it.** Nothing is deferred to feature 3.
  - Every runner and pad test from before the ticket passes under the policy, with the sandbox attributes unchanged.
  - New runner tests: `fetch` from user code is rejected, and the browser names `connect-src` as the directive that refused it; an image request never loads.
  - Checked by hand in the pad on Dec 22 2026. This line printed "blocked Failed to fetch":

    ```ts
    fetch("https://example.com").then((r) => console.log("got through", r.status)).catch((e) => console.log("blocked", e.message))
    ```

    DevTools reported that the request violated `default-src 'none'`, with `connect-src` falling back to it.
- **The sandbox and the policy are never loosened to make something pass.** If the policy breaks the runner, work stops, the human is told, and the policy is deferred to feature 3.
- The sandbox sends every event on a `MessagePort` of the current Run's own, not to the page's window (ticket 15). Chromium holds a window message until the sending script yields, so a log made just before a loop that never ends was lost; a port's message is delivered at once.
  - Each Run makes a `MessageChannel`. The page keeps one port and transfers the other to the Run's iframe with the request, so no other Run can post on it. The page listens on no window message, and closes its port when the Run is discarded or stopped.
  - The sandbox binds the port's `postMessage` before any user code runs, so user code can't stop the sandbox's messages by replacing `MessagePort.prototype.postMessage`. That doesn't keep the port from user code: a file can read it from `window.event` while it loads (see "Known gaps").
  - The page accepts a message on the port only if it carries the current Run's identifier, so messages replayed from an earlier Run are ignored. It doesn't stop a file forging events for its own Run, because the file can read the identifier too.
- The cutoff counts from the "started" event, on the page's real clock. When it is reached the page removes the iframe and emits "stopped".
  - Since ticket 21 the sandbox sends "started" itself, as its runtime takes the request and before any user code runs, and the page starts the cutoff when it hears it. Before, the page emitted it when it made the iframe, so the time a sandbox took to start, measured at 0.01 s to 0.89 s, came out of the cutoff.
  - The page passes on only the first "started" of a Run. A file can post another on its Run's port while it loads (see "Known gaps"); it is dropped and doesn't restart the cutoff.
  - Until "started" comes, the start limit runs instead. If it is reached, the page removes the iframe and emits "did not start". Discarding the Run, or starting the next one, ends the wait silently.
  - A Debug Run has no cutoff, so nothing is started at "started" (ticket 16). Its iframe is removed only when the Run is discarded: by Stop, by the next Run, or by the pad going away. The start limit still runs until "started".

### Inside a Run

- The user's file is evaluated once per Run. This is a recorded deviation from question bank §0.5 ("fresh module instance per test"). **Revisit when** the first problem with module-level state is implemented.
- Tests run in registration order. Every test runs even if earlier ones fail.
- When the manifest requires `clock`, the runner installs a fresh fake clock before each test and removes it after, whether the test passed, failed or threw. It uses fake-timers' default set of faked functions. It starts at a fixed date, 2026-01-01 UTC, not at fake-timers' default of 0: code that keeps `let last = 0` and compares it with `Date.now()` then behaves as it does on a real clock. Outside tests the real clock applies, so the user's own top-level timers run in real time.
- A failed assertion produces a message and a detail. chai throws one string: the assertion's own message, then `: `, then chai's generated text. Checked on chai 6.3.0: `fired before the wait elapsed: expected 1 to equal +0`.
  - The message is the assertion's own message (`fired before the wait elapsed`).
  - The detail is chai's text with that message and the `: ` stripped from the front (`expected 1 to equal +0`). The test API knows what to strip because it noted the message when `expect` was called; chai's error doesn't carry it separately.
  - If chai's text doesn't start with the noted message, the whole text is the message and there is no detail.
- A test that fails because code threw produces: message (the error's name and message), no detail, and the error.
- The test output panel styles a failure message only when it is the hidden test's noted message. Its code spans then show as inline code, through the problem text helper. A failure has a noted message exactly when it has a detail, and that is how the pad tells.
  - A thrown error's line and chai's whole text are shown as written, backticks and asterisks included. They hold text from the user's code: the error's own message, or the values chai printed.
- A value thrown that is not an error object is reported by its formatted text, with no frames.
- After "tests done" the sandbox stays alive until the next Run or the cutoff, so late output still arrives.
- A test is **in progress** from the moment its function is called until it settles: the function returns or throws, or the promise it returned resolves or rejects. A console call is given a test's name only while that test is in progress. Every other console call carries none.
- An uncaught error or unhandled rejection never carries a test name and never changes a test's result, whenever it arrives. It is shown in the console, ungrouped.
- Known imprecision: while a test that returned a promise is waiting, anything that logs is given that test's name, including a real timer started by the user's top-level code. The runtime can't tell whose callback it is.
- Known imprecision: a log made just as a test's promise settles can still carry the test's name. JavaScript doesn't tell the runtime of a settled promise until the running code has ended and the microtasks already queued have run, so a log made in between is given the name. Two cases:
  - The hidden test returns the user's own promise, and the user's code logs as it settles, for example `resolve(); console.log('x')`. Checked through the runner on Dec 22 2026.
  - An `async` hidden test queues a microtask that logs, for example `async () => { queueMicrotask(() => console.log('x')) }`. The microtask runs after the test's promise has settled and before the runtime hears of it. The same body in a test that isn't `async` carries no name, because only a promise is awaited. Found by reading the test API in ticket 09's code review on Dec 22 2026; not run. None of JSU-1's hidden tests is `async`, so nothing shows today.

### What the panels show

Run control and status:

| State | Run control | Status text |
|---|---|---|
| Compiler preparing | "Preparing…", disabled | — |
| Compiler failed | disabled | "Compiler failed to load", with the error text and a prompt to reload |
| Ready, no Run yet | "Run" | — |
| Compiling, or running before the tests are done | "Run" (pressing restarts) | "Running…" |
| The code did not compile, or the compiler failed unexpectedly | "Run" | "Did not compile" |
| Tests done, or the file threw while loading; sandbox alive | "Run" | "Sandbox live: listening for late output" |
| Stopped at the cutoff while the file was still loading (no "loaded" and no "load error") | "Run" | "Stopped after 5 s: your file was still running or paused" |
| Stopped at the cutoff in any other case | "Run" | "Sandbox stopped after 5 s" |
| The sandbox did not start within the start limit (ticket 21) | "Run" | "The sandbox did not start. Press Run to try again." |
| A Debug Run whose sandbox is alive: from "started" until it is discarded (ticket 16) | "Run", and "Stop" | "Debug Run: no cutoff. Press Stop to end it." |
| A Debug Run the user stopped (ticket 16) | "Run" | "Stopped by you" |

- Until ticket 16 the status at the cutoff with the file still loading read "Stopped after 5 s: your file did not finish loading". The page can't tell a pause in the debugger from a loop: both leave the sandbox silent. So the text covers both.
- **The Debug button** (ticket 16) sits beside Run in every state, and is disabled when Run is. Pressing it starts a Debug Run, which compiles and executes exactly as a Run does: only the cutoff differs. It has no keyboard shortcut. A Debug Run that has not yet started, or did not compile, or did not start, shows the same status as a Run would.
- **The Stop button** shows only while a Debug Run's sandbox is alive. Pressing it discards the Run, which removes its sandbox at once. An ordinary Run ends itself at the cutoff, so it has no Stop.
- Starting any Run, ordinary or Debug, discards a Debug Run, as it discards a Run.
- In the narrow layout, Debug and Stop sit in the same top row as Run.

- In slices 1a and 1b there are no tests, so "loaded" moves the status straight to "Sandbox live". That is what lets those demos tell a normal Run from a stuck one.

Test output panel:

| Situation | Test output panel shows |
|---|---|
| Before the first Run | "Run to see results" |
| Compile error | "Tests did not run: your code did not compile." |
| Compile error, every one of them a missing export | "Tests did not run: your file is missing an export the tests import. The console names it." The status stays "Did not compile". |
| Load error | "Tests did not run: your file threw an error while loading." |
| Stopped while the file was still loading | "Tests did not run: your file did not finish loading before the sandbox was stopped." |
| The sandbox did not start (ticket 21) | "Tests did not run: the sandbox did not start." |
| Plan arrived | A flat list in plan order with a summary, "N of M passed" |
| Tests running, in any Run | The test in progress is "running"; rows still waiting their turn have no label (ticket 16) |
| Stopped mid-tests | The test in progress is "cut off"; later ones are "not run" |
| A Debug Run the user stopped mid-tests | The test in progress is "stopped"; later ones are "not run". No line is added to the panel (ticket 16) |
| A Debug Run the user stopped before its plan arrived, or after a load error | Left as it was |

- Test labels are exactly: passed, failed, running, cut off, stopped, not run. Until ticket 16 "cut off" read "timed out", which the glossary's Cutoff entry rules out.
- Tests run in order from the plan on, so the test in progress is the first without a result.
- A failed test shows its message, then the detail as a secondary line when there is one, then frames when there are any.
- A failed test's message is styled only when it is the hidden test's noted message. A thrown error's line and chai's whole text are shown as written (see "Inside a Run").
- Pressing Run clears the previous results and the console at once.

Console:

- Captured levels: `log`, `info`, `warn`, `error`, `debug`. `console.dir`, `console.table` and `console.trace` are shown as `log` entries of their arguments. Other console methods reach DevTools only.
- Every call is also passed to the sandbox's real console with its original arguments, until the cap.
- An entry's text is what Node's `console.log` would print for the same arguments (see "Console entry text" below).
- Entries that carry a test name appear under a heading with that name; the heading appears only if the test logged. Entries that carry none are ungrouped.
- Entries are shown in the order they arrive. An ungrouped entry that arrives while a test is in progress closes that test's group; if the test logs again, its heading is shown again.
- Compile errors, load errors and uncaught errors appear in the console as error entries, ungrouped. A compile error shows file, line and column when it has them.
- The cap is 1,000 console calls per Run, enforced inside the sandbox, and it covers both destinations. At the cap the sandbox stops sending entries to the page and stops passing calls to DevTools, so a logging loop can flood neither. The console shows one notice that output was cut at 1,000 entries, and the same notice is written once to DevTools. A single entry longer than 10,000 characters is cut with a visible marker.
- The Clear button empties the console and leaves the test output panel alone.

### Console entry text

- Formatting is done by `node-inspect-extracted`, a port of Node's own `util` formatting for the web. It is bundled into the sandbox runtime and lands in the console slice. There is no hand-written formatter.
- **Rule: an entry's text equals what Node's `util.format` returns for the same arguments.** The package's `format` function is used with its default options. That covers line wrapping, the column grouping Node applies to arrays of more than six items, the two-level depth limit, quoting of nested strings, and format specifiers such as `%s` and `%d`.
- Exceptions to the rule:
  - An Error that is the call's only argument is shown as its name and message (`TypeError: x is not a function`). The console event carries the error, so the page shows its frames in the user's file.
  - An Error anywhere else, nested in another value at any depth the formatter reaches (another Error's `cause` included) or passed alongside other arguments, is shown as its name and message only, with no frames. Its form is the one Node gives an error that has no stack frames: `{ err: [TypeError: x is not a function] }`, `failed [TypeError: x is not a function]` (checked on the local Node 24.15).
  - In both cases the raw stack text is never shown, because it holds positions in the compiled script.
  - A single entry longer than 10,000 characters is cut (see Console above).
  - If formatting a value throws, the entry falls back to `String(value)`, and to a fixed placeholder if that throws too. The console never throws.
- Known limits of the package, from its README: a Promise always prints as pending; WeakMap and WeakSet contents and Map and Set iterator state are not shown; `arguments` objects are not treated specially. The README doesn't name the Node version its code was taken from, so a difference from the local Node is possible.
- **Until this slice lands**, the console prints strings and numbers as they are and other values as JSON. It must never throw: any value JSON can't handle (circular references, bigint, `undefined`, functions) falls back to `String(value)`.

### Stack frames

- Landed in ticket 14, the line-numbers slice.
- The page maps positions in the compiled script back to the user's file with the compiler's source map, using `@jridgewell/trace-mapping`.
- Every frame in the user's file is shown, in stack order, as `solution.ts:line:column`. Frames in the hidden test and the runner are dropped.
- Applies to: load errors, errors thrown inside a test, uncaught errors from timer callbacks, unhandled promise rejections, and an Error logged as a console call's only argument.
- A failed assertion shows no frames.
- Only Chromium's stack format is parsed.
- How a frame is found:
  - The compiler's source map is external: the compiled script has no comment pointing to it, so DevTools never shows the hidden test's source. The map leaves out the files' contents.
  - The sandbox names the compiled script `pad-run.js` with a `sourceURL` comment before evaluating it. Chromium then names that file in every frame that is in the script, which is how the page tells those frames from the runtime's.
  - The sandbox evaluates the script as the body of a `new Function`. Chromium counts that wrapper's two opening lines in each frame's line, so the page takes 2 away (`SCRIPT_LINE_OFFSET`) before it looks the place up in the map. Checked in Chromium by the runner's stack-frame tests.
  - A frame is kept only if the map leads it to the user's file. Frames in the hidden test, the test API and the code esbuild adds lead elsewhere or nowhere, and are dropped.
- The test output panel shows each frame on a line of its own, after the message and detail. The console shows them under the entry's text, a line each.

### Pad

- The app opens directly into the pad with JSU-1. No router and no problem picker. The Vite starter page, its styles and its assets are removed.
- Two layouts, the narrow layout and the wide layout, chosen by the pad's own width and not the window's, so the choice still works when something sits beside the pad later. It is a container query on the pad's root, which has no padding, so "the pad's width" is its whole width. No draggable splitters.
- **The wide layout, when the pad is 1,200 px wide or more:** three columns. Problem panel, editor, and a right column with the console above the test output panel, each half its height. The problem panel is about 22% wide, the right column about 30%, and the editor takes the rest, which is the most. Ticket 11's minimums (220 px and 280 px) are gone from this layout: at 1,200 px both columns are already wider than them, so no test could pin them.
- **The narrow layout, when the pad is under 1,200 px wide:** two columns. The problem panel is on the left, about 22% wide with a 220 px minimum. The right column stacks the editor, the console and the test output panel, top to bottom. The console and the test output panel each have 20% of the column's height. The editor takes the rest: about 60%, less the two gaps.
- **Collapse buttons, in the narrow layout only.** The problem panel collapses to a thin strip at the left, with a button that brings it back, and the editor's column takes the width. The console and the test output panel each collapse to their header, and the editor takes the height. The editor has no button. Each button is a real `button` with `aria-expanded` and a name that says what it does, such as "Collapse Problem".
- A collapsed test output panel still shows its summary ("5 of 8 passed") in its header. When the tests did not run it shows "Did not run". A collapsed console shows how many error entries it holds, for example "1 error", and nothing when it holds none: compile and load errors show only in the console, so a collapsed one must not hide that they exist.
- Every panel starts expanded. What is collapsed is kept in memory only, so a reload expands everything. A Run never expands a panel and never collapses one. The wide layout has no collapse buttons and shows every panel in full. A panel collapsed in the narrow layout is collapsed again when the pad narrows back.
- **The editor is never remounted by a change of layout, or by a collapse.** The panels are one React tree in both layouts and CSS alone moves and hides them. A remount would show the code the pad opened with again, not the user's latest.
- **The layout holds up at about 1,000 px wide**, because the user keeps Chrome DevTools open beside the pad, and at 1,182 px, the user's split screen with the browser's tab sidebar open. Both get the narrow layout. At 1,000 px the page has no horizontal scrollbar, all four panels are visible and the editor is at least 700 px wide.
- Text in the problem panel, test output panel and console wraps. The editor scrolls sideways for long lines, and its minimap is off to save width.
- Below about 1,000 px the layout is not designed.
- The problem panel shows ID, title, difficulty, Target, Window, prompt, contract, the contract notes under the signature, and Core. It reads all of them from the manifest, never from the bank, and shows nothing else.
- Monaco comes from the `monaco-editor` package bundled into the app, with its workers wired for Vite. Nothing loads from a CDN.
- Editor settings: one file labelled `solution.ts`, TypeScript with strict checking, Monaco's built-in `vs-dark` theme, suggestions and hover on, minimap off.
- Cmd+Enter and Ctrl+Enter start a Run from the editor and from anywhere else in the pad. Always an ordinary Run: a Debug Run has no shortcut (ticket 16).
- The draft is written to `localStorage` on every edit, under one key per problem ID. On load the pad shows the saved draft if one exists, including an empty one, and the starter otherwise.
- "Reset to starter" asks for confirmation inside the page (no browser dialog). On confirm it puts the starter in the editor and removes the saved draft. The reset is one step in the editor's undo history: Cmd+Z brings the code back and saves it as the draft again. The Run shortcut does nothing while the confirmation is open.
- If storage is unavailable or full, the pad keeps working and shows a small notice that the draft isn't being saved.
- Test results and console output are not kept across a reload.

### Styling

- The app's UI is built with Tailwind 4 through its Vite plugin.
- Tokens live in one CSS theme file with exactly these names: `surface`, `panel`, `border`, `text`, `muted`, `accent`, `pass`, `fail`, `warn`, `font-ui`, `font-code`.
- **The values are in `docs/design-tokens.md`.** The theme file copies them from there; that doc is the source of truth for the values.
- The nine colour tokens become Tailwind `--color-*` theme variables and the two font tokens `--font-*` variables. Those are Tailwind 4's namespaces for colour and font utilities.
- The theme file clears Tailwind's default colour palette (`--color-*: initial` at the top of the theme block, from Tailwind's theme docs). The nine colour tokens are then the only named colours a utility can use; a class such as `bg-red-500` produces nothing. Keywords outside the palette (`transparent`, `current`, `inherit`) still work.
- Tailwind's three default font families are left in place. Clearing them was not checked against Tailwind's base styles.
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
| `chai`, `@types/chai` | 6.3.0, 5.2.3 | `expect` for hidden tests | Hand-written assertions | Slice 2a |
| `@sinonjs/fake-timers` | 15.5.0 | The `clock` capability | Hand-written fake timers | Slice 2a |
| `@monaco-editor/react`, `monaco-editor` | 4.7.0, 0.58.0 | The editor, bundled locally | Monaco's own API with no wrapper | Slice 3 |
| `node-inspect-extracted` | 3.3.6 | Console output that matches Node's, including arrays of more than six items | A hand-written formatter: it would differ from Node wherever Node wraps a value | Slice 4 |
| `@jridgewell/trace-mapping` | 0.3.31 | Maps stack frames to the user's lines | About 60 hand-written lines | Slice 5 |
| `acorn` | 8.19.2 | Reads the names the hidden test imports, for the missing-export rule (ticket 17, D10) | A list of imported names in each problem's data; reading esbuild's messages | Ticket 17 |

- `@vitest/browser-playwright` must match the installed Vitest exactly (5.1.2).
- Playwright needs a one-time Chromium download, which the human runs.
- `node-inspect-extracted` has no dependencies of its own, is MIT-licensed, ships its own types and exports `inspect`, `format` and `formatWithOptions` (from its registry entry and README).
- `acorn` 8.19.2 has no dependencies of its own, is MIT-licensed and ships its own types (from its `package.json`). It was already in the lockfile through ESLint. The human installed it on Dec 24 2026.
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
- **Decision:** esbuild-wasm bundles the user's file with the hidden test in the page. Each Run uses a new iframe (`sandbox="allow-scripts"`) with the runtime inlined and a no-network Content Security Policy, delivered by a meta tag in `srcdoc`. Results return by `postMessage`.
- **Why:** no server is needed in v0, and an infinite loop or a crash can't harm the page.
  - Proven by the runner spike, in Chromium: esbuild-wasm compiling in the page; a fresh `sandbox="allow-scripts"` iframe with the runtime inlined in `srcdoc`; results over `postMessage`; the page staying responsive through `while (true) {}`, with a 5 s stop removing the iframe.
  - New in this feature, not tried by the spike: the no-network policy (the spike left the network open); the runner-owned clock (in the spike the hidden test installed fake-timers itself); rejecting unknown imports at compile time (the spike failed them at run time).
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
- **Decision:** pure logic is tested in Node. The runner and the mounted-pad tests run in Vitest's browser mode with Playwright's Chromium. Both run on every `pnpm test`. Adds `@vitest/browser-playwright` and `playwright`.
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

**Seam 1: the runner's interface (Chromium project).** The highest seam for nearly all behaviour. Tests call "run" with real JSU-1 files and assert on the events. Where JSU-1 can't show a behaviour, they use a small fixture problem: the one-test problem from slice 2a, and one whose test awaits.

- The reference solution passes all eight tests.
- Each wrong solution names the exact set of tests it fails, and fails exactly those. Together the wrong solutions fail every test. The set covers the bank's three traps and "no debouncing at all", plus as many more as that rule needs.
- The starter compiles, fails all eight tests, and produces no load error.
- A syntax error gives a compile error with file, line and column, and no sandbox.
- A package import outside the allowed list gives a compile error naming the package.
- Three user files each give a compile error that names `debounce` and carries no position in the hidden test: one that exports nothing, an empty one, and one that exports another name.
- A failed assertion: the message is the hidden test's own, the detail is chai's text without it, and a long value in the detail is not cut (shown by the wrong solution that fails test 2).
- A file that throws while loading gives a load error and no plan.
- A file that finishes loading gives "loaded". An infinite loop at the top level, run with a short injected cutoff, gives "stopped" with no "loaded"; one placed inside a test gives the "cut off" and "not run" picture. A Run with no cutoff never gives "stopped", and a file stuck in it leaves the page responsive until the Run is discarded (ticket 16).
- Console: each level arrives; a log before the tests, one after a test has settled and a late real-timer log after "tests done" carry no test name; a log inside a test carries that test's name; the cap sends one notice and then nothing.
- An unhandled rejection and an error thrown in a real timer callback each give "uncaught" with no test name, and every test's result is the same as without them.
- Errors in console calls (console slice): an Error logged on its own gives a console event that carries the error; an Error inside an object and one after a string carry none, and their text has no stack lines.
- Network: `fetch` from user code is rejected and an image request never loads.
- Isolation: user code can't read the page's document or storage.
- A second Run discards the first; a message that doesn't come from the current Run's iframe is ignored.
- Line numbers (last slice): an error thrown at a known line in user code, in a test, in a timer callback and in a rejected promise, and an Error logged on its own, each report that line in `solution.ts` and no other file.

**Seam 2: the mounted pad (Chromium project).** A small set of tests that mount the real pad.

- Smoke: press Run on the starter and see eight failed rows. Mount again with the reference solution saved as the draft, press Run and see eight passed rows.
- Layout: its own tests, so they don't wait on the draft. With the viewport 1,000 px and 1,182 px wide the pad has the narrow layout, and at 1,280 px the wide layout. A pad in a 1,000 px box inside a 1,600 px window has the narrow layout too. Each time the page has no horizontal scroll and the problem panel, editor, console and test output panel are all visible. At 1,000 px the editor is at least 700 px wide. Code typed at 1,280 px is still in the editor at 1,182 px and back at 1,280 px, and Run uses it.
- Collapse: in the narrow layout each of the three panels collapses and comes back at its size, and the editor grows by what was freed, as Monaco itself measures it. The collapsed headers show the summary, "Did not run" and the count of errors. The typed code survives every collapse and expand. In the wide layout there are no collapse buttons, and a panel collapsed before shows in full.
- Shortcut: one of those Runs is started with Cmd+Enter or Ctrl+Enter while the editor has focus, and the editor's text is the same afterwards.
- Draft: typing writes the draft under JSU-1's key; mounting again shows it; Reset, once confirmed, shows the starter and removes the key; undoing it brings back the code and the key; the Run shortcut does nothing while Reset asks; when storage throws on read and on write, the pad shows its notice and a Run still works.
- No outside requests: across the smoke test, every request the page makes goes to its own origin (for example read from the browser's resource-timing entries). This is the check that catches Monaco loading from a CDN.

The draft tests drive the pad and not the draft store alone, because a pad that never calls the store is one of the failures they have to catch.

**Seam 3: pure modules (Node project).**

- Console entry text: for a fixed list of argument sets, the text equals the real `util.format` from the local Node. The list covers primitives, a string alone and inside a structure, nesting past the depth limit, an array of six items and one of seven, Map, Set, Date, a function, a class instance, a circular reference, several arguments, and a format specifier. No expected string is written by hand.
- If the package and the local Node disagree on a listed case, stop and tell the human. Don't edit the expected value or drop the case.
- Console entry text, the exceptions: an Error on its own gives its name and message and no raw stack. An Error inside an object, inside an array and after a string gives what the local Node's `util.format` returns for the same arguments once each Error's stack is set to its name and message, so these expected strings aren't written by hand either. An over-long entry is cut; a value whose formatting throws falls back without throwing.
- The temporary console formatting never throws on circular references, bigint, `undefined` or functions.
- Run view: given event sequences, the test output panel and console content match the tables above, including compile error, load error, both cutoff cases (file still loading, and mid-tests), the status for each state, an uncaught event arriving while a test is in progress (every row unchanged, the test's group closed), and the cap notice. A Debug Run's statuses, and what Stop does to the status and the rows (ticket 16).
- Problem data: the starter's text contains the manifest's contract string exactly, ignoring whitespace; test names are unique.
- Problem text helper: a code span and a bold span each render; text with neither is left as typed.

**Limits and rules.**

- If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human. Don't trim tests.
- Chromium is the only browser checked and the only one supported in v0.
- Monaco's internals and Tailwind's output are not tested. One exception: through Monaco's API, the mounted-pad tests may set and read the editor's text, place the cursor and focus the editor. They may also look for Monaco's error-underline class (`squiggly-error`), because nothing public shows the underline. One test uses none of this to make its edit: it types a line with real key presses and runs it, and it is the one that proves real key presses reach a Run.
- The pass-through to DevTools and its cap are not covered by the suite. Slice 4's demo checks them by eye in DevTools.

**Prior art.** The repo has no tests yet. The closest is the spike's check table in `docs/runner-spike-notes.md`, which this suite repeats and extends.

## Out of Scope

- React preview, CSS or Tailwind inside the sandbox, the mock API, multi-file problems, and any problem other than JSU-1.
- Interview mode switches, Orbit, Ascension, timers, Submit, saving attempts, snapshots.
- The cosmic theme, backgrounds, 3D, and matching Monaco's theme to the tokens.
- AI of any kind.
- A router, a problem picker, settings, draggable panels, any layout beyond the two in "Pad".
- Type errors as a test result (the `typecheck` capability, feature 2).
- A fresh module instance per test.
- Making a pass tamper-proof (open decision O11).
- Firefox and Safari.
- Prettier. It is a separate chore.
- Hiding the expected/actual line in Ascension (v1; recorded in the product doc).
- Zod.

## Further Notes

**Slices, for `/to-tickets`.** Eight, each 30 to 60 minutes and demoable. Slice 2 was split into 2a, 2b and 2c after the red-team review. If any still looks over 60 minutes when tickets are written, split it and tell the human.

| # | Slice | Demo |
|---|---|---|
| 1a | Tailwind and tokens with the default palette cleared, both test projects, a plain text box, Run compiles in the page and prints `console.log` through the sandbox, the "loaded" event and its status | Type a log line, press Run, see it; the status reads "Sandbox live" once the file has loaded |
| 1b | The network policy by meta tag, compile errors, load errors, the cutoff with its two statuses, the breakpoint check below | A syntax error shows its line. A normal Run ends "Sandbox stopped after 5 s"; `while (true) {}` ends "Stopped after 5 s: your file did not finish loading" |
| 2a | The test API with the runner-owned clock on a one-test fixture problem, the import rule, the missing-export rule, a failure's message and detail, the plan, test and tests-done events | With the fixture wired to the text box, Run prints one passed or failed line; an hour's fake wait returns at once |
| 2b | JSU-1's folder (manifest, starter, hidden test, reference solution, wrong solutions), the lint and type-check exemptions, the bank's JSU-1 entry cut down, the pad wired to JSU-1 | The starter prints eight failed lines; a working debounce prints eight passed lines |
| 2c | The Run view, the test output panel, console grouping, uncaught errors | The starter shows eight failed rows, each with its name, label and message, and "0 of 8 passed" (no detail: every test fails on a thrown error); logs sit under their test's name |
| 3 | Monaco, the problem panel, three columns, the keyboard shortcut, the draft and Reset, the mounted-pad tests | The whole pad; a reload keeps the code |
| 4 | Node's formatting through `node-inspect-extracted`, Errors in console calls, the cap and its notice in the pad and in DevTools, pass-through to DevTools | Log a nested object, a Map and a seven-item array; each prints as Node prints it |
| 5 | Mapped stack frames for errors, timer callbacks, rejections and a logged Error | Throw in a timer and see `solution.ts:12:5` |

- **Temporary in 2a and 2b.** Until the test output panel lands in 2c, the pad prints each test event as one plain console line. In 2a the text box runs against the fixture's hidden test; 2b swaps in JSU-1 and the fixture stays as a test fixture.
- **Slice 1b's breakpoint check.** With DevTools open, the human pauses on a breakpoint in user code for longer than the cutoff, then resumes. The ticket records what happened in "Known gaps" below, in place of the line that is there now: whether the stop fired while paused, what the status read, and whether the pad stayed usable.

**Stop-and-tell conditions.**

- The Content Security Policy breaks the runner: stop; it defers to feature 3.
- `node-inspect-extracted` can't be bundled into the sandbox runtime, or disagrees with the local Node on a listed test case: stop.
- `pnpm test` goes over about 30 seconds: stop.
- A slice looks over 60 minutes: split it and say so.

**Docs that change with this feature.**

- `GLOSSARY.md` gained Draft, Manifest, Starter, Reference solution and Wrong solution with this spec, and Cutoff with the red-team changes.
- In slice 2b the bank's JSU-1 entry is cut down to its ID and title, a pointer to the manifest, its Tags and Shape, and its design notes. The text the manifest carries is removed from the bank.
- The human updates the stack line in `CLAUDE.md` for Tailwind.
- `docs/product.md` already records the out-of-scope notes from the grill (O2, O9, O12, O13, the Two modes table, the stack table). Its test-environment line now points to the once-per-Run deviation recorded here.

**Choices made while writing this spec that the grill did not ask.** Each is small; the human can strike any of them.

- The "sandbox live / stopped" status line is how the cutoff is made visible on an ordinary Run. A console notice on every Run would be noise.
- `console.dir`, `table` and `trace` are shown as plain log entries; other console methods reach DevTools only.
- A single console entry is cut at 10,000 characters.
- The column widths and minimums that make the layout hold at 1,000 px, the editor's minimap being off, and the 1,000 px check in the smoke test.
- Only the eleven token values are used from `docs/design-tokens.md`; its frame-shape note (14 px radius, 1.5 px border) is not applied.
- Problem text renders backtick code spans with a small helper, with no markdown library.
- If draft storage fails, the pad keeps working and says so.
- A failed assertion shows no stack frames.
- The cutoff counts from sandbox start, not from the press of Run.
- A message naming the case where the cutoff comes while the file is still loading.

**Choices made while applying the red-team verdicts (Dec 21).** The verdicts set the direction; these are the details filled in to make them buildable. The human can strike any of them.

- The name "cutoff" for the sandbox's 5-second stop.
- "File finished loading" is an event, "loaded", and it stays in the finished runner. A stop while the file is still loading gets its own status text.
- After a load error the status reads "Sandbox live", the same as after "tests done".
- A missing-export compile error carries no line or column, and its text is the runner's own.
- Hidden tests give each message as `expect`'s second argument, and the test API notes it. chai's error doesn't carry the message separately, so this is how it is stripped.
- A nested Error prints in Node's bracketed form for an error with no stack frames.
- An ungrouped entry that arrives while a test is in progress closes that test's group in the console.
- DevTools shares the pad console's cap of 1,000 calls. The cap notice no longer says DevTools has the rest.
- The draft tests drive the mounted pad (seam 2), not the draft store alone.
- Which slice each event first appears in, the one-test fixture, and 2a and 2b printing test events as plain console lines.
- Tailwind's default font families are left in place.

**Known gaps carried forward.**

- User code can forge a pass (O11).
  - While a file loads, it can read its Run's port and identifier from `window.event`, because the sandbox evaluates it inside the listener that received the request. It can then forge any event of its own Run, or close the port, which silences the Run: nothing more arrives until "stopped". Found by ticket 15's code review; confirmed through the runner on Dec 24 2026.
  - The identifier could be read the same way before the port, so forging is not new. Closing the port is.
- Only Chromium is checked; an infinite loop is only known to be survivable there.
- The sandbox runtime is re-parsed on every Run.
- No top-level `await` in user code, because the compiled script is not a module.
- The policy doesn't stop the sandbox navigating itself (for example by assigning to `location`), which sends one request to the address given. The frame is still removed at the cutoff or the next Run.
- The hidden test's source is visible in DevTools: the compiled script that holds it is one click from any log line there. The pad itself never shows it.
- A Debug Run pauses inside that same script, `pad-run.js`, so DevTools shows the hidden tests' code beside the user's while paused (ticket 16). DevTools can always open the compiled script, so not reading the hidden tests is an honour rule. Whether Ascension offers a Debug Run at all is decided in `modes-timer` (feature 5, with O5).
- DevTools shows the compiled code in a Debug Run, such as `var` where the user wrote `const`, not the user's own TypeScript. A source map of the user's file for DevTools would be a later ticket.
- A Debug Run whose file loops forever spins until Stop or the next Run: nothing ends it on its own. The page stays responsive. A stopped Debug Run, like any removed sandbox, leaves its process for about 10 s, and keeps a core busy for that time if its file was looping (ticket 15).
- A Debug Run stopped before its plan arrived leaves the test output panel blank, with no summary, even when collapsed. Only the status says it was stopped.
- In an ordinary Run, pausing on a breakpoint in user code for longer than the cutoff ends the Run at the cutoff. Checked by hand on Dec 22 2026, with DevTools open and a `debugger;` line after eleven `console.log` calls:
  - The stop fired while paused. At 5 s the sandbox was removed and DevTools went to "Not paused".
  - The status read "Stopped after 5 s: your file did not finish loading".
  - Every log made before the `debugger;` line was lost. None reached the console. Ticket 15 fixed this, see below.
  - The pad stayed usable. The next Run paused on `debugger;` again, was resumed within about 2 s, printed all its logs and ended "Sandbox stopped after 5 s".
  - Checked by hand again on Dec 24 2026, after ticket 15, with two logs before `debugger;` and one after. The two before it showed in the pad's console and in DevTools, though the pause lasted to the cutoff. Resumed within 5 s, the file went on and the third log showed too. With DevTools closed Chrome doesn't pause, and all three showed.
  - Since ticket 16 a Debug Run has no cutoff, so a pause can last as long as the user likes, and Stop ends it. An ordinary Run still ends at 5 s while paused, and its status now reads "Stopped after 5 s: your file was still running or paused": the page can't tell a pause from a loop.
- The missing-export rule doesn't follow every read from a namespace import. Each of these compiles, and a missing export read that way fails at run time. Found by ticket 17's code review, by running each through the rule and esbuild-wasm 0.28.2 in Node on Dec 24 2026; none was run through the runner:
  - a read with a computed key, such as `solution[name]`
  - aliasing the namespace, such as `const t = solution` and then `t.remind`
  - destructuring it in an assignment, `({ remind } = solution)`, or in a parameter's default, `function f({ remind } = solution)`
  - spreading it, `{ ...solution }`
  - `Reflect.get(solution, 'remind')`
  - `import('./solution')` and `require('./solution')`
- A local variable with the same name as a namespace import makes the rule report a missing export for a correct solution. The rule doesn't follow scopes, so what is read from that variable counts as imported. It happens only if the hidden test is written that way, and the problem's own test of its reference solution would fail first. Found by reading the code in ticket 17; not run.
- Once a problem provides packages, the user-file build that the missing-export rule makes needs them too, as the bundle does.
- A decorator in the hidden test or in the user's file fails at load with "SyntaxError: Invalid or unexpected token", because Chromium can't read it and the bundle isn't lowered. Targeting ES2022 in the bundle fixes it, but it would lower the user's code on every Run. Found by ticket 17's code review. Each case was run through the runner in Chromium on Dec 24 2026, as it is and with that target tried; the target was not kept.
- A log can be put under the wrong test in one case: a real timer that fires while a test that returned a promise is waiting logs under that test's name.
- A log can be put under a test that has just settled: one made as the user's own promise settles, when the hidden test returned that promise, or one made by a microtask that an `async` hidden test queued ("Inside a Run").
- The test output panel doesn't say that tests are on their way. Between pressing Run and the plan arriving it is blank. Since ticket 16 the test in progress is labelled "running"; rows still waiting their turn have no label.
- In the test output panel, a failed test's detail prints zero as `+0`, for example "expected 3 to equal +0". That is chai's own text, and chai does it inside arrays too. The console will print the same value as `0`, as Node does. Checked on chai 6.3.0.
- A raw stack can still show in the console in three cases. Found by ticket 13's code reviews, and each run through the console entry text module in Node 24.15 on Dec 23 2026:
  - A nested Error that has an inspect method of its own, or whose class does (`Symbol.for('nodejs.util.inspect.custom')`). The module finds Errors through that method, and the Error's own comes first.
  - A nested Error with a null prototype, or one from another realm (made with `node:vm` for the check). Neither inherits from the sandbox's `Error.prototype`, which is where the module puts its method.
  - An Error with a null prototype, or one from another realm (made with `node:vm` for the check), that is the call's only argument. `instanceof Error` is false for it, so the module doesn't take it for an Error logged alone, and it is formatted like the nested one above.
- A stack read as a string is shown raw. `console.log(err.stack)` passes a string and not an Error, so the entry's text is the stack as Chromium wrote it, and so is any string built from it. Found by ticket 14's code review, by reading the code; not run through the pad:
  - The sandbox formats a string argument as it is, and the page maps an event's error to frames but never its text.
  - Its places are in the compiled script, as `pad-run.js:line:column`, with the wrapper's two opening lines still counted. Frames in the hidden test and the runtime are in it too.
  - Only the stack's shape was run, in Node 24.15 on Dec 23 2026 with the same `new Function` and `sourceURL` wrapper: a throw on the script's first line read `at f (pad-run.js:3:22)`.
- A nested Error that is frozen or sealed prints as its name and message alone, `{ err: [TypeError: x] }`, and loses the rest of what Node prints for it. Its stack can't be replaced, so the console entry text module prints it itself and the formatter never sees it. Found by ticket 13's second code review, and each run through the module in Node 24.15 on Dec 23 2026:
  - Its own properties: Node prints `[TypeError: x] { code: 'E_BROKEN' }`.
  - Its `cause`: Node prints `[Error: outer] { [cause]: [TypeError: inner] }`.
  - The class name Node gives an Error of a subclass that sets no name: Node prints `[MyError: x]`, the module `[Error: x]`.
- The console cap covers only the eight console methods the pad's console shows: `log`, `info`, `warn`, `error`, `debug`, `dir`, `table` and `trace`. Any other method is neither counted nor stopped, so a loop of `console.count` or `console.group` can still flood DevTools. Read from the sandbox runtime in ticket 13's code review; not run.
- The 10,000-character cut can split an emoji. It cuts by UTF-16 code unit, so a character that takes two can lose its second half, and the entry then ends in a broken character before the marker. Run in Node 24.15 on Dec 23 2026.
- A deep stack loses its outer frames. Chromium keeps 10 frames of a stack by default, and nothing raises that. Run through the pad on Dec 23 2026 with a function that calls itself until it is 15 deep and throws there:
  - While loading, the console showed `RangeError: reached the bottom`, then `solution.ts:2:27` (the throw), then `solution.ts:3:10` (the call to itself) nine times.
  - Called from `debounce` in a test, each row showed the same 10 frame lines.
  - Both lost the 5 outer calls to itself and the call that started it: the top-level call while loading, and `debounce`'s own line in a test.
- An Error whose message holds a line shaped like a frame of the compiled script, such as `    at f (pad-run.js:5:3)`, gains a frame it was never thrown at, if that place maps into the user's file. Every line of the stack is read, the "name: message" lines at its top included. Found by ticket 14's code review, by reading the code; not run.
- The page doesn't check the shape of an event that carries the Run's identifier, so a malformed one breaks it. Only a file that forges messages to its own Run can send one, which is the trust model of O11. Run through the pad on Dec 24 2026:
  - A "load error" or "uncaught" with no error object throws in the runner's message handler, where the error is unpacked to map its frames. The event is lost and the pad stays up.
  - A "plan" with no tests, an event of an unknown type, and a "console" event whose text is an object each blank the whole pad.
  - Left open in ticket 15: ignoring them all needs a check on every event type.
- A revoked proxy prints the placeholder, `[unprintable value]`, where Node prints `<Revoked Proxy>`. Node can see inside a proxy and the package can't, so the package's `format` throws. Run in Node 24.15 on Dec 23 2026.
- The build output contains jsDelivr's address, `https://cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs`. It is an unused default inside `@monaco-editor/loader`, which `@monaco-editor/react` depends on. Found in `pnpm build`'s output on Dec 22 2026, with `@monaco-editor/loader` 1.7.0.
  - Nothing fetches from it, because the pad hands the loader its own Monaco, and the loader then returns before it would load a script.
  - The requests test covers that path in the dev build only, not in the build output.
  - Revisit if the wrapper is ever dropped for Monaco's own API, or if the app is ever hosted.
