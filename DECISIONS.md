# Decisions

Decisions about this project that someone could reasonably reverse: module boundaries, data model,
dependencies, external services.
Accepted entries are not edited; supersede them with a new entry.
Format: decision / why / cost / rejected alternative / revisit when.
Agents: read this before any architectural change. An agent may draft an entry; the human approves it
before it is committed. Append, never rewrite.
Rules about how the agent works live in `CLAUDE.md`. Their reasoning lives in the ai-harness-template
repo's `DECISIONS.md`.

<!-- First entry is D1. Copy this shape:
## D1 — <decision in a few words>
- **Date / status:** YYYY-MM-DD / proposed | accepted | superseded by Dn
- **Decision:**
- **Why:**
- **Cost:**
- **Rejected alternative:**
- **Revisit when:**
-->

## D5 — Tests run in two Vitest projects: Node and headless Chromium
- **Date / status:** 2026-12-19 / accepted
- **Decision:** pure logic is tested in Node. The runner and the mounted-pad tests run in Vitest's browser mode with Playwright's Chromium. Both run on every `pnpm test`. Adds `@vitest/browser-playwright` and `playwright`.
- **Why:** a sandboxed iframe only behaves like one in a real browser, and the agent can't start a dev server; Vitest starts and stops its own.
- **Cost:** a browser download on each machine; slower tests; only Chromium is checked.
- **Rejected alternative:** jsdom (no real sandbox); Playwright end-to-end tests against a preview server.
- **Revisit when:** `pnpm test` takes more than about 30 seconds, or another browser must be supported.

## D6 — The app's UI uses Tailwind with a fixed set of theme tokens
- **Date / status:** 2026-12-19 / accepted
- **Decision:** Tailwind 4 styles the app. Colour and font come only from eleven named tokens in one theme file.
- **Why:** the human's choice; the later cosmic theme then changes values in one place.
- **Cost:** a build plugin and a second styling vocabulary next to Monaco's own theme.
- **Rejected alternative:** plain CSS files.
- **Revisit when:** `base-theme` (feature 7) needs tokens this set doesn't have.

## D1 — The runner compiles in the page and runs in a fresh sandboxed iframe
- **Date / status:** 2026-12-19 / accepted
- **Decision:** esbuild-wasm bundles the user's file with the hidden test in the page. Each Run uses a new iframe (`sandbox="allow-scripts"`) with the runtime inlined and a no-network Content Security Policy, delivered by a meta tag in `srcdoc`. Results return by `postMessage`.
- **Why:** no server is needed in v0, and an infinite loop or a crash can't harm the page.
  - Proven by the runner spike, in Chromium: esbuild-wasm compiling in the page; a fresh `sandbox="allow-scripts"` iframe with the runtime inlined in `srcdoc`; results over `postMessage`; the page staying responsive through `while (true) {}`, with a 5 s stop removing the iframe.
  - New in this feature, not tried by the spike: the no-network policy (the spike left the network open); the runner-owned clock (in the spike the hidden test installed fake-timers itself); rejecting unknown imports at compile time (the spike failed them at run time).
- **Cost:** a 14 MB wasm download on first load; the runtime is re-parsed every Run; user code shares a realm with the test runner, so a pass can be forged (open decision O11).
- **Rejected alternative:** running code on a local server (no server exists in v0); `sucrase` (no bundling); an iframe served by Vite (needs an open CORS setting).
- **Revisit when:** a pass must be trustworthy, or a problem needs real Node APIs.

## D8 — Browser tests run in full Chromium, not Playwright's headless shell
- **Date / status:** 2026-12-22 / accepted
- **Decision:** the Chromium test project launches Playwright's full Chromium build in its new headless mode (`channel: 'chromium'` in `vitest.config.ts`), not the default headless shell. This narrows D5; the rest of D5 stands.
- **Why:** the headless shell runs a sandboxed iframe in the page's own process. A sandbox stuck in `while (true) {}` froze the test page there, the cutoff never fired and `pnpm test` hung. Full Chromium gives the sandbox its own process, as desktop Chrome does, and D1's claim that an infinite loop can't harm the page rests on that.
  - Probed on Dec 21 2026 with Playwright 1.66.1 (Chromium 161): the headless shell froze; the shell with `--site-per-process` stayed responsive; full Chromium stayed responsive.
- **Cost:** tests depend on the full Chromium build being installed (it was already in Playwright's download on this machine). Its start-up cost was not measured on its own; the whole suite ran in about 5 seconds on Dec 22. If the option is ever removed, the infinite-loop tests hang the run and do not fail.
- **Rejected alternative:** the headless shell with `--site-per-process` (the smallest change, but the shell stays a different build from the browser the user runs); dropping the infinite-loop tests and checking by hand.
- **Revisit when:** Vitest or Playwright changes its default headless browser, or the suite's start-up time starts to matter.

## D9 — The no-network policy stays
- **Date / status:** 2026-12-22 / accepted
- **Decision:** the no-network Content Security Policy from D1 is kept after ticket 04, and nothing is deferred to feature 3. D1 stands as written; this records the result of trying the policy it lists as new.
- **Why:** the policy was tried in ticket 04 and the runner works under it. Every runner and pad test from before the ticket passes with the policy in place and the sandbox attributes unchanged. `fetch` from user code is rejected and an image request never loads (commit 9fa51b0, PR #4).
- **Cost:** resource requests from user code (`fetch`, XHR, images, scripts, styles) are blocked, so a later feature that needs one has to change the policy on purpose. The policy doesn't stop the sandbox navigating itself, which still sends one request (the spec's "Known gaps"). Only Chromium was checked.
- **Rejected alternative:** deferring the policy to feature 3, which the spec's stop-and-defer rule kept ready in case the policy broke the runner. It didn't.
- **Revisit when:** feature 3 settles where the mock API runs (open decision O2): the real-server route means allowing that one origin.

## D2 — Problems are folders with a TypeScript manifest, and the bank becomes their table of contents
- **Date / status:** 2026-12-19 / accepted
- **Decision:** each problem is a folder of real files with a typed manifest. When a problem is implemented, the text its manifest carries is cut from the question bank. The bank entry keeps the ID and title, a pointer to the manifest, and the design notes the pad never shows. Problems not yet implemented keep their draft text in the bank until they are built.
- **Why:** real files get editor support and type-checking. With each piece of text in one place, the pad and the bank can't disagree.
- **Cost:** until every problem is built, the bank is a mix of pointers and full draft entries. A problem's title appears in both places.
- **Rejected alternative:** parsing the bank's markdown at build time. Keeping the text in both places with the manifest winning (this entry's first draft, dropped on Dec 21 because it left room for drift).
- **Revisit when:** the bank browser (v2) needs to load problems the app hasn't implemented. A possible follow-up once this feature has proven the manifest's shape: a one-off chore that converts every remaining bank entry into a draft manifest by script, so the bank is only a table of contents.

## D3 — `no-explicit-any` is off for problem files only
- **Date / status:** 2026-12-19 / accepted
- **Decision:** one lint rule is exempted for the problems area. Starters are also outside ESLint and `tsc`, because an unfinished starter can't pass unused-parameter checks.
- **Why:** contracts are written as an interviewer would give them, `any` included, with no lint-disable comments in starter code.
- **Cost:** problem files can use `any` unnoticed; starters are checked only by tests.
- **Rejected alternative:** rewriting contracts to avoid `any`; lint-disable comments in the files.
- **Revisit when:** a problem file other than a contract starts leaning on `any`.

## D4 — No Zod until data arrives at run time
- **Date / status:** 2026-12-19 / accepted
- **Decision:** v0 validates problem data with the TypeScript compiler only. Zod arrives with the first data read at run time (v1's attempt log).
- **Why:** every problem in v0 is compiled into the app, so the compiler already checks it.
- **Cost:** nothing validates the data at run time.
- **Rejected alternative:** Zod schemas for manifests now.
- **Revisit when:** problems or attempts are loaded from a file, a database or a network call.

## D7 — Console output is formatted by `node-inspect-extracted`
- **Date / status:** 2026-12-19 / accepted
- **Decision:** the console's entry text comes from `node-inspect-extracted`'s `format`, so it matches what Node prints. No hand-written formatter.
- **Why:** output should look like the terminal the user knows. A hand-written formatter would differ from Node wherever Node wraps a value, and Node wraps any array of more than six items.
- **Cost:** one more dependency inside the sandbox runtime; its known limits (Promise state, WeakMap and WeakSet contents); it may trail the local Node's formatting.
  - Found in ticket 13 (Dec 23 2026): the package has no option that leaves an Error's stack out. To keep raw stacks off the console, the console entry text module replaces each Error's stack with its name and message while a call is formatted, and puts it back afterwards.
- **Rejected alternative:** a hand-written formatter matching Node only for one-line values (the grill's first answer, reversed on Dec 19).
- **Revisit when:** the package falls behind Node in a way the user notices, or the runtime's size becomes a problem.

## D10 — The missing-export rule compares real exports with the hidden test's imports
- **Date / status:** 2026-12-24 / accepted
- **Decision:** the compiler finds a missing export before it bundles. It builds the user's file alone and takes its export list from esbuild's metafile, counting none when esbuild reads the file as CommonJS. It strips the hidden test's TypeScript with esbuild and reads the names it imports from `./solution` with acorn (8.19.2, a new dependency): named and default imports, and a namespace import's reads and destructuring. Each imported name the file doesn't export is a compile error.
- **Why:** ticket 17. Matching the prose of esbuild's messages missed a default import, a namespace read and every file esbuild reads as CommonJS, and an esbuild upgrade that rewords a message would reopen the gap. esbuild's metafile lists a file's exports but not the names another file imports.
- **Cost:** one more dependency in the page's bundle; one more esbuild build and one transform per Run.
  - Some reads from a namespace import aren't followed. Each compiles, and a missing export read that way fails at run time: a computed key (`solution[k]`), aliasing, destructuring in an assignment or a parameter's default, spread, `Reflect.get`, `import('./solution')` and `require`.
  - A local variable with the namespace's name makes the rule report a missing export for a correct solution, because scopes aren't followed. It depends on how the hidden test is written, and the problem's own reference-solution test would fail first.
- **Rejected alternative:** a list of imported names in each problem's data, kept honest by a Node test using TypeScript's compiler API; pointing the hidden test at a stand-in with the real export list and reading esbuild's messages by id and location (still reads messages, and a missing-export error has no id).
- **Revisit when:** esbuild's metafile lists the names a file imports, or a hidden test needs a computed namespace read.

## D11 — A Run's cutoff counts from its sandbox's sign of life, and a start limit covers a sandbox that never comes up
- **Date / status:** 2026-12-24 / accepted
- **Decision:** the sandbox sends "started" as its runtime takes the request, before any user code runs. The cutoff (5 s) counts from when the page hears the first "started"; a later one is dropped. Until then a start limit (10 s) runs, and if it is reached the Run ends with "did not start" and the pad says "The sandbox did not start. Press Run to try again." The runner's tests run under a 5 s start limit and wait for a Run's own end, or poll under one limit derived from the start limit and the cutoff.
- **Why:** ticket 21. A sandbox needs a new browser process, and its start took 0.01 s to 0.89 s, longer under load. That time came out of the cutoff, so a short test cutoff could run out before the sandbox said a word, and a sandbox that never started was reported as "your file did not finish loading". 20 of 60 full test runs failed, each on a 1-second wait or a short cutoff that ran out before the sandbox's first event.
- **Cost:** a Run can last up to the start limit plus the cutoff, 15 s, before it ends. One more event in the Run interface. A file can still post events on its own Run's port (O11), but not restart the cutoff.
- **Rejected alternative:** longer test waits alone (they hide a slow start and leave the pad's cutoff and its message wrong); counting the cutoff from the iframe's `load` event (it comes before the runtime has taken the request, and a sandbox that never runs its script still loads).
- **Revisit when:** ticket 20 handles the process-limit case by retrying, or a sandbox that starts healthy takes over 1 s.

## D12 — A Debug Run has no cutoff
- **Date / status:** 2026-12-24 / accepted (decided in ticket 16's triage)
- **Decision:** a Run started with `cutoffMs: null` has no cutoff. Its sandbox lives until the Run is discarded: by Stop, by the next Run, or by the pad going away. It keeps the start limit. Only the Debug button starts one.
  - This narrows D11: its "up to 15 s" holds for an ordinary Run only. The rest of D11 stands.
  - D1 stands: the page stays responsive through a looping Debug Run, shown by ticket 16's runner test and hand check.
- **Why:** ticket 16. A breakpoint can be held for longer than 5 s.
- **Cost:** a looping Debug Run keeps a core busy until Stop or the next Run, and for about 10 s after. While paused, DevTools shows the hidden tests (the spec's "Known gaps").
- **Rejected alternative:** a switch that changes what Run does, because left on it would give every Run no cutoff.
- **Revisit when:** `modes-timer` decides whether Ascension offers a Debug Run (O5).

## D14 — The test sandbox is drawn in view, invisible and scaled to fit the window
- **Date / status:** 2026-12-26 / accepted
- **Decision:** the test sandbox is a 1280×800 iframe fixed at the window's top left, transparent, behind the pad and ignoring the pointer, scaled down when the window is smaller. The page lays it out as soon as it is added. Every problem gets it. Only a `react-ts` problem's may take focus (`allow="focus-without-user-activation"`).
- **Why:** focus, layout, `requestAnimationFrame` and `IntersectionObserver` must be real in tests (bank §0.5), and a `display: none` frame has none of them. Ticket 24 ran three placements at four window sizes, and only this one passed everything.
- **Cost:** the sandbox is really on the page, so it has to be kept from the Tab key and from screen readers. The scale uses CSS division of lengths, which older browsers drop. Without the immediate layout, 12 of 20 sandboxes in a fresh page started at 0×0, where `focus()` does nothing; no kept test catches that reliably.
  - 20 Runs in 20 s with two sandboxes each: every sandbox started within 42 ms in Chromium and 83 ms in Chrome, against D11's 1 s line. Renderers peaked at 14, from 4.
- **Rejected alternative:** off-screen (no animation frame ever fired, and observers never reported a scroll); in view but not scaled (an observer with no `root` saw the target 51% in view at 1,182 px wide and not at all at 900 px); a hidden `display: none` frame.
- **Revisit when:** Chromium changes how it throttles hidden or off-screen frames, or a test needs a different viewport.

## D22 — A suite-time budget per ticket replaces D5's 30-second line
- **Date / status:** 2026-12-26 / accepted
- **Decision:** D5's revisit line, "`pnpm test` takes more than about 30 seconds", is replaced by a time budget per ticket. The budget and what to do when it is passed are in `CLAUDE.md`, "Suite time". The rest of D5 stands.
- **Why:** the suite takes about 21 s (median of three on Dec 26: 20.4 s with 467 tests, 21.1 s with 477) and feature 2 adds many browser tests, so builds would halt on the 30 s line within the feature.
- **Cost:** three timed runs per ticket; the suite will get slower before it gets faster.
- **Rejected alternative:** keeping the 30 s stop; no budget at all.
- **Revisit when:** the suite-speed ticket lands, or the commit hook stops running the whole suite.

## D23 — Every sandbox allows forms, and the policy blocks where they go
- **Date / status:** 2026-12-26 / accepted
- **Decision:** every sandbox is `sandbox="allow-scripts allow-forms"`, and the Content Security Policy gains `form-action 'none'`. Changes D1 (the sandbox attribute) and D9 (the policy). The rest of both stands.
- **Why:** without `allow-forms` a form's `submit` event never fires, so no problem with a form could be solved. Ticket 24 ran a React form: with only `allow-scripts`, neither a click nor Enter reached `onSubmit`; with `allow-forms`, both did, through user-event and by real input. `allow-forms` alone let a form nobody cancelled send its request and replace the document. With `form-action 'none'` it sent nothing and the document stayed.
- **Cost:** one more sandbox permission, for `ts` problems too, so there is one policy and one attribute to reason about.
- **Rejected alternative:** a shim that fires `submit` itself (tests would check the shim, not the browser); telling problems not to use a form.
- **Revisit when:** feature 3 changes the policy for the mock API (O2), or a problem needs a form that really submits.

## D13 — The app routes with react-router
- **Date / status:** 2026-12-26 / accepted
- **Decision:** `react-router` maps URLs to the main menu, the pool lists, the pad and a not-found screen. Each problem has its own URL; an Ascension problem's URL uses its codename.
- **Why:** a second problem needs a way to open it, and features 5 and 6 add screens of their own. Grant's choice.
- **Cost:** a dependency and its upgrades; deep URLs need a server that falls back to `index.html`.
- **Rejected alternative:** a hand-rolled router on the History API: no dependency, but every later screen extends it by hand.
- **Revisit when:** a screen needs data loading the router can't give, or the router's upgrades start to cost more than it saves.

## D16 — A problem has several files, and drafts are kept per file
- **Date / status:** 2026-12-26 / accepted
- **Decision:** a problem folder holds starter and reference folders under real file names, wrong solutions holding only the files they change, and a hidden test that imports user files by `./Name`. The manifest lists the files and names the entry file. Drafts move to one key per file, with the old single-file key migrated once. Temporary: a one-line re-export beside the hidden test, one for each user file it imports, lets the hidden test type-check until ticket 30 (`.scratch/pad-react-preview/issues/30-type-rows.md`) decides whether the type checker's core replaces it. Extends D2.
- **Why:** React problems are written as several files, and the content skill needs the format final before it writes one. Read-only files wait for feature 3.
- **Cost:** a draft-key migration now and probably another in feature 5; every problem's files list must match its folders, checked by a test.
- **Rejected alternative:** one file per problem until feature 3 (React problems would be written twice); one draft key per problem holding every file.
- **Revisit when:** feature 3 adds read-only files, feature 5 needs a fresh draft per re-solve, or ticket 30 decides how hidden tests and wrong solutions are type-checked.

## D24 — The missing-export rule runs per user file and reads real exports from the build's code
- **Date / status:** 2026-12-27 / accepted
- **Decision:** the rule covers each user file the hidden test imports names from. Those files are the entry points of one build, in the esm format and without the hidden test, which also holds whatever user files they import. A file's exports are the names in the code esbuild writes for it, read with acorn, among those the metafile lists. The metafile still says when a file is CommonJS. A name the metafile lists and the code doesn't export gets "No export named X: it is re-exported from a file that does not export it." This narrows D10: "builds the user's file alone", "takes its export list from esbuild's metafile" and "`./solution`" no longer hold. The rest of D10 stands.
- **Why:** ticket 27. A Run takes several files (D16), and a hidden test imports more than one. For a TypeScript file the metafile also lists a name re-exported from a file that lacks it, because esbuild can't tell it from a type. The bundle then compiled, and the test failed with a `ReferenceError` on a name esbuild made up. Seen with esbuild-wasm 0.28.2 on Dec 27 2026.
- **Cost:** one acorn parse per imported user file per Run. The rule relies on esbuild writing a file's exports as `export { … }` lists; if an upgrade changes that, every Run reports missing exports and JSU-1's tests fail. A user's file that reads a name through another file's empty re-export still compiles and throws when the name is called (the spec's "Known gaps").
- **Rejected alternative:** `verbatimModuleSyntax` in the build's TypeScript options (tried: the metafile and the build were unchanged); following re-exports through the files with acorn (a second linker beside esbuild's); loading the user's files as JavaScript so that esbuild reports the re-export (a type re-exported without `type` is legal under the pad's type options, and would become an error).
- **Revisit when:** esbuild's metafile leaves out a re-export that finds nothing, or a user file's empty re-export needs a compile error too.

## D25 — A sliver of the test sandbox is always drawn, so its frames never slow down
- **Date / status:** 2026-12-28 / accepted
- **Decision:** the test sandbox stays where D14 put it, behind the app and scaled to fit the window, but at opacity 0.01, not 0. The app leaves a line 1 px high uncovered along the window's top edge, so the browser really draws part of the sandbox. It needs both: with either one alone the frames stay slow. The test sandbox hides the scrollbar of every element that scrolls in it, its page included, except inside a shadow root or an iframe in it, whose scrollbars still show; the Preview keeps its normal ones. This corrects D14: "transparent" no longer holds, and nor does its claim that this placement passed everything. The rest of D14 stands, its fixed size, scale, immediate layout and focus rule included.
- **Why:** Chromium slows an iframe to one frame a second once more than three of its frames in a row were never drawn. In the pad, under D14, none ever was. On Dec 27 2026, a hidden test that changed the page each frame got 4 or 5 frames in 2 s at every window size tried, in Chromium and in Chrome, and 121 with the strip at opacity 0.01. On Dec 28, at 1280×800, the strip at opacity 0 gave 5, and so did opacity 0.01 with the sandbox fully covered. Ticket 24 asked for only two frames of a still page, with nothing covering the sandbox, so it missed this. One of its tests then failed now and then, when a sixth frame came after the 5 s cutoff. Ticket 49, on the human's Mac on Dec 28: in real windows on three screens (`devicePixelRatio` 2 and 1, 60 to 144 Hz) and at half scale, in Chromium and Chrome, a test got 60 of 60 frames in all 60 Runs. In eight pads at once at 900×600, 0 of 4,797 Runs were slow, against 21 of 1,408 under D14.
- **Cost:** every screen a Run starts from has to leave the strip uncovered; a test in the mounted pad catches one that doesn't. The test page is on screen at 1% in that line. A sandbox that changes every frame now really draws: typing in a 60 Hz window, the median key took about 2 ms longer than under D14 in Chromium, in every round, and that is inside the spread of the no-sandbox baseline (2.5 ms). Chrome showed no consistent cost. It relies on how Chromium decides that a frame was drawn, which no standard describes. Hidden tests never see a scrollbar, on the page or in a scrolling element, though the Preview and a user's own window may show one. One inside a shadow root or an iframe in the sandbox still shows, so a hidden test that scrolls one may see a different layout on another machine.
- **Rejected alternative:** the sandbox above the app at opacity 0.01 (also 121 frames, but it then covers the editor, and all of it is on screen at 1%); a longer cutoff (the frames would still come once a second, so tests would pass slowly or not at all); leaving the scrollbar (positions differ by 15 px between machines, and with a mouse or a trackpad).
- **Revisit when:** the 60-frame test fails after a Chromium upgrade, a screen can't leave the strip uncovered, a problem needs to test a scrollbar, or a hidden test scrolls an element inside a shadow root or an iframe in the sandbox.

## D26 — This project runs the trial of Ship mode
- **Date / status:** 2026-12-28 / accepted as a trial
- **Decision:** Escape Velocity is the one project where the harness template's Ship mode is trialed. What the mode is, which rules it relaxes and when the trial ends are recorded in the template's own decision log (`ai-harness-template`, `DECISIONS.md`, "Trial: Ship mode in Escape Velocity"), not here. This repo changes one step at a time: CI and branch protection on `main` first, then each relaxed rule as its own change to `CLAUDE.md` or `.claude/settings.json`. Until such a change lands, every rule in `CLAUDE.md` applies as written.
- **Why:** this app is a tool to finish and use. Under the strict process the human approved dozens of prompts per slice without reading them and carried review output between agents by hand.
- **Cost:** for the length of the trial this repo's rules differ from the template's. An agent that reads "Ship mode" as permission before a rule's text changes would skip a stop that still applies; the Mode section in `CLAUDE.md` says so.
- **Rejected alternative:** recording the harness decisions here (they belong to the template); building the faster process in the template first (it would be designed from guesses, before any run).
- **Revisit when:** the trial ends: one unattended cloud run finishes cleanly, or one of the template entry's stop conditions is met.

## D17 — The sandbox policy allows inline styles
- **Date / status:** 2026-12-30 / accepted
- **Decision:** the Content Security Policy gains `style-src 'unsafe-inline'`. Everything else in D9 stays, and so does D23's `form-action 'none'`: no network, and `url()` loads in CSS stay blocked. Narrows D9.
- **Why:** CSS files and Tailwind's CSS reach the sandboxes as an inline stylesheet, which `default-src 'none'` blocks.
- **Cost:** user code can add inline styles freely, which is harmless in a sandbox with no network. Problems that need fonts or images can't have them.
- **Rejected alternative:** a stylesheet by URL (needs network); styles applied by script from a constructed stylesheet (more code, the same effect).
- **Revisit when:** a problem needs images, fonts or another loaded resource, or feature 3 changes the policy for the mock API (O2).

## D18 — Types are checked by the repo's TypeScript in a Worker
- **Date / status:** 2026-12-30 / accepted
- **Decision:** `typecheck` runs TypeScript 6.0.3 from the repo's own install in a Worker, through a small hand-written host. In a Run it checks the user's files and the hidden type test, never the hidden runtime test, under a 10 s limit. The compiler options are one list, shared by the Worker, Monaco and the content skill's machine check: strict, with unused locals and parameters allowed. Hidden files never reach Monaco. This also settles what D16 left to ticket 30: the repo's own tests will check each problem's hidden test and wrong solutions through the same core, and the one-line re-exports go. Ticket 52 does that.
- **Why:** it is the same compiler, with the same options, that the content skill's machine check uses, so the pad and the gate can't disagree, and the hidden type tests can't leak through the editor's autocomplete.
- **Cost:** about 9 MB of compiler script, loaded only for problems that check types; Monaco's TypeScript (5.9.3) may disagree with the rows on edge cases; type libraries, `csstype` included, are bundled as text and must follow the installed versions. `pnpm typecheck` is stricter than the pad about unused code, so a reference solution must pass both.
- **Rejected alternative:** Monaco's built-in TypeScript worker (a different version, and the hidden type test would sit in the editor's language service); `@typescript/vfs` (a new package for what a short host does).
- **Revisit when:** TypeScript or Monaco upgrades leave the two far apart, or the check's load time is felt.

## D19 — Tailwind's CSS is built in the page by the installed `tailwindcss`
- **Date / status:** 2026-12-30 / accepted
- **Decision:** for a problem that switches Tailwind on, the page pulls class names from the user's files and builds the CSS with `tailwindcss`'s `compile()` before either sandbox starts. The same CSS goes to both sandboxes.
- **Why:** styles exist before render, so they can't race the tests; nothing runs on `requestAnimationFrame`, which the fake clock fakes; no new package.
- **Cost:** the preview's Tailwind moves with the app's own, so upgrading one upgrades both; class names built at run time from pieces of strings aren't found (Tailwind's own rule).
- **Rejected alternative:** `@tailwindcss/browser` inside the sandbox: a new package, styles after render, and scheduling the clock can stall.
- **Revisit when:** `compile()` stops working in the page, or the app and the preview need different Tailwind versions.

## D20 — React problems use React Testing Library and user-event, in a second runtime
- **Date / status:** 2026-12-30 / accepted
- **Decision:** a React runtime with React's development build, RTL and user-event sits beside today's plain runtime, chosen by the problem's stack. Hidden tests reach them only through `pad:test`, with `render` in StrictMode and `user` wired to the clock when the problem requires it. The entry file mounts itself: in the preview, the runtime's `react-dom/client` wraps `createRoot` to report render errors.
- **Why:** hidden tests query by role and label and drive the real keyboard (bank §0.2); a `ts` problem shouldn't pay React's parse cost every Run.
- **Cost:** two runtime builds to keep; the development build of React ships inside a production build of the pad (as the spike found).
- **Rejected alternative:** one runtime for every problem; hidden tests importing the libraries directly.
- **Revisit when:** a problem needs a library the React runtime doesn't hold.

## D21 — The pad's panels resize with `react-resizable-panels`
- **Date / status:** 2026-12-30 / accepted
- **Decision:** the side panel, editor, Preview and bottom panel are resizable panels with minimum sizes, remembered sizes and collapse, from `react-resizable-panels`.
- **Why:** the user's call, for the CoderPad-like layout; dividers, keyboard resizing and remembered layouts are its whole job.
- **Cost:** a dependency and its upgrades.
- **Rejected alternative:** hand-built dividers.
- **Revisit when:** the layout needs something the library can't do.

## D15 — A Run starts two sandboxes from one compile: the tests, then the preview
- **Date / status:** 2026-12-30 / accepted
- **Decision:** each Run compiles once and starts a hidden test sandbox with the cutoff. When its tests finish ("tests done", or cut off after "loaded"), it starts a visible preview sandbox with no cutoff, kept alive by a watchdog that pauses while the tab is hidden. In an ordinary Run of a `react-ts` problem the test sandbox is removed first, so only one sandbox is alive at a time. The preview sandbox has D11's start limit too. D1 stands: a fresh iframe per sandbox.
  - A Debug Run turns off the cutoff and the watchdog. Its preview starts at "tests done", and its test sandbox stays alive until the Run is discarded (D12), so from then on the two share a thread. That is a recorded gap.
  - Narrows D11: a `react-ts` problem's ordinary Run ends its test sandbox at "tests done", not at the cutoff, and the preview has no cutoff in any Run. A `ts` problem is unchanged.
  - Changes D12: its "Only the Debug button starts one" now holds for the test sandbox only, since every Run's preview has no cutoff. Stop shows whenever a sandbox with no cutoff is alive (a Debug Run's test sandbox, or any Run's preview), not only in a Debug Run. A `ts` problem's ordinary Run still has no Stop.
- **Why:** a preview has to stay usable while the user clicks, and each test cleans up after itself, so what one sandbox leaves on screen is the last test's render, not the app. The two run one after the other because Chromium gives sandboxes that are on the page together one process: in ticket 24, while one looped for 2 s the other was silent for 2 s. An app in a loop would have frozen the tests while their cutoff counted.
- **Cost:** the Preview appears only after the tests, up to the 5 s cutoff later when one hangs. Late output from finished tests is lost on React problems. Each sandbox's process lingers about 10 s after removal; a preview stuck in a loop burns a core until the watchdog removes it and about 10 s after. Reload needs the last compile kept. The old sandbox must be removed before the new one is added, or the new one waits for the old one's loop.
- **Rejected alternative:** both at once, starting the preview at "loaded" (this entry's first draft, which wrongly counted two processes); one sandbox kept alive after the tests; a live preview that rebuilds as the user types (the user's call: code never runs half-typed). A separate process for each was not researched.
- **Revisit when:** later use shows slow starts, or a problem needs the preview and tests to share state.

## D27 — A second Claude reviews every pull request for bugs, on GitHub
- **Date / status:** 2026-12-31 / accepted as a trial
- **Decision:** `.github/workflows/bug-review.yml` runs Claude Code on each pull request from this repository. It looks only for bugs, and also reads the findings the builder skipped. It leaves one comment. During the trial its result never blocks a merge: an `auto` one waits for it to finish, and up to 10 minutes more if it found something. It runs on the human's Claude plan, through the repository secret `CLAUDE_CODE_OAUTH_TOKEN`.
- **Why:** the builder's own two reviewers check standards and the spec, not bugs, and the builder decides which findings count. Nothing read an `auto` ticket's final code before it merged.
- **Cost:** it uses the plan's limits on every change. The token lasts a year. Anyone who can push a branch here, an agent included, could write a workflow that reads it.
- **Rejected alternative:** Anthropic's Code Review (Team and Enterprise plans only); the Claude Code GitHub Action (needs a wider GitHub token, and does more than read); a reviewer started by the orchestrator (runs only while it does).
- **Revisit when:** ten pull requests have been reviewed. Then decide whether a serious finding should block an `auto` merge, whether hard tickets need another model, or whether to drop it.

## D28 — A ticket may update an exact count it made out of date
- **Date / status:** 2026-12-31 / accepted
- **Decision:** an agent may change an exact number or list in an existing test without asking when its own ticket is the only reason it is out of date. The new value must be as exact as the old one, and the pull request body lists it.
- **Why:** two of the first three parallel tickets stopped for this (`['Problem']` to `['Problem', 'Files']`, and 3 rows to 6). The second one came from two tickets meeting, so no ticket could have named it.
- **Cost:** a wrong count could be "corrected" to match a bug. The bug review and the list in the pull request body are what would show it.
- **Rejected alternative:** naming every such test in the tickets beforehand, which can't see a clash between two tickets; asking each time.
- **Revisit when:** a count is changed to match a bug.
