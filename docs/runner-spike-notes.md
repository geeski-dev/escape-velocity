# Runner spike: notes

> Copied on Dec 18 2026 from a throwaway spike built outside this repo. None of the spike's code lives here. These notes are the starting point for the runner in `docs/product.md`; versions and findings are as of that day.

**Answer: yes.** TypeScript and TSX typed into the page compile in the browser, run in an
iframe with `sandbox="allow-scripts"` (no `allow-same-origin`), and are tested there. Logs
and pass/fail come back over `postMessage`. Both cases pass, and deliberately broken
solutions fail.

Run it with `pnpm dev`. About 390 lines: `src/main.ts` (parent page),
`src/iframe-runtime.ts` (everything inside the iframe), `src/cases.ts` (starter code and
hidden tests), `vite.config.ts` (bundles the iframe runtime into a string).

## What was checked, and how

Checked by driving the page in Playwright's Chromium, against both `vite` (dev) and
`vite build` + `vite preview`. Nothing was checked in Firefox or Safari.

| Check | Result |
|---|---|
| Debounce case as shipped | 1 passed; three `console.log` lines arrive in the parent |
| Debounce with no debouncing at all | fails: "fired before the wait elapsed" |
| React case as shipped | 1 passed; both render logs arrive |
| React component that ignores the click | fails: `expected 'Off' to equal 'On'` |
| Syntax error | `COMPILE ERROR vfs:/solution.ts:3:0: Unexpected end of file`, nothing runs |
| Type error only (`const n: number = 'x'`) | passes; esbuild strips types (see "Type-checking" below) |
| Inside the iframe | `self.origin` is `null`; `parent.document`, `localStorage` and `document.cookie` all throw `SecurityError` |
| `while (true) {}` in user code | parent page stayed responsive, the 5 s timeout fired and removed the iframe |
| Component left on screen after the tests | clickable, and its `console.log` still reaches the parent |

Timing, same machine: the first run costs 170 ms (dev) to 390 ms (production build) to
start esbuild; after that compile is 4 to 20 ms and a whole run is 70 to 120 ms. The
debounce test never waits in real time.

## Compiler: esbuild-wasm 0.28.2

`esbuild.build()` runs in the parent page with a 20-line plugin that serves files from an
in-memory map (`/solution.ts`, `/solution.test.ts`). Relative imports resolve inside that
map; every bare import (`react`, `@testing-library/react`, ...) is marked external. Output
is one CommonJS script (`format: 'cjs'`, `jsx: 'automatic'`).

Why esbuild-wasm:

- It bundles, so the user's file and the hidden test become one script. Multi-file is
  already how the spike works, not a later add-on.
- Compile errors come back structured, with file, line and column.
- It handles TS and TSX with no extra packages.

The cost is a 14 MB wasm file (3.8 MB gzipped) and an async start-up. `sucrase` was the
alternative: 1 MB and synchronous, but it transforms one file at a time, so linking files
would be hand-written.

## How React, RTL and user-event got into the iframe

They are bundled ahead of time and inlined; the iframe fetches nothing.

1. `src/iframe-runtime.ts` imports React, react-dom, RTL, user-event, fake-timers and chai,
   and contains the test runner.
2. A small Vite plugin exposes `virtual:iframe-runtime`. When that module is loaded, the
   plugin calls Vite's own `build()` in library mode (`formats: ['iife']`, `write: false`)
   on the runtime file and returns the result as a string export.
3. The parent builds `srcdoc` with that string in an inline `<script>` and creates a fresh
   iframe for every run.
4. The compiled user script arrives by `postMessage` and runs through
   `new Function('require', 'module', 'exports', code)`. `require` is a lookup in a table
   of the pre-bundled modules.

Why not point the iframe at a Vite-served page: a sandboxed frame has origin `null`, module
scripts are fetched with CORS, and Vite's dev server only allows localhost origins by
default. It would need `server.cors: true`, which Vite's docs warn exposes your source to
any website.

Two details that matter:

- The runtime is built with `process.env.NODE_ENV` defined as `"development"`, in dev and
  in production builds. RTL needs React's `act`, which only exists in React's development
  build. A production bundle of the page therefore still ships development React to the
  iframe (confirmed in the build output).
- Each table entry is tagged `__esModule: true`, so esbuild's import helper gives user code
  the same default and named imports a real bundle would.

Size: the runtime is about 37,500 lines unminified. It is embedded in the parent's JS
chunk (1.8 MB, 345 kB gzipped) and re-parsed for every run.

## Test API and fake clock

- **Test API:** hand-rolled. `test(name, fn)` / `it` push onto a list; the runner awaits
  each in order, calls RTL's `cleanup()` before each one, and posts
  `{type: 'test', name, ok, text}`. No `describe`, no hooks.
- **Assertions:** chai 6 `expect`, exposed as a global.
- **Fake clock:** `@sinonjs/fake-timers` 15.5, imported by the hidden test through the
  `require` table. The debounce test does `FakeTimers.install()`, calls three times,
  `clock.tick(250)`, asserts one call with the last arguments, then `clock.uninstall()`.

## What broke along the way

1. **`esbuild.initialize is not a function`.** The package's `browser` entry is CommonJS.
   Fixed by importing `esbuild-wasm/esm/browser.js` explicitly.
2. **Focus does not work in the sandboxed iframe by default.** This is the big one.
   `element.focus()` was a silent no-op, so `user.type()` typed nothing and `user.tab()`
   left `<body>` active. Clicks were unaffected, which is why the required test passed
   anyway. The only hint was a browser console line: "Permissions policy violation:
   focus-without-user-activation is not allowed in this document".
   - Fix that worked: `allow="focus-without-user-activation"` on the iframe. The parent
     calling `iframe.focus()` before the run also worked.
   - Side effect of either: the iframe takes keyboard focus from the editor during the run.
     The spike hands focus back when the run finishes.
   - `document.hasFocus()` inside the iframe still reported `false` with the fix on.
3. **user-event hangs while the fake clock is installed.** RTL wraps every user-event call
   and then waits on `setTimeout(0)`. It only advances fake timers itself if a global
   `jest` exists. Without one the test never finishes. A probe passed with both of these
   in place:
   - `globalThis.jest = { advanceTimersByTime: (ms) => clock.tick(ms) }`
   - `userEvent.setup({ advanceTimers: (ms) => clock.tickAsync(ms) })`

   The spike does not include this shim, because the React case does not use the clock.
4. **RTL's `screen` needs `document.body` when the runtime script executes.** Moving the
   script into `<head>` made every `screen` query throw. It has to stay in `<body>`, where
   its 2 MB of source became part of `document.body.textContent`. The runtime now removes
   its own `<script>` element first thing.
5. **React's act environment flag.** RTL sets `IS_REACT_ACT_ENVIRONMENT` only when it finds
   `beforeAll`/`afterAll` globals. The runtime sets it itself, and clears it after the
   tests so clicking the leftover component does not warn.
6. **Inline script escaping.** `</script` and `<!--` inside the bundle are escaped before
   it goes into `srcdoc`.
7. **Build warning, harmless so far:** fake-timers imports Node's `util`, which Vite
   stubs out for the browser ("externalized for browser compatibility").

## Risks: multi-file problems

- **Resolution is hand-written.** Only relative paths with `.ts/.tsx/.js/.jsx` guessing.
  No `index` files, no `@/` aliases or tsconfig `paths`, no JSON, CSS or asset imports.
  Each is a decision plus a few lines, but none exist yet.
- **Unknown packages fail late.** Any bare import outside the table compiles fine and then
  throws "Cannot find module" at run time. The resolve hook could reject it at compile time
  instead.
- **Runtime errors do not point at user files.** Stack traces read
  `<anonymous>:45:60` (a position in the bundled script). Compile errors do carry file and
  line. Fixing this means inline source maps and mapping the stack before display.
- **No top-level `await`.** The output is CommonJS run through `new Function`. An ESM
  output would need `import()` of a blob URL inside the opaque origin; not tried.
- **Per-file semantics.** esbuild compiles each file on its own, as `isolatedModules`
  does, and reports no type errors.
- **Test results can be forged.** User code runs in the same realm as the runner and can
  post its own "pass" message or patch `expect`. Fine for practice, not for grading.
- **Network is open.** Nothing stops user code calling `fetch`. Since the iframe needs no
  network at all, a CSP `<meta>` in `srcdoc` could close it. Not added.
- **Infinite loops are only known to be survivable in Chromium.** The parent stayed
  responsive there. If another browser runs the frame on the parent's thread, the page
  freezes and the timeout cannot fire.
- **Fresh iframe per run** is simple and clean but re-parses the whole runtime each time.

## Risks: Tailwind in the preview

Nothing here was tried.

- **There is no build step in the iframe, and Tailwind normally is one.** Two routes:
  1. Tailwind's browser build, `@tailwindcss/browser` (4.3.5 on npm, 290 kB unpacked). It
     generates CSS at run time from the classes in the page, and a
     `<style type="text/tailwindcss">` block takes `@theme` and other custom CSS. Tailwind
     positions it for development and demos, not production. It would have to be inlined
     into the runtime string like everything else, or the iframe needs network access to a
     CDN.
  2. Generate the CSS in the parent and send it with the run message. Whether Tailwind 4's
     compiler runs in a browser outside that package was not looked into.
- **Tests and styles can race.** If CSS is generated after render, a test that reads
  computed style straight after `render()` may see the unstyled state.
- **Fake clock interaction.** fake-timers also replaces `requestAnimationFrame` and
  friends by default. If the Tailwind runtime schedules its work on those, styles would
  stall while the clock is installed. Narrowing `toFake` would avoid it.
- **Preflight** resets default button, heading and list styles, so the preview looks
  different from the unstyled one a user sees today.
- **Fresh iframe per run** means Tailwind restarts on every run.

## Notes only: type-checking user code in the browser as a test

Not built. esbuild only strips types, so a type error passes today (checked).

The shape: a type-check step in the parent, off the main thread in a Worker, whose
diagnostics are reported as one more test result ("type-checks") next to the ones from the
iframe. It does not need the sandbox, since it analyses the code without running it, and it
can run in parallel with compile and run.

Two ways to get a checker:

1. **The JS-implemented compiler plus `@typescript/vfs`** (1.6.6 on npm). Build a
   `Map` of file paths to contents holding the user's files, the hidden test, the
   `lib.*.d.ts` files, and `.d.ts` files for React, RTL and the test globals. Create a
   virtual environment over it and ask the language service for semantic diagnostics per
   file. On each edit, update one file and re-ask. The API names are from memory, not
   re-checked in this spike.
   - Caveat: `typescript@latest` is now 7.1.2, the native compiler. Its root export is a
     version stub, so this route needs a pinned older, JS-implemented release.
2. **TypeScript 7's own wasm build.** The 7.1.2 package lists a `./wasm` export, alongside
   `./sync`, `./async` and `./fs`. The project's tests show an API that takes in-memory
   files, opens a project snapshot and calls `program.getSemanticDiagnostics([...])`. Its
   README still marked the API "not ready" in the docs I could reach. The wasm entry was
   not opened or run.

Costs either way:

- Several MB of compiler plus `.d.ts` files to ship and keep cached.
- Type declarations must be bundled as text for every package in the `require` table, and
  kept in step with the versions in the runtime.
- The hidden test's own types leak into error messages unless diagnostics are filtered to
  the user's files.
- A decision is needed on whether a type error blocks the run or is just another failed
  test.

## Notes only: where a fetch shim driven by the fake clock would sit

Not built.

**Place:** inside `src/iframe-runtime.ts`, installed before the user bundle is evaluated,
between console capture and the `require` table. It replaces `globalThis.fetch`, and is
handed to hidden tests as one more entry in the table (for example `spike:fetch`), so a
test can declare routes: method, URL, status, body, delay.

**How the clock drives it:** the shim resolves each response with
`globalThis.setTimeout(resolve, delay)`, looked up at call time and not captured when the
runtime loads. With the fake clock installed, that timer belongs to the clock, so the
response arrives only when the test advances time.

Things to get right:

- Tests need `await clock.tickAsync(ms)`, not `clock.tick(ms)`. A fetch is a chain of
  promises, and only the async variant lets them settle between timers.
- With React, the tick that delivers a response causes a state update, so it belongs
  inside `act`: `await act(() => clock.tickAsync(300))`.
- Return real `Response` objects; the constructor is available in the iframe.
- Honour `AbortSignal` by rejecting with an `AbortError`, or debounce-plus-cancel
  exercises cannot be tested.
- Unmatched requests should reject loudly and never fall through to the network. The CSP
  mentioned above is the backstop.
- Reset routes in the same per-test spot that calls RTL's `cleanup()`.
- RTL's `waitFor` under a fake clock depends on the same `jest` global as item 3 in "What
  broke". The click probe passed with that shim; `waitFor` itself was not tried.
- `XMLHttpRequest` is a separate API and would need its own shim if problems use it.
