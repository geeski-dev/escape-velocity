# 40: A preview that stops responding is removed

**What to build:** An app stuck in a loop is removed with a message and a Reload button, and never hangs the pad. A healthy app is never removed because the tab was in the background or the machine was asleep.

**Blocked by:** 37 (Reload, Stop and the status texts)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Watchdog. User stories: 39, 41 to 43. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] From "preview started", the page pings the preview every second. With no answer for 3 s while the tab is visible, the preview is removed and the runner emits "preview unresponsive". The tests are over and their sandbox is gone by then, so only the app itself can miss an answer.
- [ ] While the tab is hidden nothing is counted. The count starts over when the tab is shown, and when the page's own tick arrives more than 2 s late.
- [ ] The rule is the pure **watchdog** module, with Node tests on a fake time source for every case in the spec's list.
- [ ] The pane reads "The preview stopped responding." with Reload. In an ordinary Run it adds "Use Debug to hold a breakpoint."
- [ ] A Debug Run has no watchdog: the same stuck app is not removed until the Run is discarded. It freezes the test sandbox's late output too, because they share a thread, and Reload can't free it; Stop does (the spec's "Known gaps").
- [ ] In an ordinary Run, Reload after "preview unresponsive" starts the app at once, though the old one's loop is still going. A runner test covers it.
- [ ] Runner tests: an app that loops on a timer; an entry file stuck at its top level, which gives "preview started" then "preview unresponsive"; and, with visibility stubbed to hidden, a stuck app that isn't removed until the tab is shown and the count has run again. Their loops end by themselves, as feature 1's `getStuck()` does.
- [ ] **Hand check (Grant):** leave the tab in the background for over 5 minutes, then put the machine to sleep and wake it. A healthy preview survives both. A stuck one is still removed.
- [ ] **Hand check:** in a Debug Run, pause at a breakpoint in the app for more than 3 s. The preview stays.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
