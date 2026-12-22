## 2026-12-21

1. **S2 — chai does not give a separate message and detail**
   - Problem: chai 6.3.0 throws one string (`"fired before the wait elapsed: expected 1 to equal +0"`, error keys `message, actual, expected, showDiff, operator`), and cuts values at 40 characters (`expected [ 'first call argument', …(2) ] to deeply equal …`), so story 35's "raw expected and actual values" fails for the argument arrays in test 2.
   - Change: say how detail is produced (for example from the error's `actual` and `expected` through the console formatter, or by stripping the known prefix), whether truncation is turned off, and correct the example.
   - Spec: "A failed assertion produces: message (the assertion's own message) and detail (chai's generated text, for example "expected 1 to equal 0")."

   Verdict: accepted. Detail is chai's text with the assertion's own message stripped from the front, and truncation turned off. Example corrected.

2. **S2 — A missing export is not a compile error in esbuild when the file has no exports**
   - Problem: deleting `export`, or running an empty draft (which the spec allows: "including an empty one"), builds with only a warning and then fails all eight tests with a TypeError; only a renamed export in a file with other exports errors.
   - Source: esbuild changelog: "Importing a named import from an empty CommonJS file gives you undefined", rewritten to `void 0` "with a warning generated about `name` being missing".
   - Change: state that the runner turns that warning into the compile error (or checks the contract's export names itself), and make the test fixtures an export-less file and an empty file.
   - Spec: "A missing `debounce` export is a compile error, because the hidden test imports it by name."

   Verdict: accepted. The runner turns esbuild's missing-import warning into a compile error that names the export. An export-less file and an empty file are fixtures.

3. **S2 — Bank text has no home in the manifest**
   - Problem: the bank's Contract line ends "**Defaults: `leading: false`, `trailing: true`.**", which the hidden tests depend on, but it fits no manifest field. It cannot sit in `contract`, because the starter must contain that string exactly.
   - Also: Core line 1 contains `**last**`, which the backtick-only helper would show as asterisks, and Tags and Shape are neither moved nor on the keep list.
   - Change: add a field (or a prompt sentence) for the defaults, say what happens to bold, and add Tags and Shape to what the bank entry keeps.
   - Spec: "| contract | string | the bank entry's signature, moved verbatim |" and "the design notes the pad never shows (design bar, traps, stretch, redirects, warmups, "seen at")".

   Verdict: accepted. A "contract notes" manifest field, a list of strings shown under the signature, holds the defaults line. The text helper renders bold as well as code spans. Tags and Shape join what the bank entry keeps.

4. **S2 — Slice 2 is several slices, and slice 1b's demo cannot show a stop**
   - Problem: slice 2 carries a problem folder with eight tests and four or more wrong solutions, a bank edit, three installs, two config approvals, the test API, the clock, the import rule, four events, the Run view, the tests panel and grouping. Separately, before "tests done" exists, every Run in 1b reads "Running…" then "Sandbox stopped after 5 s", the same as `while (true) {}`.
   - Change: split slice 2 in the spec (runtime test API and clock on a one-test fixture; the JSU-1 folder and bank edit; Run view and tests panel), and give 1a/1b an event or status for "file finished loading".
   - Spec: "| 2 | JSU-1's folder, the bank's JSU-1 entry cut down to a pointer and its design notes, the test API with the runner-owned clock, the import rule, the tests panel, console grouping |".

   Verdict: accepted. Slice 2 is split into 2a, 2b and 2c, and 1a and 1b get a "loaded" event and status so the demo can tell a stop from a normal Run.

5. **S3 — D1 says the spike proved a design the spike did not try**
   - Problem: the no-network policy, the runner-owned clock and compile-time import rejection are all new, so D1's Why overclaims. Slice 1b is also the first time `default-src 'none'` meets `new Function` and `srcdoc`.
   - Source: spike notes: "**Network is open.** Nothing stops user code calling `fetch`… a CSP `<meta>` in `srcdoc` could close it. Not added."
   - Change: reword D1's Why to separate what was proven from what is new, and name how the policy is delivered (a meta tag in `srcdoc`).
   - Spec: "**Why:** proven by the runner spike." and "in a way the spike didn't foresee".

   Verdict: accepted. D1's Why separates what the spike proved from what is new, and the policy is delivered by a meta tag in `srcdoc`.

6. **S3 — Console errors cannot carry frames, and nested errors leak the raw stack**
   - Problem: the console event has no field for the page to map frames from, and under the `util.format` rule Node prints the full stack for `{ err }`, `[err]` and `'failed', err` (checked locally), which shows compiled-script positions.
   - Change: add an optional error or frames to the console event, and define what an Error prints as when nested or mixed with other arguments.
   - Spec: "| console | level, text, test name or none |" and "An Error passed directly to a console method is shown as its name and message, plus its frames… Its raw stack text is never shown".

   Verdict: accepted. An Error passed directly prints name, message and mapped frames. An Error nested in another value or mixed with other arguments prints name and message only, never the raw stack. The console event carries an optional error.

7. **S3 — Test attribution is undefined for asynchronous work**
   - Problem: an unhandled-rejection event is delivered after the synchronous tests have all run, and a top-level real timer can fire while an async test is awaiting. "The test running at the time" then names the wrong test, against story 46, and nothing says whether an uncaught error with a test name changes that test's result.
   - Change: define attribution (for example only synchronous work inside the test body; rejections and timer callbacks always "none") and state that uncaught errors never alter a test row, or that they do.
   - Spec: "| uncaught | error, test name or none | An uncaught error or unhandled rejection outside a test's own result. |"

   Verdict: accepted. A log is attributed to a test only while that test is in progress, from its start until it settles. Uncaught errors and unhandled rejections are always attributed to none and never change a test row. The imprecision for a real timer firing during an async test is in Known gaps.

8. **S3 — Stories 13, 14, 17, 18 and 20 have no test**
   - Problem: the smoke test reads a pre-seeded draft and clicks the button. A pad that never writes a draft, never resets, breaks on a storage error, loads Monaco from a CDN (the `@monaco-editor/react` loader's default) or inserts a line on Cmd+Enter (Monaco's own binding, from memory) still passes everything.
   - Change: add draft-store tests (write, restore, reset, storage throws), drive one Run by the shortcut and assert the editor text is unchanged, and assert no request leaves the page's origin.
   - Spec: "It mounts the real pad, presses Run on the starter and sees eight failed rows. It then mounts with the reference solution saved as the draft, presses Run and sees eight passed rows."

   Verdict: accepted. Draft tests added (write, restore, reset, storage throws), one Run is driven by the shortcut with the editor text asserted unchanged, and no request may leave the page's origin.

8 more dropped: S3, S3, S3, S3, S3, S3, S3, S3

- The once-per-Run deviation is recorded only in the spec, while `docs/product.md` still says each test gets a fresh module instance.
  - Verdict: applied. `docs/product.md` now points to the recorded deviation.
- DevTools pass-through continues past the cap during a logging infinite loop.
  - Verdict: applied. Pass-through to DevTools also stops at a cap.
- "Time limit" is on the glossary's don't-say list for Window.
  - Verdict: applied. The sandbox's 5-second stop has its own glossary term, Cutoff, used throughout the spec.
- A breakpoint in user code against the 5 s wall-clock limit is not covered.
  - Verdict: applied. Slice 1b checks it and records the result; it is in Known gaps until then.
- Story 58 is absolute, but self-navigation of the iframe is not blocked.
  - Verdict: applied. Story 58 reworded; self-navigation is in Known gaps.
- Tailwind's default palette stays usable, so story 66 is unenforced.
  - Verdict: applied. The default colour palette is reset.
- Where `clock`'s types come from for `@sinonjs/fake-timers` is unstated (unverified).
  - Verdict: rejected. Unverified.
- Hidden-test source is one click from any DevTools log line and is not in Known gaps.
  - Verdict: applied. Added to Known gaps.

Reviewer's note on what was checked: the installed chai 6.3.0, local Node 24.15 and esbuild's changelog. Registry versions and Monaco 0.58.0's behaviour were not checked.
