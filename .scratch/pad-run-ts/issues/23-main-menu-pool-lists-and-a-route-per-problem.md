# 23: A main menu, a list per pool, and a route per problem

**What to build:** The app opens on a main menu with Orbit and Ascension. Each opens a plain list of that pool's problems, and clicking one opens it in the pad at its own URL. The pad takes its problem from the route instead of always opening JSU-1.

**Blocked by:** 22

**Status:** needs-triage

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from Grant's decision of Dec 25 2026, below. It replaces the build notes' earlier "smallest fix" (the problem ID in the URL, with JSU-1 as the default): the root URL now shows the main menu.

**Acceptance criteria:**

- [ ] The root URL shows the main menu, with two choices: Orbit and Ascension.
- [ ] Orbit opens a plain list of the Orbit pool's problems; Ascension opens the same for the Ascension pool. The pool comes from the manifest field added in ticket 22.
- [ ] Clicking a problem opens it in the pad at its own URL. Loading that URL directly, or reloading on it, opens the same problem.
- [ ] The pad takes its problem from the route. `const PROBLEM = jsu1` in `src/pad/Pad.tsx` is gone, and `Pad` receives its problem from the route.
- [ ] Drafts stay keyed by problem ID. The storage key `escape-velocity:draft:<problem ID>` does not change, so the draft saved for JSU-1 before this ticket still opens.
- [ ] Moving from one problem to another opens the second problem's own draft or starter, never the first one's code.
- [ ] An Ascension row shows its codename, never its title. The codename is used wherever a title would show: the list, the URL and the problem panel. No Ascension title appears anywhere in the app's text or URLs.
- [ ] The Ascension list has an empty state, since the pool is empty today.
- [ ] A URL the app doesn't know, including a problem ID or codename that doesn't exist, shows a not-found screen with a link back to the main menu.
- [ ] Every screen has a way back: the lists to the main menu, the pad to its pool's list.
- [ ] No mode behaviour, timer, theming or 3D background. The new screens use the existing theme tokens (DECISIONS.md D6) and look as plain as the pad does today.
- [ ] The pad tests pass the problem in. `mountPad` in `src/pad/testHelpers.tsx` and the two tests that render `Pad` themselves (`Pad.compilerFailure.browser.test.tsx`, `Pad.requests.browser.test.tsx`) give it JSU-1. No assertion is weakened.
- [ ] New tests cover the main menu, both lists, the empty state, opening a problem by URL, the codename rule (with a clearly marked made-up Ascension fixture, never a real problem) and the not-found screen.
- [ ] `GLOSSARY.md` gains "Main menu" and "Codename" (wording proposed below).
- [ ] The DECISIONS.md entry for routing is added once the human approves it (draft below).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Decided (Grant, Dec 25 2026):**

- **The app opens on a main menu** with Orbit and Ascension. Star Charts joins later.
- **Each opens a plain list** of that pool's problems. Clicking one opens it in the pad at its own URL.
- **No mode behaviour, timer, theming or 3D backgrounds.** Those stay with features 5 (`modes-timer`) and 7 (`base-theme`).
- **The pad takes its problem from the route.** Drafts stay keyed by problem ID.
- **An Ascension row shows its codename, never its title.** The codename is used wherever a title would show: the list, the URL and the problem panel.
- **An unknown URL shows a not-found screen** with a way back.
- **Routing:** Grant suggested react-router. It is a new dependency, so it is proposed below and needs a DECISIONS.md entry. Grant runs the install.

**Open questions** (each with a proposed answer for the human to confirm or change):

1. **The router: react-router or hand-rolled?**
   Proposed dependency, per `CLAUDE.md`:
   - **Name and version:** `react-router` 8.5.5 (the latest on npm on Dec 25 2026). Its peer range is React 19.2.7 or later; the repo has `^19.3.1`. Install: `pnpm add react-router@8.5.5`, run by the human.
   - **Why:** URLs, links, the back button and a not-found route without code of our own, and the same router carries the screens features 5 and 6 add later (sets, the verdict, history). Used only for plain routes: no data loading, no server rendering.
   - **Alternative considered:** a hand-rolled router on the History API. With three routes it is about 50 lines and no dependency. Rejected because every later screen extends it by hand, and link clicks, back and forward, and a base path are easy to get subtly wrong.
   - Proposed answer: `react-router`, as Grant suggested.

2. **What do the URLs look like?**
   Proposed: `/` for the main menu, `/orbit` and `/ascension` for the lists, `/orbit/JSU-1` for an Orbit problem, and `/ascension/<codename>` for an Ascension problem, the codename lowercased with hyphens for spaces. No Ascension URL holds its problem ID, so the ID never has to be safe to show.

3. **What does the problem panel show for an Ascension problem?** Today it shows the ID and the title.
   Proposed: the codename in place of the title, and no ID. The rest of the panel is unchanged.

4. **What does an Orbit row show?**
   Proposed: the ID and the title, as the problem panel does, in the order the problems are listed in code. Sorting and filters wait for the v2 bank browser.

5. **The empty Ascension list's text?**
   Proposed: "No Ascension problems yet." Nothing else, so the empty state hints at nothing.

**Draft DECISIONS.md entry** (for the human to approve before it is committed; number it with the next free one):

> ## D13 — The app routes with react-router
> - **Date / status:** 2026-12-?? / proposed
> - **Decision:** `react-router` maps URLs to the main menu, the pool lists, the pad and a not-found screen. Each problem has its own URL; an Ascension problem's URL uses its codename.
> - **Why:** a second problem needs a way to open it, and features 5 and 6 add screens of their own. Grant's choice.
> - **Cost:** a dependency and its upgrades; deep URLs need a server that falls back to `index.html`.
> - **Rejected alternative:** a hand-rolled router on the History API: no dependency, but every later screen extends it by hand.
> - **Revisit when:** a screen needs data loading the router can't give, or the router's upgrades start to cost more than it saves.

**Proposed glossary rows** (Problems table):

- **Main menu:** the screen the app opens on, with a choice of Orbit or Ascension. Later also Star Charts. Don't say: home, start screen, lobby.
- **Codename:** the themed name an Ascension problem is shown by, in place of its title, in lists, URLs and the problem panel. It says nothing about the problem. Don't say: alias, nickname.

**Notes:**

- **`Pad` must remount when its problem changes.** It reads the draft once, in `useState`, and the editor holds its own text, so reusing one `Pad` across problems would keep the first problem's code. Keying it by problem ID does it.
- **The pad tests mount `Pad` directly** (`src/pad/testHelpers.tsx` and two test files) and will need the problem passed in. They test the pad, not the routes, so they stay outside the router.
- **The scripts in `docs/private/trace-tools/leak/` open the pad at the root URL** and will need the problem's new URL. They serve the built pad with `python3 -m http.server`, which has no fallback to `index.html`, so a deep URL there returns 404. Either the scripts open `/` and click through the menu, or they serve with `vite preview`, which does fall back (check before relying on it). That folder is git-ignored, so the change is not committed; say in the PR body that it was made.
- `GLOSSARY.md` gains "Main menu" and "Codename". If ticket 22 already added "Codename", this ticket checks the wording matches.
- **Star Charts is not in `docs/product.md` or `GLOSSARY.md` yet.** The main menu leaves room for it, but this ticket adds no Star Charts entry, link or glossary row.
- The Dec 17 background picks put "Ringed giant" on the main menu (`docs/product.md`, O9). That is `base-theme`'s, not this ticket's.
- Drafts keyed by problem ID mean a re-solve opens the old answer; that is feature 5's to solve (build notes, "Feature 5").
