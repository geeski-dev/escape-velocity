# 20: A Run whose sandbox did not start tries again by itself

*Rewritten Dec 25 2026, after ticket 21 merged (PR #20). Ticket 21 took over what used to be this ticket's core: the sandbox's own sign of life, the cutoff counted from it, and a true message when a sandbox never starts. What is left here is the wait and the retry. Low urgency: decide at the bug bash whether to build it.*

**What to build:** When a Run's sandbox does not come up, the pad waits and tries again by itself, and says that it is waiting. Today the Run ends after the 10 s start limit with "The sandbox did not start. Press Run to try again." That message is true, but the user has done nothing wrong and should not have to press Run twice.

**Blocked by:** 21 (merged), 16 (its Stop button ends stuck Runs too, and leaves the same kind of process behind)

**Status:** draft, in two parts. Part 1 is measuring and ends in a stop-and-tell. Part 2 is built only after the human answers.

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`. Read ticket 15's Notes ("The stuck-sandbox leak") and ticket 21 first: they are the evidence for everything below.

**What is known:**

- A removed sandbox's process stays for about 10 s. If its file is stuck in a loop it spins a core for that time, then exits by itself (ticket 15).
- At the renderer process limit, a new sandbox can be put in a stuck one's process. It never starts. With `--renderer-process-limit=1`, a normal Run right after a stuck Run's "stopped" reported nothing, 5 of 5. Started 12 s later it passed, 5 of 5 (ticket 15).
- Since ticket 21, such a Run ends as "did not start" at the start limit, 10,000 ms. The limit is 10 s because the stuck process lasts about that long.
- Everyday Chrome did not get near the limit in the one run traced: 156 sandboxes went into 156 processes, with more than 120 renderers alive. So this case looks rare.
- A healthy sandbox starts in 0.01 s to 0.03 s on a quiet machine, and took up to 0.89 s with ten stuck ones spinning (ticket 15).

**Part 1: measure, then stop and tell.** Throwaway scripts, not committed. Results go in this ticket's Notes in one docs commit.

With the limit forced to 1 and one stuck Run just stopped:

- [ ] Does the `load` event fire for an iframe put in the stuck process? Is there any sign the page can read that tells it from a slow start?
- [ ] When that silent iframe is removed, when does the stuck process exit: still about 10 s after the first stop, or later? Does putting an iframe in a stuck process keep the process alive? If it does, a simple retry loop would make things worse.
- [ ] Make a silent sandbox, remove it, then make another 12 s after the stuck Run's stop. Does that one start?
- [ ] The same three after a Debug Run ended with Stop (ticket 16).
- [ ] Best effort: what is the renderer process limit on this machine with no switch set, and does everyday Chrome with many tabs open reach it?

Then stop and tell the human: the numbers, whether this is worth building, and a design for part 2 that fits them.

**Part 2: the expected shape.** The measurements may change it; say so in the stop-and-tell if they do.

- [ ] A sandbox that shows no sign of life within a short threshold does not end the Run. The runner reports that it is waiting, the pad's status says so in plain words (proposed: "Waiting for the last Run's sandbox to shut down…"), and the runner tries again with a fresh sandbox until one starts.
- [ ] The threshold is set from the measurements. It must not trip on a slow but healthy start (0.89 s was seen under load).
- [ ] Waiting never keeps a stuck process alive longer than it would have lived.
- [ ] A Run that had to wait gets its full cutoff and reports as any other Run does. A Debug Run that had to wait still has no cutoff.
- [ ] If no sandbox starts within an overall limit, the Run still ends as "did not start", with today's message.
- [ ] Pressing Run again, or discarding the Run, ends the wait.
- [ ] Through the runner, with a sandbox that never comes alive supplied at the existing seam (`RunnerOptions.sandboxDocument`), so that no test config changes: the waiting report, the retry, and the overall limit.
- [ ] Proof in real Chromium: the Dec 23 trial repeated with the fix (limit 1, a normal Run right after a stuck Run's "stopped") passes 8 of 8, 5 of 5. Record it in the Notes with the commit it ran on. A browser test project launched with the switch would be a config change: ask the human first.
- [ ] The spec's "Sandbox" section and status table describe the wait. `DECISIONS.md` gets a proposed entry if the start limit's meaning changes (D11).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- **Not this ticket:** running user code in a Worker that can be ended at once, or adding loop guards when compiling. Both would stop a stuck sandbox for real, and both are large: a Worker has no DOM for the React problems, and a guard can't catch a loop of promises. Raise them only if part 1 shows the wait can't work.
- **Tests of a stuck file** use the suite's `getStuck()` loop, which ends by itself. An endless loop spins a core for about 10 s and slows the sandboxes started after it.
- **Until this lands:** right after an infinite loop, a Run can take 10 seconds and then say the sandbox did not start. Press Run again.
- **Scripts for part 1** are in `scripts/measure/trace-tools/leak/` (README one level up). `share.mjs` runs the process-limit trials. Build the pad first: `pnpm exec vite build --outDir scripts/measure/trace-tools/leak/pad-dist`. The scripts wait for the pad's status text, which tickets 21 and 16 changed: check them before use. The folder is git-ignored, so it exists only on Grant's Mac.
- **Stop-and-tell.** If the fix would loosen the sandbox attributes or the Content Security Policy, stop and tell the human.
