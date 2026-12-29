# Trace tools

Throwaway scripts from ticket 15 (Dec 2026). They trace a full `pnpm test`: which process each
sandbox was put in, how long it took to start, and how much CPU each renderer used.

Run them from anywhere with `node`. Output goes to `out/` here (about 45 MB for a full traced run),
and is safe to delete. `<label>` is any name you pick; the same label overwrites the last run.

## Trace a run, then read it

```sh
cd scripts/measure/trace-tools
node tracesuite.mjs base1        # one traced `pnpm test`, about 20 s
node starts.mjs base1            # the summary
node failing.mjs base1           # only useful if a test failed
```

To trace one file, add it, as its path from the repo's root:
`node tracesuite.mjs one src/runner/runner.browser.test.ts`

| Script | What it does |
|---|---|
| `tracesuite.mjs <label> [test files]` | Runs `pnpm test` with Chromium's `navigation` trace on, and samples `ps` about every 0.5 s. |
| `preload.cjs` | The Playwright preload. `tracesuite.mjs` loads it for you. It adds the trace flags when Playwright starts the browser, so no config changes. |
| `starts.mjs <label>` | Pass or fail, sandbox start times from 8 to 14 s and 15 to 22 s into the run, sandboxes that reused a process, and the most renderers busy at once after 13 s. |
| `failing.mjs <label>` | For each failed test: its sandboxes, their processes, and what ran in those processes before. Then every sandbox that reused a process. |
| `traced.mjs <label> [smoke]` | The analyser the two above import. Alone it prints sandbox counts. With `smoke` it also checks that sandboxes line up with tests. |

## Sample CPU only, with no trace

```sh
node sample.mjs plain            # one `pnpm test`, sampling ps
node sample.mjs loaded 4 14 24   # the same, with 4 spinning node processes from 14 s to 24 s
```

It prints the result. The samples and each test's times go to `out/raw-<label>.json`: `samples` is
a list of `{ t, cpu }`, where `cpu` is CPU seconds so far by process id. No script here reads it.
`starts.mjs` and `failing.mjs` need a traced run.

## Drive the pad itself: `leak/`

These start their own browser, run code in a built copy of the pad, and watch the renderers with
`ps`. They answer "how long does a stuck Run's process stay?" and "can a new Run land in it?".

Build the pad first, from the repo's root. Build it again after any change to the app:

```sh
pnpm exec vite build --outDir scripts/measure/trace-tools/leak/pad-dist
```

Then, for example, `node scripts/measure/trace-tools/leak/ends.mjs`:

| Script | What it does | Browser |
|---|---|---|
| `measure.mjs` | One normal Run, one stuck Run watched for 3 minutes, three stuck Runs in a row, then a reload and a tab close. CPU per renderer every 2 s, also written to `leak/out/`. About 6 minutes. | your Chrome |
| `measure2.mjs` | Does a reload or a tab close free a stuck renderer sooner than doing nothing? Three stuck Runs, twice each way. About 6 minutes. | your Chrome |
| `chromium.mjs` | One stuck Run with Playwright's default flags and with seven removed, twice each. | test browser |
| `ends.mjs` | When does the renderer go if its loop ends by itself? Loops of 6, 7 and 8 s, twice each, and one endless. | test browser |
| `share.mjs <limit> <delay> <trials> [dump]` | The process-limit trial: a stuck Run, then a normal one `<delay>` seconds after it stops. Reads the trace to say whether they shared a process. `<limit>` is Chromium's renderer process limit, 0 for none. `dump` saves the trace to `leak/out/`. | test browser |
| `share.sh` | The four cases in ticket 15's table, five trials each: limit 1 or none, 0 or 12 s later. | test browser |

- The two that use your Chrome open windows of their own, with a fresh profile. They expect to be
  the only Playwright-driven Chrome.
- Don't run the test-browser ones while another Playwright test browser is running. `chromium.mjs`
  and `share.mjs` stop with an error, but `ends.mjs` may watch the wrong browser.
- All of them serve the pad on port 4321 with `vite preview` (`servePad.mjs`), and open JSU-1 at
  `/orbit/JSU-1`, its URL since ticket 23. Only one can run at a time. If one is killed early, a
  `vite.js preview` on port 4321 may be left running.
- They look for the pad's own words, such as "Stopped after 5 s: your file was still running or paused".
  Ticket 16 plans to change that text, and they will then time out until it is updated here.

## 20 Runs in 20 s: `twenty-runs.mjs`

From ticket 24. Presses Run once a second in a built pad, with a second sandbox per Run standing in for the
Preview, and prints start times and renderer counts. About 40 s. Build the pad first, as above:

`node twenty-runs.mjs <chromium or chrome> <built pad's folder> <script for the second sandbox>`

## Good to know

- macOS only: they rely on its `ps` and its clock (read through `python3`).
- Run one at a time, and don't run other tests meanwhile. The `ps` sampler counts every Playwright
  renderer on the machine.
- The 15 to 22 s window was picked for a suite that ends at about 19 s. Change it in `starts.mjs` if
  the suite's length changes.
- "never loaded 1" showed up in a green run too, probably a test that discards its Run at "started".
  So on its own it doesn't point to a failure.
- They read Chromium's internal trace names, which a Playwright upgrade can change. If `starts.mjs`
  shows 0 sandboxes, that is why. Last checked with Playwright 1.66.1, Chromium build 1260.
- What the numbers meant: ticket 15's Notes, "The stuck-sandbox leak".
