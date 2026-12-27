# 23: A main menu, a list per pool, and a route per problem

**What to build:** The app opens on a terminal-style main menu with Orbit and Ascension. Each opens a list of that pool's problems in the same style, and choosing one opens it in the pad at its own URL. The pad takes its problem from the route instead of always opening JSU-1.

**Blocked by:** 22

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from Grant's decisions of Dec 25 2026, below, which also settled its open questions. It replaces the build notes' earlier "smallest fix" (the problem ID in the URL, with JSU-1 as the default): the root URL now shows the main menu.

**Acceptance criteria:**

- [ ] **Stop before writing any routing code:** ask the human to run `pnpm add react-router@8.5.5`, and wait until they say it is installed.
- [ ] The URLs are:
  - `/`: the main menu.
  - `/orbit` and `/ascension`: the pool lists.
  - `/orbit/<problem ID>`, for example `/orbit/JSU-1`: an Orbit problem in the pad.
  - `/ascension/<codename>`: an Ascension problem in the pad, the codename lowercased with hyphens for spaces. No Ascension URL holds its problem ID.
- [ ] The main menu has two options: Orbit and Ascension.
- [ ] The main menu and both pool lists are one shared menu component, which looks a little like a code terminal without overdoing it:
  - A small arrow points at the current option. It starts on the first one.
  - Up and Down move the arrow, and wrap: Down on the last option goes to the first, Up on the first goes to the last. Enter opens the option the arrow points at.
  - Hovering an option moves the arrow there; clicking opens it.
  - Each option is a real link, and the arrow follows keyboard focus, so Tab and screen readers work too. The arrow is hidden from screen readers.
  - The text uses the monospace font (`font-code`) and the existing colour tokens (D6). No new tokens, no typing animation, no fake prompt text.
- [ ] Escape on a pool list goes back to the main menu. It does nothing on the main menu, and it does not go back from the pad.
- [ ] An Orbit row shows the problem's ID and title, in the order the problems are listed in code.
- [ ] An Ascension row shows its codename, never its title or ID. In the pad, the problem panel shows the codename in place of the title, and no ID; the rest of the panel is unchanged. No Ascension title or ID appears anywhere in the app's text or URLs.
- [ ] The empty Ascension list reads "No Ascension problems yet." and shows no arrow. The Ascension pool is empty today.
- [ ] Loading a problem's URL directly, or reloading on it, opens the same problem.
- [ ] The pad takes its problem from the route. `const PROBLEM = jsu1` in `src/pad/Pad.tsx` is gone, and `Pad` receives its problem as a prop.
- [ ] Drafts stay keyed by problem ID. The storage key `escape-velocity:draft:<problem ID>` does not change, so the draft saved for JSU-1 before this ticket still opens.
- [ ] Moving from one problem to another opens the second problem's own draft or starter, never the first one's code.
- [ ] A URL the app doesn't know, including a problem ID or codename that doesn't exist, shows a not-found screen with a link back to the main menu.
- [ ] Every screen has a way back: the lists to the main menu, the pad to its pool's list.
- [ ] No mode behaviour, timer, theming or 3D background, and only the existing theme tokens (D6).
- [ ] The pad tests pass the problem in. `mountPad` in `src/pad/testHelpers.tsx` and the two tests that render `Pad` themselves (`Pad.compilerFailure.browser.test.tsx`, `Pad.requests.browser.test.tsx`) give it JSU-1. No assertion is weakened.
- [ ] New tests cover:
  - the menu component: the arrow's start, Up, Down, both wraps, Enter, hover, and the arrow following Tab focus;
  - Escape from a list;
  - both lists and the empty state;
  - opening a problem by URL, and moving between two problems;
  - the codename rule, with a clearly marked made-up Ascension fixture, never a real problem;
  - the not-found screen.
- [ ] `GLOSSARY.md` gains "Main menu" and "Codename", worded as below.
- [ ] `DECISIONS.md` gains D13 as below, dated the day it is committed.
- [ ] The scripts in `docs/private/trace-tools/leak/` open a problem at its new URL (see Notes). Run one before relying on it.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22 in `DECISIONS.md`, which ticket 24 commits first). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Decided (Grant, Dec 25 2026):**

- **The app opens on a main menu** with Orbit and Ascension. Star Charts joins later.
- **Each opens a list** of that pool's problems. Choosing one opens it in the pad at its own URL.
- **No mode behaviour, timer, theming or 3D backgrounds.** Those stay with features 5 (`modes-timer`) and 7 (`base-theme`).
- **The pad takes its problem from the route.** Drafts stay keyed by problem ID.
- **An Ascension row shows its codename, never its title.** The codename is used wherever a title would show: the list, the URL and the problem panel.
- **An unknown URL shows a not-found screen** with a way back.
- **The main menu looks a little like a code terminal, without overdoing it.** A small arrow points at the current option, starting on the first. Up and Down move it and Enter opens, as in a terminal menu. Hovering moves the arrow and clicking opens. Each option is a real link and the arrow follows keyboard focus, so Tab and screen readers work too. Monospace font and colours from the existing tokens (D6): no new tokens, no typing animation, no fake prompt text.
- **The pool lists use the same arrow and keys,** as one shared component. An empty list shows no arrow. This replaces the earlier line that the new screens look as plain as the pad.
- **The arrow wraps, both ways.**
- **Escape goes back from a list to the main menu.** It does nothing on the main menu, and it does not go back from the pad.
- **Routing: `react-router` 8.5.5.** Grant runs the install when the ticket is built. Its peer range is React 19.2.7 or later; the repo has `^19.3.1`. Used only for plain routes: no data loading, no server rendering. The alternative considered was a hand-rolled router on the History API: about 50 lines and no dependency, but every later screen would extend it by hand.
- **D13 is approved,** dated the day it is committed.
- **URLs, the Ascension problem panel, Orbit rows and the empty text:** as in the criteria.
- **The leak scripts:** the builder's call between `vite preview` and clicking through from `/`. Run it before relying on it.

**Open questions:** none.

**D13, to add to `DECISIONS.md` as written** (fill in the date):

> ## D13 — The app routes with react-router
> - **Date / status:** 2026-12-DD / accepted
> - **Decision:** `react-router` maps URLs to the main menu, the pool lists, the pad and a not-found screen. Each problem has its own URL; an Ascension problem's URL uses its codename.
> - **Why:** a second problem needs a way to open it, and features 5 and 6 add screens of their own. Grant's choice.
> - **Cost:** a dependency and its upgrades; deep URLs need a server that falls back to `index.html`.
> - **Rejected alternative:** a hand-rolled router on the History API: no dependency, but every later screen extends it by hand.
> - **Revisit when:** a screen needs data loading the router can't give, or the router's upgrades start to cost more than it saves.

**Glossary rows** (Problems table):

- **Main menu:** the screen the app opens on, with a choice of Orbit or Ascension. Later also Star Charts. Don't say: home, start screen, lobby.
- **Codename:** the themed name an Ascension problem is shown by, in place of its title, in lists, URLs and the problem panel. It says nothing about the problem. Don't say: alias, nickname.

**Notes:**

- **The arrow is focus, drawn.** Up and Down move keyboard focus between the links, and the arrow is drawn beside whichever link has focus. Hover moves focus too, so the arrow, Tab and Enter never disagree. Enter on a focused link opens it with no extra code.
- **`Pad` must remount when its problem changes.** It reads the draft once, in `useState`, and the editor holds its own text, so reusing one `Pad` across problems would keep the first problem's code. Keying it by problem ID does it.
- **The pad tests mount `Pad` directly** (`src/pad/testHelpers.tsx` and two test files) and will need the problem passed in. They test the pad, not the routes, so they stay outside the router.
- **The leak scripts open the pad at the root URL,** which now shows the main menu. They serve the built pad with `python3 -m http.server`, which has no fallback to `index.html`, so a deep URL there returns 404. Either serve with `vite preview`, which should fall back, or open `/` and click through the menu. The folder is git-ignored, so the change is not committed; say in the PR body that it was made and which way was chosen.
- If ticket 22 already added "Codename" to `GLOSSARY.md`, check its wording matches the row above.
- **Star Charts is not in `docs/product.md` or `GLOSSARY.md` yet.** The main menu leaves room for it, but this ticket adds no Star Charts entry, link or glossary row.
- The Dec 17 background picks put "Ringed giant" on the main menu (`docs/product.md`, O9). That is `base-theme`'s, not this ticket's.
- Drafts keyed by problem ID mean a re-solve opens the old answer; that is feature 5's to solve (build notes, "Feature 5").
- **Suite time:** 21.03 s before (20.94, 21.03, 21.35; 477 tests), 23.15 s after (23.11, 23.15, 23.39; 533 tests). It adds 2.12 s.
- **`vite.config.ts` changed; approved by the human, Dec 26 2026.** `react-router` joins `optimizeDeps.include`. Without it, Vite found the package in the middle of a cold test run and reloaded the test page, and that run ended with an error. A warm cache hides it, so it would have come back on a fresh clone.
- **The arrow never disappears (the human, Dec 26 2026, after code review).** This changes the first Note, "The arrow is focus, drawn". The arrow still follows keyboard focus whenever an option has it. When focus leaves the options, for example after a click on blank space, the arrow stays on the option it was last on, Enter opens that option, and Up and Down carry on from there. One case the rule left open: while the way back has the focus, Enter opens the way back, as on any focused link.
- **Hover moves the arrow on mouse movement, not on `mouseenter`.** The browser also fires `mouseenter` when a list opens under a mouse at rest, which would take the arrow off the first option.
- **Code review verdicts (the human, Dec 26 2026).** Fixed:
  - One module, `src/problems/shownAs.ts`, decides what may be shown of a problem: title, ID and codename.
  - The menu and the not-found screen share one `Screen`.
  - The tests read an option by what it says, not by its place in the markup.
  - The two route tests that covered several behaviours are split.
  - `servePad.mjs` refuses to start when something already answers on its port.

  Skipped: the mount code the menu's test helpers share with the pad's, and a suite test of the real `BrowserRouter` in `src/main.tsx`. The built app was driven through its URLs by script instead.
- **The leak scripts** serve the pad with `vite preview`, through a new `leak/servePad.mjs`, and open `/orbit/JSU-1`. Clicking through from `/` would not do: they reload the page after saving a draft, and a reload of a deep URL needs the fallback. `docs/private/trace-tools/twenty-runs.mjs` has the same change, at the human's request. `share.mjs` (one trial, before the port check was added) and `twenty-runs.mjs` were run; the other leak scripts share the server and URL but were not.
- **The hand check is deferred, not skipped.** Its steps are in `docs/private/bug-bash.md`, "Other things to check", in the row from ticket 23.
