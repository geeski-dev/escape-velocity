# Escape Velocity — Question Bank (v3.1)

Seed content for the app's question bank: **practical coding problems** (Part A) and **short warmups** that feed them (Part B). DSA has its own bank later; small DSA building blocks come early (decision F4).

**Status:** v3, after two cold reviews (round 1) and a final cold review (round 2). Decisions log at the end.

**Scope (Dec 18):** early versions are JavaScript, TypeScript and React only. SQL is deferred, not dropped (decisions log, round 3); its entries wait unchanged in `question-bank-later.md`.

**Load status:** the six v0 seeds (§0.4) are `ready`: their contracts and tests are pinned. The other 43 problems load as `status: draft`; their contracts get tightened when each is implemented and calibrated.

**At a glance:** 49 problems in 19 categories (2–4 each) and 67 warmups.

| Category | Problems |
|---|---|
| Core UI components | UI-1 accordion · UI-2 tabs + URL · UI-3 modal · UI-4 star rating |
| Complex UI apps | APP-1 typeahead · APP-2 data table · APP-3 file explorer |
| Forms | FORM-1 staged validation · FORM-2 one-time code · FORM-3 wizard |
| Schema-driven | SCHEMA-1 form renderer · SCHEMA-2 generic table · SCHEMA-3 conditional settings |
| JS utilities | JSU-1 debounce · JSU-2 event emitter · JSU-3 promise combinators |
| Async orchestration | ASYNC-1 concurrency limit · ASYNC-2 retry/backoff · ASYNC-3 TTL cache |
| API integration | API-1 paged list · API-2 dependent + parallel · API-3 optimistic rollback |
| Domain modeling (levels) | MODEL-1 credit ledger · MODEL-2 in-memory DB · MODEL-3 seat allocation |
| Client state | STATE-1 kanban · STATE-2 nested checkboxes · STATE-3 undo/redo |
| Vanilla DOM | DOM-1 render + delegation · DOM-2 corresponding node |
| Debugging | DBG-1 planted bugs · DBG-2 failing tests · DBG-3 intermittent bugs |
| Extend existing code | EXT-1 feature in a dashboard · EXT-2 new union variant |
| Real-time | RT-1 streaming chat · RT-2 toasts |
| Games | GAME-1 Connect-N · GAME-2 grid lights |
| Data transformation | DATA-1 weekly report · DATA-2 snapshot diff |
| Backend | BE-1 rate limiter · BE-2 REST handlers |
| Writing tests | TEST-1 unit (mutants) · TEST-2 RTL (mutants) |
| Performance | PERF-1 virtualized list · PERF-2 slow filter |
| Custom hooks | HOOK-1 persistent state · HOOK-2 useInterval |

---

## 0. How this bank works

### 0.1 Entry fields

Each problem's header line reads: `type · format · stack · difficulty · Target · Window`. An implemented problem has no header line: its entry points to its manifest, which holds everything the pad shows, and keeps only the title, Tags and design notes.

| Field | Meaning |
|---|---|
| **ID** | Category prefix + number. Stable once loaded. |
| **type** | The spec's type field: `practical` · `api` · `debugging` |
| **format** | Finer grain for filtering: `ui` · `js` · `dsa` · `modeling` · `dom` · `extend` · `tests` · `backend` · `perf` |
| **stack** | `react-ts` (TSX preview) · `ts` (pure functions, tests only) · `vanilla` (HTML fixture + DOM) |
| **difficulty** | D1 (warm-up sized) → D5 (hardest in bank). Sets are ordered by it. |
| **Target** | Interview pace for an experienced candidate (minutes). Informational. |
| **Window** | **The Ascension countdown**: 1.5× Target, rounded up to the next 5 min. Edit it by hand as you get faster; the app never changes it. |
| **Contract** | Export names, signatures, and the roles, labels and visible strings the hidden tests query. Starter code pins this, so the design being tested is the model, not the naming. |
| **Core (tested)** | Every line has a hidden test. **Ascension pass = every Core test green inside the Window.** |
| **Design bar (reviewed)** | Judged by model review from final code + snapshots. Reported once model review exists (v3 in `product.md`); **never gates pass/fail before then**. This is where "one collection, nothing stored twice" lives. |
| **Mock API** | The scripted scenarios the tests rely on (see §0.3) |
| **Requires** | Runner capabilities this problem needs (codes in §0.2) |
| **Redirects** | Mid-run requirement changes (the spec's later "new intel" feature) |
| **Stretch** | Extras if time remains (the spec's later tiers) |
| **Traps** | Wrong turns. `[code]` = visible in final code · `[process]` = only visible in snapshots/narration |
| **Warmups** | Part B items that build the fundamentals. **This list is the single source of truth**; the warmups' "Feeds" column is generated from it. |
| **Seen at** | Where the shape has been reported (R03; aggregated candidate reports unless marked official) |
| **files** | The names of the user's files, in tab order (e.g. `App.tsx`, `App.css`). The Contract describes the first one, whose starter text contains it, ignoring whitespace. The starter folder and the reference folder hold exactly these names. Which names are allowed is in `src/runner/fileRules.ts`. |
| **entryFile** | `react-ts` only: the file on the list that the Preview renders, or none. |
| **tailwind** | `react-ts` only: whether Tailwind styles the problem. |
| **pool** | `orbit` · `ascension`. A problem belongs to one pool, never both. |
| **blockKind** | `dsa` · `data-model` · `practical`: one DSA pattern, one data-model shape or one practical skill. The field the pools and the content skill use; `type` and `format` stay for this bank's filters. What each kind carries is in the table below. |
| **families** | The families the problem belongs to, as a list of one or more. The same family can appear in both pools, as different problems. |
| **shapes** | The problem's Shapes, as a list (e.g. `F7`, or `F2` and `F7`); empty where the entry gives `—`. An unbuilt problem's Shapes are in its entry; a built problem's are in its manifest only. |
| **timeBox** | The fixed time slot the problem is cut to fit (minutes). |
| **chainsFrom** | The ID of the block it starts by rebuilding, or none. |
| **hints** | Prewritten hints, in the order they open. Never code. |
| **codename** | Ascension only, and required there: the next unused name on the fixed list in `src/problems/codenames.ts`. It says nothing about the problem. An Orbit problem has none. When an Ascension problem is removed, its name moves to `RETIRED_CODENAMES` in that file and is never used again. |

What each block kind carries:

| Block kind | `type` | `format` | `stack` | Its contract and hidden tests |
|---|---|---|---|---|
| `dsa` | `practical` | `dsa` | `ts` | One exported function; runtime tests, as JSU-1's. |
| `data-model` | `practical` | `modeling` | `ts` | The exported types the solver writes; hidden type tests, so `requires` holds `typecheck`. |
| `practical` | as the entry gives it | as the entry gives it | as the entry gives it | As the entry for that problem. |

No data-model block is built until `typecheck` exists (feature 2).

A data model's shape, state and invariant are not manifest fields: they are shape items, checked against an answer key (feature 8, `shape-items`).

**Reserved fields** filled when a problem is implemented: `readonly_files[]` (feature 3), `tests[]` (each tagged `core | level:N | stretch`, visible or hidden), `reference_solution`, `version`, `tests_hash` (so changed tests don't silently invalidate old attempts), `status` (`draft → calibrated` after one real attempt), `strict_mode`, `briefing_faq` (briefing feature, v4 in `product.md`: pre-written Arbiter answers).

Starter files are no longer reserved: **files** lists them, and their text is in the problem's starter folder (`DECISIONS.md` D16).

Cover stories are **fresh on purpose**: the canonical name is in the title so you know the family, the domain is new so Ascension tests recognising the shape rather than recalling a solution.

### 0.2 Runner capabilities this bank needs

`docs/product.md` lists these by phase under "Runner capabilities" (folded in on Dec 18, as decisions D4 asked).

| Code | Capability | Why |
|---|---|---|
| `rtl` | React Testing Library in the sandbox | DOM queries by role/name |
| `user-event` | `@testing-library/user-event` | Real keyboard: arrow keys, Tab focus movement, typing, paste. Synthetic `keydown` doesn't move focus. |
| `clock` | One fake clock driving test timers, React and mock-API latency together | Otherwise fake-timer tests deadlock on mock latency |
| `mock` | Scripted mock API (§0.3) | Deterministic races |
| `req-log` | Request log: method, URL, headers, body, start/end time | "No request for empty query", "exactly one request", "body is JSON", "started together" |
| `typecheck` | `tsc` diagnostics as a test (`@ts-expect-error` lines count) | Type-level requirements |
| `multi-file` | Multi-file starter, read-only files, a hash check on protected tests | Debugging and extend-an-app problems |
| `url-shim` | `location`/`history` shim inside the sandbox | `history` on `about:srcdoc` throws |
| `storage-shim` | In-memory `localStorage` | Opaque-origin sandboxes throw on access |
| `fixture` | Vanilla stack convention: an HTML fixture mounted into `#app`, student script runs after it | DOM problems |
| `helpers` | Injected helpers in module scope (`streamReply`), **with an ambient `.d.ts`** so `typecheck` passes | Streaming problems |
| `mutants` | Runs the student's test file against the real implementation and against N hidden mutant versions; reports how many mutants fail | TEST problems |
| `rng` | A seeded random generator exposed to tests | Random-move and fuzz tests |

### 0.3 Mock API conventions

- **Seeded.** Default latency and failure use a seed, so a failing run can be replayed.
- **Scripted overrides** win over the defaults. One signature set, used everywhere in this bank:

| Call | Effect |
|---|---|
| `delay(match, ms)` | Responses for matching requests take `ms` |
| `failNth(match, n, status = 500)` | The *n*-th matching request (1-based) fails with `status` |
| `failWhere(match, pred, status = 500)` | Matching requests whose parsed params/body satisfy `pred` fail |
| `empty(match)` | Matching list endpoints return no items |

- **`match` is exact**: method + path + full query string after normalising param order, e.g. `'GET /api/exercises?q=sq'`. A `RegExp` or predicate may be passed instead. No substring matching, so `q=sq` never matches `q=squ`.
- **Request log** on every call (`req-log`): method, URL, headers, body, start and end time, and whether it was aborted.
- Runs on the shared `clock`.
- Same-origin through the local server, so CORS errors can't occur; DBG problems plant misleading errors another way.

Tests use scripts, not luck. Example for APP-1: `delay('GET /api/exercises?q=sq', 400); delay('GET /api/exercises?q=squ', 50)`. The stale "sq" response lands last and must not render.

### 0.4 v0 seed

**Stage 1 (needs `rtl`, `user-event`, `clock`, `rng`, `typecheck`):** JSU-1, STATE-1, SCHEMA-1.
**Stage 2 (adds `mock`, `req-log`, `multi-file`):** APP-1, API-1, DBG-1.

Together they exercise the editor, preview pane, test output panel and mock API. For two of them (SCHEMA-1 and STATE-1), the contracts are pinned so the tests themselves push toward the right model (SCHEMA-1's field keys; STATE-1's flat `onChange(cards)`), not just the design-bar review.

### 0.5 Test environment policy

- **Real browser.** Tests run inside the sandboxed iframe, so layout, focus and `scroll` are real. Shims exist only where the iframe's origin blocks an API (`url-shim`, `storage-shim`).
- **StrictMode on** for every `react-ts` problem. Effects that run on mount therefore run twice in tests. **Request-count assertions never count mount-time fetches**; they count requests triggered by a test interaction, excluding aborted ones.
- **Fresh module instance per test**, so module-level stores (e.g. RT-2's toast store) can't leak between tests.
- **Pinned formatting:** dates render with a formatter supplied in the starter (UTC, `en-GB`), so output doesn't depend on the machine's locale or timezone.
- **Clock and ids:** any problem that sorts or ties by time, or generates ids, takes them from the shared `clock` and an injected id generator.

---

## Sets

Sets are the **only** place set membership is recorded. Each set is ordered easiest first.

**Themed sets** (for a focused sprint)

| Set | Problems (in order) |
|---|---|
| `foundations` | UI-4, UI-1, JSU-1, DOM-1, JSU-2, UI-2, UI-3 |
| `async-ui` | API-1, APP-1, API-2, API-3, RT-1 |
| `async-js` | JSU-1, JSU-3, ASYNC-3, ASYNC-2, ASYNC-1 |
| `data-model-first` | STATE-1, STATE-2, STATE-3, FORM-3, GAME-1, SCHEMA-1, MODEL-3, MODEL-1 |
| `schema-driven` | SCHEMA-3, SCHEMA-1, EXT-2, SCHEMA-2 |
| `a11y` | UI-4, UI-1, UI-2, FORM-2, UI-3, FORM-1, APP-1, RT-2 |
| `progressive-oa` | MODEL-3, MODEL-1, MODEL-2 |
| `debugging` | DBG-2, DBG-1, DBG-3 |
| `existing-code` | EXT-2, EXT-1, DBG-2, DBG-1, PERF-2 |
| `vanilla` | DOM-2, DOM-1, GAME-2 |
| `full-stack` | BE-1, BE-2, API-3, MODEL-1 |
| `testing` | TEST-1, TEST-2 |
| `hooks` | HOOK-2, HOOK-1 |
| `transform` | DATA-1, DATA-2 |
| `performance` | PERF-2, PERF-1 |
| `north-star` | RT-2, APP-1, API-3, MODEL-1, RT-1 |

**Mixed sets** (for interleaved practice: different shapes back to back, so each rep starts with "which kind of problem is this?")

| Set | Problems | Shapes mixed |
|---|---|---|
| `mix-1` | JSU-1, STATE-1, API-1 | pending-value · membership-field · status-union |
| `mix-2` | UI-3, DATA-1, MODEL-3 | focus · transform · allocation |
| `mix-3` | SCHEMA-1, ASYNC-1, APP-3 | kinds-not-instances · concurrency · tree |
| `mix-4` | DBG-1, STATE-2, BE-1 | debugging · leaves-derive-branches · time window |
| `mix-5` | APP-2, JSU-3, FORM-2 | derived view · ordering · focus refs |
| `confusable` | JSU-1 then W05 (throttle); API-1 then API-2; STATE-1 then STATE-2; BE-1 then ASYNC-3 | near-miss pairs, back to back |

---

# Part A — Practical problems

## A1. Core UI components (UI)

### UI-1 · Accordion — training-plan sections
`practical · ui · react-ts · D1 · Target 20 · Window 30`
- **Tags** accordion, aria, keyboard · **Shape** F2-lite
- **Prompt.** A training plan has sections (Warm-up, Strength, Conditioning, Mobility, Cool-down), each with a title and body, passed in as data. Build an `Accordion`: clicking a header expands or collapses its section.
- **Contract** `export function Accordion({ items }: { items: { id: string; title: string; body: string }[] })`. Headers are buttons named by the title.
- **Core (tested)**
  - Renders any array, including empty.
  - Header buttons have `aria-expanded` and `aria-controls` → the panel's id; panels have `role="region"` labelled by their header.
  - Several sections can be open at once.
  - Down/Up move focus between headers (wrapping); Home/End jump to first/last.
- **Design bar (reviewed)** open state held as a set of ids outside the item data.
- **Requires** rtl, user-event
- **Redirects** `allowMultiple={false}` (one open at a time) without restructuring state.
- **Stretch** controlled mode (`openIds` + `onChange`).
- **Traps** [code] `isOpen` written onto item objects · [code] `div onClick` headers · [code] open ids in an array that can hold duplicates.
- **Warmups** W21, W49
- **Seen at** Amazon; LinkedIn (accordion with keyboard support, Sep 2026)

### UI-2 · Tabs with URL state — client profile
`practical · ui · react-ts · D2 · Target 25 · Window 35`
- **Tags** tabs, roving-tabindex, url-state, aria · **Shape** F4
- **Prompt.** A client profile has tabs: Overview, Labs, Notes, Billing. Build `Tabs` driven by a `tabs` array. The selected tab is reflected in the URL (`?tab=labs`), so a reload lands on the same tab.
- **Contract** `export function Tabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] })`.
- **Core (tested)**
  - `role="tablist"`/`tab`/`tabpanel` wired with ids; only the active tab has `tabIndex=0`.
  - Left/Right move and wrap; Home/End jump. Arrows **select** (automatic activation).
  - Selection written with `history.replaceState` (no new history entry per click); an unknown `?tab=` falls back to the first tab.
- **Design bar (reviewed)** the selected tab is read from the URL once on load and written back on every change (or read through a `useSyncExternalStore` URL store); never two pieces of state that can disagree.
- **Requires** rtl, user-event, url-shim
- **Redirects** manual activation (arrows move focus, Enter/Space selects).
- **Stretch** `pushState` + `popstate` so Back/Forward switch tabs · a disabled tab that arrows skip.
- **Traps** [code] selection changes that never reach the URL (or the reverse) · [code] wrap-around off-by-one · [code] `tabIndex=0` on every tab.
- **Warmups** W49, W52
- **Seen at** Amazon; Atlassian (tabs with URL state)

### UI-3 · Modal dialog — confirm cancellation
`practical · ui · react-ts · D3 · Target 30 · Window 45`
- **Tags** modal, focus-management, focus-trap, aria · **Shape** F2-lite
- **Prompt.** On an appointments page, "Cancel appointment" opens a confirm dialog with a reason textarea and Confirm / Keep buttons. Build a reusable `Modal` and use it here.
- **Contract** `export function Modal({ open, onClose, title, children })` and `export default function AppointmentPage()`. Trigger button named "Cancel appointment"; dialog named by `title`.
- **Core (tested)**
  - On open, focus moves to the first focusable element in the dialog; on close it **returns to the trigger**.
  - Escape and "Keep" close it; clicking the backdrop closes it.
  - `role="dialog"`, `aria-modal="true"`, accessible name from the title.
  - Tab from the last focusable element wraps to the first; Shift+Tab from the first wraps to the last.
- **Design bar (reviewed)** reusable `Modal` (no appointment logic inside it); rendered through a portal.
- **Requires** rtl, user-event
- **Stretch** native `<dialog>` + `showModal()` and what it gives for free · async Confirm (pending, no double submit, stays open on error).
- **Traps** [code] no focus return · [code] focus trap that breaks with zero focusable elements · [code] rendered inside an `overflow:hidden` parent.
- **Warmups** W39, W50, W51
- **Seen at** GFE foundations list; Shopify (cart drawer with focus management)

### UI-4 · Star rating — session feedback
`practical · ui · react-ts · D1 · Target 15 · Window 25`
- **Tags** rating, radiogroup, keyboard, aria · **Shape** F2-lite
- **Prompt.** After a workout, users rate it 1–5 stars. Build a `StarRating` that can also render read-only.
- **Contract** `export function StarRating({ value, onChange, max = 5, readOnly = false })`. Group named "Rating"; each star is a radio named "N stars"; a star that should look filled has `data-filled="true"`.
- **Core (tested)**
  - Custom radiogroup: `role="radiogroup"` with `role="radio"` children and `aria-checked` (not native radios, which wrap at the ends).
  - Clicking star N calls `onChange(N)`; Left/Right change the value by one, clamped to 1..max (no wrap).
  - Hovering star N marks stars 1..N `data-filled` without calling `onChange`; leaving restores the current value.
  - `readOnly` ignores clicks and keys.
- **Requires** rtl, user-event
- **Stretch** half stars · clear rating by clicking the current value again.
- **Traps** [code] hover state that sticks after mouse leave · [code] stars as plain divs.
- **Warmups** W49
- **Seen at** GFE component lists (star rating)

## A2. Complex UI apps (APP)

### APP-1 · Typeahead — exercise search ⭐ v0
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** typeahead, debounce, race-condition, abort, combobox · **Shape** F2, F7
- **Prompt.** A search box for an exercise library. As the user types, suggestions load from `GET /api/exercises?q=`. Arrow keys highlight a suggestion; Enter selects it and fills the input.
- **Contract** `export default function ExerciseSearch({ onSelect }: { onSelect: (e: Exercise) => void })`. Input labelled "Search exercises". Status texts exactly: "Loading…", "No matches", "Something went wrong" + button "Retry".
- **Core (tested)**
  - Debounced by exactly 250 ms; no request for an empty or whitespace query.
  - **Results always match the current query**: a slower, older response never renders.
  - Loading, error + Retry, and "No matches" states.
  - Combobox ARIA: input `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls` → a `role="listbox"`; options `role="option"` with `aria-selected`; focus stays in the input and `aria-activedescendant` tracks the highlight.
  - Down/Up move the highlight (wrapping); Enter calls `onSelect`, fills the input with the exercise name and closes the list; Escape closes.
- **Design bar (reviewed)** one status value rather than parallel booleans; the race handled by abort or an ignore flag, **not** by a longer debounce.
- **Mock API** `GET /api/exercises?q=` → `{ id, name }[]` · `delay('GET /api/exercises?q=sq', 400)`, `delay('GET /api/exercises?q=squ', 50)` · `failNth('GET /api/exercises?q=row', 1)` for the Retry test.
- **Requires** rtl, user-event, clock, mock, req-log
- **Redirects** "results should be cached per query".
- **Stretch** highlight the matched substring (as text, never HTML) · multi-select with chips.
- **Traps** [process] believing debounce fixes the race · [code] `useEffect(async …)` · [code] highlight index past the end of a shorter list · [code] `AbortError` shown as an error.
- **Warmups** W16, W17, W18, W40, W49, W53
- **Seen at** most-reported component round in 2025–26 first-hand reports (UiPath, ServiceNow, LaunchDarkly); OpenAI (template autocomplete); Amazon

### APP-2 · Data table — lab results
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** data-table, sort, filter, pagination, selection · **Shape** F1, F5
- **Prompt.** Show ~120 lab results (`{ id, test, value, unit, flag, takenAt }`) in a table with column sorting, a text filter on test name, page sizes 10/25/50, and row selection with a "select page" header checkbox.
- **Contract** `export function LabTable({ rows }: { rows: LabResult[] })`. Column headers are buttons; filter input labelled "Filter tests"; page-size select labelled "Rows per page"; status text "Showing X–Y of Z"; Prev/Next buttons named "Previous page"/"Next page"; header checkbox named "Select page".
- **Core (tested)**
  - Sort cycles asc → desc → none per column (one column at a time); `value` sorts numerically, `takenAt` by time.
  - Changing the filter or page size resets to page 1.
  - Selecting row X then sorting, filtering or paging keeps X selected.
  - Header checkbox selects/clears **the visible page only** and is indeterminate when the page is partly selected.
  - Prev/Next disabled at the ends; the "Showing" text is correct.
- **Design bar (reviewed)** the visible rows are derived (filter → sort → slice), never stored; selection keyed by id.
- **Requires** rtl, user-event
- **Redirects** "some `value`s arrive as strings like `<5`" (parse at the boundary).
- **Stretch** query state in the URL · server-side sort/filter/paginate.
- **Traps** [code] `visibleRows` in state · [code] selection by row index · [code] header checkbox selecting all 120 rows · [code] numbers sorted as strings.
- **Warmups** W20, W21, W25, W26
- **Seen at** GFE advanced list; Shopify; Stripe/Uber practice

### APP-3 · File explorer — shared documents
`practical · ui · react-ts · D3 · Target 40 · Window 60`
- **Tags** tree, recursion, lazy-load · **Shape** F6, F2
- **Prompt.** Render a nested folder tree. Folders expand and collapse, folders sort before files (then A→Z, case-insensitive), and indentation follows depth. A folder's children load from the API the first time it's opened.
- **Contract** `export default function Explorer({ rootId })`. Tree uses `role="tree"`/`treeitem` with `aria-expanded` on folders; texts "Loading…", "Empty", "Couldn't load" + "Retry".
- **Core (tested)**
  - Opening a folder for the first time triggers exactly one request; collapsing and re-opening doesn't refetch.
  - "Loading…", "Couldn't load" + Retry, and "Empty" are distinct from "not loaded yet".
  - Folders first, then files, case-insensitive A→Z.
  - Any depth.
- **Design bar (reviewed)** expanded state is a set of ids outside the node data; "not loaded" is its own state, not `children: []`.
- **Mock API** `GET /api/folders/:id/children` → `{ id, name, kind: 'file' | 'folder' }[]` · `failNth('GET /api/folders/f-archive/children', 1)` for the Retry test.
- **Requires** rtl, user-event, clock, mock, req-log
- **Stretch** keyboard tree navigation (Up/Down over visible nodes, Right expands, Left collapses/goes to parent) · rename in place.
- **Traps** [code] `children: []` meaning both "empty" and "not loaded" · [code] `isOpen` on the node · [code] sorting inside every render.
- **Warmups** W18, W21, W30, W32
- **Seen at** Atlassian (file explorer I–III)

## A3. Forms and validation (FORM)

### FORM-1 · Signup with staged validation
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** forms, validation, async-validation, aria · **Shape** F2
- **Prompt.** A practitioner signup: name, email, username, password, confirm password. Validate on blur (format), on submit (all fields), and with an async "username taken" check.
- **Contract** `export default function SignupForm({ onSuccess })`. Fields labelled "Name", "Email", "Username", "Password", "Confirm password"; submit button "Create account"; taken message "Username is taken".
- **Core (tested)**
  - Blurring a badly formatted field shows its error, linked by `aria-describedby`, with `aria-invalid="true"`.
  - Submitting with errors moves focus to the **first invalid field**.
  - Username check runs on blur, shows pending, and a stale check never overwrites a newer one; a taken username blocks submit.
  - Double-clicking submit sends one `POST /api/signup`; a server error shows a form-level message and keeps the values.
- **Design bar (reviewed)** `<form onSubmit>` + `preventDefault`; errors derived from values + touched state rather than stored separately and drifting.
- **Mock API** `GET /api/usernames/:u` → `{ available: boolean }` (taken: `coach_amy`) with `delay` scripts for the stale-check test · `failNth('POST /api/signup', 1)`. Validation rules: email has `@` and a dot after it; username 3–20 of `[a-z0-9_]`; password ≥ 8 chars; confirm matches.
- **Requires** rtl, user-event, clock, mock, req-log
- **Stretch** live password-rules checklist · errors clear on fix but don't nag on every keystroke.
- **Traps** [code] submit button outside the form / `onClick` instead of `onSubmit` · [code] async check race · [code] clearing fields on server error.
- **Warmups** W13, W15, W16, W39, W54
- **Seen at** Stripe (Apr 2026 screen: 3 validation stages + a11y); Amazon

### FORM-2 · One-time code input
`practical · ui · react-ts · D2 · Target 25 · Window 35`
- **Tags** forms, focus, paste, keyboard · **Shape** F4
- **Prompt.** A 6-digit verification code made of six boxes.
- **Contract** `export function CodeInput({ length = 6, onComplete })`. Boxes labelled "Digit 1 of 6" … "Digit 6 of 6".
- **Core (tested)**
  - A digit fills the box and moves focus to the next; non-digits are ignored.
  - Backspace on an empty box moves back and clears the previous box.
  - Pasting "123456" or " 123 456 " into any box fills all six.
  - `onComplete(code)` fires **once** per completion (tests run with StrictMode on).
  - `inputMode="numeric"`; `autoComplete="one-time-code"` on the first box.
- **Design bar (reviewed)** one source of truth for the digits (array or string, with a stated reason); focus via refs, not `document.querySelector`.
- **Requires** rtl, user-event (paste)
- **Stretch** arrow keys move between boxes · an error state that clears all and refocuses the first.
- **Traps** [code] calling `onComplete` inside a `setState` updater (StrictMode runs updaters twice) or from an effect whose dependencies include `onComplete` · [code] paste handled only on the first box.
- **Warmups** W47
- **Seen at** Stripe (Auth Code Input)

### FORM-3 · Multi-step wizard — onboarding
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** wizard, multi-step, validation · **Shape** F4, F2
- **Prompt.** Four steps: Profile → Goals → Schedule → Review. Each step validates before Next; Back keeps values; Review shows everything with "Edit" links that jump to a step; Submit posts once.
- **Contract** `export default function Onboarding()`. Buttons "Back", "Next", "Submit"; step heading is the step name; Review edit links named "Edit Profile" etc.
- **Core (tested)**
  - Values persist across Back/Next.
  - An invalid step blocks Next and shows errors; Back never validates.
  - "Edit" from Review jumps to that step, and Next from there returns to Review.
  - Submit posts once; error keeps values and shows a message; success shows "You're all set".
- **Design bar (reviewed)** one values object for the whole wizard; the step is a cursor; status as one union.
- **Mock API** `failNth('POST /api/onboarding', 1)`.
- **Requires** rtl, user-event, mock, req-log
- **Redirects** "skip Schedule when the goal is Recovery".
- **Stretch** steps defined by config · resume after reload (`storage-shim`).
- **Traps** [code] per-step local state lost on unmount · [code] `step` and `isReview` as two variables · [code] submitting from an effect.
- **Warmups** W18, W20, W39
- **Seen at** common real-world ask; closest relative is the Quiz problem (old bank #12)

## A4. Schema / config-driven rendering (SCHEMA)

> The shape: the renderer knows **kinds of field**; consumers send **instances as data**.

### SCHEMA-1 · Form renderer — two teams, one renderer ⭐ v0
`practical · ui · react-ts · D3 · Target 40 · Window 60`
- **Tags** schema-driven, discriminated-union, forms · **Shape** F3
- **Prompt.** Two teams want forms and won't touch frontend code. The **clinic** team: full name, date of birth, reason for visit (long text), preferred location (from a list). The **marketing** team: email, rating 1–5 (from a list), comments (long text), "may we contact you?" (yes/no). Design the schema type, write both schemas as data, and build a renderer that produces a working, submittable form.
- **Contract** `export type FormSchema = Field[]` (an array of fields), `export const clinicSchema`, `export const feedbackSchema`, `export function FormRenderer({ schema, onSubmit })`. **Field objects use the keys `type`, `name`, `label`, `required?`, and `options: { value: string; label: string }[]` on selects only.** `type` ∈ `text | email | date | textarea | select | checkbox`. Submitted values: strings for text-like fields and selects (the date as `YYYY-MM-DD`), a boolean for checkbox. Submit button named "Submit". (Keys are pinned so the test can write a third schema; the design being tested is the union.)
- **Core (tested)**
  - Both schemas render the right control per field, each labelled.
  - Submit calls `onSubmit({ [name]: value })` with every field's key.
  - `required` blocks submit and shows an error.
  - A third schema written in the test renders and submits with no code changes.
  - `typecheck` (on fresh object literals typed as `Field`): a select without `options` is an error; a text field with `options` is an error.
- **Design bar (reviewed)** a union over kinds with a narrowing `switch`; options live on the field; a small `FieldRenderer` split from the form.
- **Requires** rtl, user-event, typecheck
- **Redirects** "add a radio-group kind" (should be one union member + one case).
- **Stretch** validation rules as data · `showIf` conditional fields.
- **Traps** [process] modelling instances instead of kinds · [code] options hard-coded in the renderer · [code] submit outside the `<form>`.
- **Warmups** W19, W39, W54
- **Seen at** first-hand (private notes)

### SCHEMA-2 · Column-config table — generic `DataTable<Row>`
`practical · ui · react-ts · D4 · Target 40 · Window 60`
- **Tags** schema-driven, generics, table · **Shape** F3
- **Prompt.** Build `DataTable<Row>` that takes `rows`, `columns` and `getRowId`. Columns declare a header, an accessor, an optional cell formatter and whether they sort. Use it for a members table and an invoices table with no table changes between them.
- **Contract** `export type ColumnDef<Row, V>` with `id`, `header`, `accessor: (row: Row) => V`, `cell?: (value: V, row: Row) => ReactNode`, `sortable?: boolean`; `export function column<Row>()` returning `<V>(def: ColumnDef<Row, V>) => ColumnDef<Row, V>` (so each column keeps its own `V`); `export function DataTable<Row>(props)`. Sortable headers are buttons named by `header`.
- **Core (tested)**
  - Config drives headers, cells and which columns sort.
  - Sorting compares accessor values: numbers numerically, `Date`s by time, strings with `localeCompare`.
  - Without `cell`, the value renders as text.
  - `typecheck`: inside a column built with `column<Row>()`, `cell`'s `value` is inferred from `accessor`'s return type (an `@ts-expect-error` test calls a string method on a number column).
- **Design bar (reviewed)** no column-specific logic inside the table; `any` confined to the heterogeneous columns array, with a reason.
- **Requires** rtl, user-event, typecheck
- **Stretch** column visibility as data · footer aggregates.
- **Traps** [code] switching on column id inside the table · [code] sorting formatted strings ("$1,200" < "$900").
- **Warmups** W22, W25
- **Seen at** generics as a senior signal (old bank #25); TanStack-style API

### SCHEMA-3 · Settings panel with conditional fields
`practical · ui · react-ts · D3 · Target 35 · Window 50`
- **Tags** schema-driven, conditional, derived-state · **Shape** F3, F2
- **Prompt.** A notifications settings page is described by config: toggles, selects and number inputs. Some appear only when another setting has a value ("Quiet hours start/end" only when "Quiet hours" is on). Render it and save.
- **Contract** `export function SettingsForm({ config, initial, onSave })`; config fields have `type`, `name`, `label`, optional `showIf: { name, equals }`. Save button "Save"; indicator text "Unsaved changes".
- **Core (tested)**
  - Dependent fields appear and disappear with their condition.
  - **Hidden fields keep their values** (toggle back and the value is still there) but are **excluded from the saved payload, even if changed**.
  - `onSave` receives only changed, visible fields.
  - "Unsaved changes" shows exactly when a visible field differs from the last saved values; a successful save clears it.
- **Design bar (reviewed)** dirty state derived by comparison, not stored; conditions are data.
- **Requires** rtl, user-event
- **Stretch** chained conditions (A → B → C) · reset to defaults.
- **Traps** [code] storing `isDirty` · [code] deleting hidden values · [code] conditions hard-coded per field.
- **Warmups** W19, W21, W42
- **Seen at** schema-driven variants (old bank #22 fresh variants: settings panel)

## A5. JavaScript utilities (JSU)

### JSU-1 · Debounce with cancel and flush ⭐ v0
Implemented. Everything the pad shows is in its manifest: `src/problems/JSU-1/manifest.ts`.
- **Tags** debounce, closures, timers, this
- **Stretch** `throttle` from the same core · `maxWait`.
- **Traps** [code] an arrow-function wrapper (loses `this`) · [code] storing the timer id but not the args · [code] `flush` firing with nothing pending.
- **Warmups** W05, W06
- **Seen at** Google, Airbnb, Uber, LinkedIn, Shopify lists

### JSU-2 · Event emitter
`practical · js · ts · D2 · Target 20 · Window 30`
- **Tags** observer, edge-cases · **Shape** F5
- **Prompt.** Implement `Emitter` with `on` (returns an unsubscribe function), `once`, `off` and `emit`.
- **Contract** `export class Emitter { on(event: string, fn): () => void; once(event, fn): () => void; off(event, fn): void; emit(event, ...args): boolean }` (`emit` returns whether any listener ran).
- **Core (tested)**
  - Listeners run in subscription order.
  - The same function subscribed twice runs twice; each returned unsubscribe removes **its own** subscription; `off(event, fn)` removes **one** subscription, the most recently added (Node's `removeListener` behaviour).
  - Emit iterates a snapshot: a listener removed during an emit **still runs** in that emit; one added during an emit doesn't.
  - Event names `"toString"`, `"constructor"` and `"__proto__"` work.
  - `once` runs at most once even if the listener re-emits the same event.
- **Requires** —
- **Stretch** typed events (`Emitter<{ saved: [id: string] }>`).
- **Traps** [code] a plain object registry · [code] a `Set` of listeners (breaks duplicate subscriptions) · [code] mutating the listener array mid-emit.
- **Warmups** W01, W29
- **Seen at** Meta (Prepfully example); Google list

### JSU-3 · Promise combinators from scratch
`practical · js · ts · D2 · Target 20 · Window 30`
- **Tags** promises, ordering · **Shape** F2
- **Prompt.** Implement `all(iterable)` and `allSettled(iterable)` without the built-ins.
- **Contract** `export function all<T>(values: Iterable<T | PromiseLike<T>>): Promise<T[]>` and `export function allSettled<T>(...)`, the latter resolving to `{ status: 'fulfilled', value } | { status: 'rejected', reason }`.
- **Core (tested)**
  - Results in **input order** (tests reverse the latencies).
  - Empty input resolves to `[]`.
  - Non-promise values pass through.
  - `all` rejects with the first rejection; `allSettled` never rejects.
- **Requires** clock
- **Stretch** `any` with `AggregateError` · `all` typed tuple-in, tuple-out.
- **Traps** [code] `results.push` (resolution order) · [code] `results.length` as the done check on a sparse array · [code] empty input hangs.
- **Warmups** W04, W08, W10
- **Seen at** GFE core list (20-min reference)

## A6. Async orchestration (ASYNC)

### ASYNC-1 · Map with a concurrency limit
`practical · js · ts · D3 · Target 30 · Window 45`
- **Tags** concurrency, promises, queue · **Shape** F7
- **Prompt.** Implement `mapLimit(items, limit, fn)`: run `fn(item, index)` for every item with at most `limit` in flight, resolving to results in input order.
- **Contract** `export function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]>`.
- **Core (tested)**
  - Never more than `limit` concurrent calls; a new one starts as soon as one finishes (not in fixed batches).
  - Results in input order.
  - The first rejection rejects the result, and **no new calls start** after it.
  - `limit > items.length` and empty `items` work.
  - `fn` throwing synchronously is treated as a rejection.
- **Requires** clock
- **Stretch** `settle: true` mode · `AbortSignal` cancels pending work.
- **Traps** [code] fixed chunks that wait for the slowest in each chunk · [code] starting every call up front · [code] a synchronous throw escaping.
- **Warmups** W04, W09, W11
- **Seen at** Anthropic (async queues with concurrency limits); OpenAI practice lists

### ASYNC-2 · Retry with backoff
`practical · js · ts · D3 · Target 25 · Window 40`
- **Tags** retry, backoff, abort · **Shape** F7
- **Prompt.** Implement `retry(fn, options)`.
- **Contract** `export function retry<T>(fn: (attempt: number, signal: AbortSignal) => Promise<T>, opts: { retries: number; baseMs: number; maxMs: number; shouldRetry?: (err: unknown) => boolean; signal?: AbortSignal }): Promise<T>`. Attempts = `retries + 1`.
- **Core (tested)**
  - Delay before retry *n* is `min(baseMs · 2^(n−1), maxMs)` (100, 200, 400… with `baseMs` 100).
  - `shouldRetry(err) === false` fails immediately with that error.
  - Aborting rejects with `signal.reason` — immediately if already aborted, and mid-delay without waiting the delay out. The signal is passed to `fn`.
  - After the last attempt fails, reject with the **last** error.
- **Requires** clock
- **Stretch** full jitter · per-attempt timeout · honour a `retryAfterMs` on the error.
- **Traps** [code] retrying non-retryable errors · [code] a delay timer not cleared on abort · [code] off-by-one between retries and attempts.
- **Warmups** W03, W12, W17
- **Seen at** Anthropic, OpenAI practice lists (retry/cancel)

### ASYNC-3 · Cached loader with TTL and in-flight dedupe
`practical · js · ts · D3 · Target 30 · Window 45`
- **Tags** cache, ttl, dedupe · **Shape** F5, F7
- **Prompt.** Implement `createCache(loader, options)` returning `get(key)` and `invalidate(key)`.
- **Contract** `export function createCache<V>(loader: (key: string) => Promise<V>, opts: { ttlMs: number; now?: () => number }): { get(key: string): Promise<V>; invalidate(key: string): void }`.
- **Core (tested)**
  - An entry loaded at `t` is fresh for `[t, t + ttlMs)`: `get` at `t + ttlMs` reloads (half-open).
  - Concurrent `get(key)` calls during a load share **one** loader call.
  - Failed loads aren't cached; the next `get` retries.
  - `invalidate` during an in-flight load: callers already waiting still get that load's result, but it isn't stored, and the next `get` reloads.
- **Requires** clock
- **Stretch** stale-while-revalidate · LRU cap.
- **Traps** [code] caching the rejected promise · [code] storing the value but not the in-flight promise.
- **Warmups** W07, W37
- **Seen at** Anthropic (localStorage with expiry analog); everyday app code

## A7. API integration (API)

### API-1 · Paged list — lab orders ⭐ v0
`api · ui · react-ts · D2 · Target 35 · Window 50`
- **Tags** fetch, pagination, loading-error-empty, race-condition · **Shape** F2, F4
- **Prompt.** Show lab orders from `GET /api/orders?page=N&pageSize=10` (pages start at 1). The response is `{ items, page, totalPages }`. Prev/Next buttons and "Page 2 of 7".
- **Contract** `export default function Orders()`. Items are `{ id, patient, test, status }`, one row each. Texts "Loading…", "No orders yet", "Something went wrong" + "Retry", "Page X of Y"; buttons "Previous page", "Next page".
- **Core (tested)**
  - Loading, error + Retry, and empty states.
  - A 500 response shows the error state (`res.ok` checked).
  - Clicking Next twice quickly never shows page 2's rows under "Page 3 of 7".
  - Prev disabled on page 1; Next disabled on the last page.
- **Design bar (reviewed)** one status union, not five `useState`s that can contradict.
- **Mock API** `GET /api/orders` · `delay('GET /api/orders?page=2&pageSize=10', 600)`, `delay('GET /api/orders?page=3&pageSize=10', 50)` for the race test · `failNth('GET /api/orders?page=1&pageSize=10', 1)` · `empty(/\/api\/orders/)`.
- **Requires** rtl, user-event, clock, mock, req-log
- **Redirects** "keep the previous page visible (dimmed) while the next loads".
- **Stretch** page in the URL · cache visited pages.
- **Traps** [code] assuming `fetch` throws on 500 · [code] no stale-response guard.
- **Warmups** W13, W14, W18, W20, W40
- **Seen at** CodeSignal FE Level 3; Stripe Integration

### API-2 · Dependent then parallel — team roster
`api · ui · react-ts · D3 · Target 40 · Window 60`
- **Tags** fetch, parallel, partial-failure, batching · **Shape** F5
- **Prompt.** `GET /api/teams/:id` returns `{ name, memberIds }`; each member comes from `GET /api/members/:id`. Render the roster, loading members in batches of 8 with "Load more".
- **Contract** `export default function Roster({ teamId })`. Member rows are list items; row error text "Couldn't load member" + "Retry"; button "Load more".
- **Core (tested)**
  - Member requests in a batch start together (the request log shows overlapping times).
  - One failing member shows a row-level error with Retry; the rest render.
  - Rows render in `memberIds` order whatever the arrival order.
  - "Load more" is disabled while a batch loads, sends no duplicate requests on double-click, and disappears when everything is loaded.
- **Mock API** `failWhere('GET /api/members/m-07', () => true)` · `delay` scripts that reverse arrival order.
- **Requires** rtl, user-event, clock, mock, req-log
- **Stretch** render members as they arrive · abort in-flight requests when `teamId` changes.
- **Traps** [code] sequential `await` in a loop · [code] `Promise.all` failing the batch for one 500 · [code] pushing in arrival order.
- **Warmups** W09, W10, W13, W24, W28
- **Seen at** CodeSignal FE Level 3 (dependent calls); job-board pattern (old bank #21)

### API-3 · Optimistic update with rollback — task status
`api · ui · react-ts · D4 · Target 40 · Window 60`
- **Tags** optimistic, rollback, mutations · **Shape** F7
- **Prompt.** A care-team task list. Toggling a task's status updates the UI immediately, then sends `PATCH /api/tasks/:id`. On failure, roll back that task and show an inline error without losing other edits.
- **Contract** `export default function TaskList({ initialTasks })`. Each row has a checkbox labelled by the task title; row error text "Couldn't save"; pending rows have `aria-busy="true"`.
- **Core (tested)**
  - The body is `{"done": <boolean>}` as JSON with `Content-Type: application/json` (checked in the request log).
  - On failure, the task returns to its **value before the edit** and shows "Couldn't save".
  - Two tasks toggled quickly with only the first failing: only the first reverts.
  - Rows with a request in flight are marked busy.
- **Design bar (reviewed)** the previous value is stored at edit time, not recomputed ("the opposite of current").
- **Mock API** `PATCH /api/tasks/:id` · `failWhere('PATCH /api/tasks/t-1', () => true)`.
- **Requires** rtl, user-event, clock, mock, req-log
- **Redirects** "the same task can be toggled twice before the first response" (decide last-write-wins vs queue and say which).
- **Stretch** Retry on the row error.
- **Traps** [code] unstringified body · [code] one global `error` for all rows.
- **Warmups** W13, W15, W18, W21
- **Seen at** OpenAI practical product coding; Stripe Integration

## A8. Domain modeling, progressive levels (MODEL)

> Pure TypeScript, tests only. Later levels add requirements that punish a weak model, so **Core is L1–L3**: L3 is where a weak model breaks. L4 is stretch.

### MODEL-1 · Credit ledger with expiring grants
`practical · modeling · ts · D4 · Target 45 · Window 65`
- **Tags** ledger, time, invariants, levels · **Shape** F5, F8
- **Prompt.** A platform sells compute credits. Implement `Ledger`:
  - **L1** `grant(accountId, amount, at, expiresAt)` and `balance(accountId, at)`.
  - **L2** `spend(accountId, amount, at)` consumes from the grant that **expires soonest**; an insufficient balance changes nothing.
  - **L3** `balance(accountId, at)` is correct for any past `at`, even when calls arrive out of time order. Spends are validated **when they are recorded**, against the grants and spends known at that moment; a later-recorded but earlier-dated event never invalidates an accepted spend. If it would push a balance negative, the shortfall is reported by `overdrawn(accountId)`, not by rewriting history.
  - **L4** `refund(spendId)` returns credits to the grants they came from; portions of grants that have since expired are lost.
- **Contract** `export class Ledger`. `grant` returns a grant id; `spend` returns `{ ok: true, spendId } | { ok: false, reason: 'insufficient' }`. Amounts are integers. A grant is usable on `[at, expiresAt)`.
- **Core (tested)** L1–L3, including the expiry boundary, soonest-expiry-first, a failed spend changing nothing, per-account isolation, out-of-order `grant`/`spend` calls, and `overdrawn`.
- **Design bar (reviewed)** events (grants, spends) are stored and balances derived; no single running-balance number.
- **Requires** —
- **Stretch** L4 · per-grant usage report.
- **Traps** [code] a running balance (can't answer past times) · [code] mutating grants with no spend record (refund impossible).
- **Warmups** W23, W35, W37
- **Seen at** OpenAI (GPU-credit grants and expirations, Aug 2025); Stripe (balances from timestamped events)

### MODEL-2 · In-memory database, four levels
`practical · modeling · ts · D4 · Target 50 · Window 75`
- **Tags** oa, levels, records, ttl · **Shape** F5
- **Prompt.**
  - **L1** `set(key, field, value)`, `get(key, field)`, `delete(key, field)`.
  - **L2** `scan(key)` and `scanByPrefix(key, prefix)` return `"field(value)"` strings sorted by field.
  - **L3** timestamped versions alongside the L1/L2 methods: `setAt`, `getAt`, `deleteAt`, `scanAt`, `scanByPrefixAt` (timestamp first), plus `setAtWithTtl(timestamp, key, field, value, ttl)`, visible on `[timestamp, timestamp + ttl)`. L1/L2 calls keep working unchanged.
  - **L4** `backup(timestamp)` and `restore(timestamp, backupTimestamp)`, with remaining TTLs carried relative to the restore time.
- **Contract** `export class InMemoryDB`; `get` returns `string | null`; `delete` returns `boolean`.
- **Core (tested)** L1–L3, written like an OA's hidden tests.
- **Requires** —
- **Stretch** L4.
- **Traps** [code] a model that can't add timestamps in L3 without a rewrite · [code] insertion order instead of sorting · [code] TTL off-by-one.
- **Warmups** W25, W29, W35, W37
- **Seen at** progressive OOP OAs (G1: Capital One on CodeSignal, JPMorgan on HackerRank, ~70 min). The format is the point, not the employers.

### MODEL-3 · Seat allocation
`practical · modeling · ts · D3 · Target 40 · Window 60`
- **Tags** allocation, waitlist, invariants · **Shape** F1, F5
- **Prompt.** Teams buy seats on a plan.
  - **L1** `addTeam(teamId, seats)`, `assign(teamId, userId)`, `unassign(teamId, userId)`, `usage(teamId)`.
  - **L2** assigning when full puts the user on a FIFO **waitlist**; an unassign promotes the oldest waiter.
  - **L3** `resize(teamId, seats)`: shrinking below usage moves the most recently assigned users to the **front** of the waitlist (most recent first); growing promotes waiters in FIFO order until seats are full.
  - **L4** a user can belong to several teams; `teamsFor(userId)`.
- **Contract** `export class Seats`; `assign` returns `'assigned' | 'waitlisted' | 'already'`; `usage` returns `{ assigned: string[]; waitlist: string[] }` in order.
- **Core (tested)** L1–L3: never more assigned than seats; double-assign is `'already'`; FIFO promotion; unassigning a waitlisted user removes them from the queue; resize order.
- **Design bar (reviewed)** the assigned count is derived from the assigned collection, never stored alongside it; assignment order recorded as data.
- **Requires** —
- **Stretch** L4.
- **Traps** [code] a stored count that drifts · [code] duplicates in the waitlist · [process] relying on array position for "most recent" without saying so.
- **Warmups** W24, W27
- **Seen at** LinkedIn AI-assisted round (seat allocation, "define a data model first", Sep 2026)

## A9. Client state modeling (STATE)

### STATE-1 · Board with moving cards — care-team tasks ⭐ v0
`practical · ui · react-ts · D2 · Target 35 · Window 50`
- **Tags** kanban, membership-field, derived-state · **Shape** F1, F8
- **Prompt.** A board with three columns (To do, In progress, Done). Cards are added to To do and moved left or right with buttons. Each column lists its cards by creation time, newest first.
- **Contract** `export type Card = { id: string; title: string; columnId: string; createdAt: number }`; `export default function Board({ columns, initialCards, onChange, now, newId }: { columns: { id: string; title: string }[]; initialCards: Card[]; onChange?: (cards: Card[]) => void; now: () => number; newId: () => string })`. `onChange` receives **all cards as one flat array** after every change. Add input labelled "New task", button "Add"; each card has buttons "Move left" / "Move right" (absent at the edges); columns are `role="list"` labelled by title.
- **Core (tested)**
  - Adding puts a card at the top of the first column, with `createdAt = now()` and `id = newId()`.
  - Move left/right changes exactly one card's `columnId` in the `onChange` array; every other card is deep-equal to before.
  - After 50 seeded random moves (`rng`), every card is in exactly one column (no duplicates, no losses).
  - Order within a column is by `createdAt` descending (ties by `id`), regardless of when the card arrived in that column.
  - Passing 5 columns as a prop works with no code change.
- **Design bar (reviewed)** one collection of cards with the column as a field; columns derived by filter + sort; nothing stored twice.
- **Requires** rtl, user-event, clock, rng
- **Redirects** "now there are 10 columns" · "archive a column without deleting its cards".
- **Stretch** drag between columns · reorder within a column (needs a rank).
- **Traps** [process] one array per column (two writes per move) · [code] no `createdAt`, so order is array position · [code] column titles hard-coded.
- **Warmups** W21, W26, W34
- **Seen at** first-hand (private notes)

### STATE-2 · Nested checkboxes — permissions tree
`practical · ui · react-ts · D3 · Target 35 · Window 50`
- **Tags** tree, tri-state, derived-state · **Shape** F6
- **Prompt.** A role editor shows permissions as a tree (Billing → Invoices → View/Edit). Checking a parent checks all descendants; a parent with some checked descendants shows indeterminate; checking every child checks the parent.
- **Contract** `export function PermissionTree({ tree, onChange })`. Each checkbox labelled by its node label; `onChange(checkedLeafIds: string[])`.
- **Core (tested)**
  - Parent toggles all descendants; all children checked → parent checked; some → parent `indeterminate === true` (DOM property).
  - Any depth.
  - `onChange` receives exactly the checked leaf ids.
- **Design bar (reviewed)** only checked leaves stored; every branch's state derived.
- **Requires** rtl, user-event
- **Stretch** search filter that keeps check state · disabled nodes that a parent toggle skips · 5,000 nodes.
- **Traps** [code] `checked` stored on every node and synced both ways · [code] `indeterminate` as a JSX attribute.
- **Warmups** W21, W31, W48
- **Seen at** GFE hard tier (Nested Checkboxes)

### STATE-3 · Undo/redo — meal plan editor
`practical · ui · react-ts · D3 · Target 35 · Window 50`
- **Tags** undo-redo, history, reducer · **Shape** F4
- **Prompt.** An editor for a day's meal plan (add, remove, rename, move up/down). Add Undo and Redo buttons plus Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z.
- **Contract** `export default function MealPlan({ initial })`. Buttons "Undo", "Redo", "Add item"; each row has "Rename", "Remove", "Move up", "Move down".
- **Core (tested)**
  - Undo/redo sequences restore exact states.
  - A new edit after an undo clears the redo history.
  - Undo/Redo disabled when there's nothing to undo/redo.
  - Shortcuts work with both `ctrlKey` and `metaKey`.
- **Design bar (reviewed)** history as past/present/future (or list + cursor, with the reason stated); every edit through one reducer; items have stable ids.
- **Requires** rtl, user-event
- **Stretch** history limit of 50 · a rename's keystrokes coalesce into one undo step.
- **Traps** [code] shared references between history entries (mutation) · [code] storing `canUndo` · [code] identity by index (undoing a rename after a reorder hits the wrong item).
- **Warmups** W20, W41, W44
- **Seen at** Atlassian (undo/redo); old bank #7

## A10. Vanilla DOM (DOM)

### DOM-1 · Render from JSON with event delegation
`practical · dom · vanilla · D2 · Target 25 · Window 35`
- **Tags** dom, createElement, event-delegation, xss · **Shape** F1
- **Prompt.** No framework. A fixture holds a reminders list `{ id, text, done }`. Render it with a checkbox and a Delete button per item, plus an input and "Add" to add reminders, and a "N left" count.
- **Contract** fixture: `<div id="app">` and `window.initialReminders`; export `init(root, reminders)`.
- **Core (tested)**
  - Adding `<img src=x onerror=alert(1)>` renders as literal text.
  - Listeners live **only on the list element**, never on rows, and handle rows added later (tests spy on `addEventListener`).
  - Toggle and delete work by id; "N left" stays correct.
- **Design bar (reviewed)** an array is the source of truth and the DOM is rendered from it (not read back from it).
- **Requires** fixture
- **Stretch** filters All/Active/Done · edit on double-click.
- **Traps** [code] `innerHTML` with user text · [code] a listener per row re-added on every render.
- **Warmups** W55, W56
- **Seen at** Amazon (vanilla JS preferred); Google (may require vanilla); CodeSignal FE Level 1

### DOM-2 · Corresponding node across two trees
`practical · dom · vanilla · D2 · Target 20 · Window 30`
- **Tags** dom, tree-traversal · **Shape** F5
- **Prompt.** Two DOM trees have identical structure. Given a node in tree A, return the node at the same position in tree B.
- **Contract** `export function findCorresponding(rootA: Node, rootB: Node, target: Node): Node | null`.
- **Core (tested)** deep targets; `target === rootA` returns `rootB`; text nodes as targets; returns `null` if `target` isn't inside `rootA`.
- **Requires** fixture
- **Stretch** without a path array (walk both trees together) · `getByClass(root, name)` in document order, matching whole class names.
- **Traps** [code] `children` (elements only) where `childNodes` is needed for text targets · [code] `className.includes` substring matches (stretch).
- **Warmups** W32, W33
- **Seen at** Meta (corresponding node across two DOM trees)

## A11. Debugging (DBG)

> Starter code is the bug. Score = tests green. The written note (symptom → cause → fix per bug) is **design bar**, not core.

### DBG-1 · Planted bugs — appointment booking ⭐ v0
`debugging · ui · react-ts · D3 · Target 30 · Window 45`
- **Tags** debugging, fetch, effects · **Shape** —
- **Prompt.** A booking widget "mostly works". Five bugs are planted; each has a failing test. Fix them.
- **Planted** request body not stringified (the server answers 400 "Missing required field: slotId", which points at the payload's *contents* when the real problem is its *encoding*) · missing `await` on `res.json()` · no effect cleanup, so an older slot request overwrites a newer one · stale closure in an interval countdown · `<label htmlFor>` not matching the input `id`.
- **Core (tested)** all five tests green; protected tests unchanged (hash check).
- **Design bar (reviewed)** each fix addresses the cause, not the symptom (no blanket `try/catch`); the note.
- **Requires** rtl, user-event, clock, mock, req-log, multi-file
- **Stretch** a sixth, silent bug with no test (index keys on a reorderable list).
- **Traps** [process] trusting the error message's stated layer · [code] catching the error instead of fixing it.
- **Warmups** W15, W40, W43, W54, W57
- **Seen at** Stripe Bug Squash; Meta AI round "debug"

### DBG-2 · Failing tests in unfamiliar code — pricing module
`debugging · js · ts · D3 · Target 30 · Window 45`
- **Tags** debugging, reading-code · **Shape** —
- **Prompt.** A ~150-line pricing module (subscriptions, discounts, tax, proration) with 12 tests, 4 failing. Fix the code, not the tests.
- **Planted** float money math · discount applied after tax · inclusive vs exclusive date range in proration · mutation of a shared default object.
- **Core (tested)** all 12 green; tests unchanged (hash check).
- **Design bar (reviewed)** a note per root cause, plus one area checked and believed bug-free, with why.
- **Requires** multi-file
- **Stretch** one new test per bug that would have caught it.
- **Traps** [code] editing tests · [code] adjusting numbers to make one case pass · [process] reading top-down instead of starting from the failing assertion.
- **Warmups** W21, W36, W57
- **Seen at** Stripe Bug Squash; Google code comprehension; PostHog debug (no AI)

### DBG-3 · Intermittent bugs — search and save
`debugging · ui · react-ts · D4 · Target 30 · Window 45`
- **Tags** debugging, race-condition, double-submit · **Shape** F7
- **Prompt.** Users report three intermittent bugs. Reproduce each with the mock API's latency controls, then fix.
  1. Search sometimes shows results for an older query.
  2. Clicking Save quickly creates duplicate records.
  3. After a **failed** save, the "Unsaved changes" banner disappears even though nothing was saved.
- **Planted** no stale-response guard · the button is disabled only after the `await`, so two clicks get through · the saved snapshot is updated **before** the save request resolves.
- **Core (tested)** scripted-latency tests for all three, failing on the original code, green after.
- **Design bar (reviewed)** written repro steps per bug.
- **Requires** rtl, user-event, clock, mock, req-log, multi-file
- **Traps** [code] "fixing" the race with a longer debounce · [code] disabling the button without guarding the handler.
- **Warmups** W16, W40, W42, W57
- **Seen at** R03: race conditions are the most cited gap in typeahead/integration rounds; Stripe Bug Squash

## A12. Extend an existing app (EXT)

> The most common real format in 2025–26: a working codebase, a new requirement, existing tests must stay green.

### EXT-1 · Add a feature to an orders dashboard
`practical · extend · react-ts · D3 · Target 45 · Window 65`
- **Tags** extend, reading-code, filters, bulk-actions · **Shape** F1, F5
- **Prompt.** A ~300-line orders dashboard (list, detail drawer, status badges, a fetch layer) with 10 passing tests. Product asks for: (1) a status filter with counts per status, and (2) selecting rows to bulk-mark them "Shipped".
- **Contract** existing exports unchanged; filter is a select labelled "Status"; option texts "All (N)", "Pending (N)"…; row checkboxes labelled by order number; bulk button "Mark shipped (N)"; request body `{ ids: string[], status: 'shipped' }`.
- **Core (tested)**
  - All 10 existing tests still pass.
  - Filter counts are correct and update after a bulk action.
  - Bulk action sends **one** request (`POST /api/orders/bulk-status`) and updates the selected rows; failure leaves rows unchanged and shows "Couldn't update".
  - Selection survives filtering, but the bulk action applies **only to selected rows currently visible**; the button reads "Mark shipped (N)" with that count. Selection clears after a successful bulk action.
- **Design bar (reviewed)** follows the codebase's existing patterns (fetch layer, state shape) rather than bolting on a parallel one; counts derived.
- **Requires** rtl, user-event, clock, mock, req-log, multi-file
- **Traps** [process] rewriting code that wasn't asked about · [code] counts stored and drifting · [code] a request per row.
- **Warmups** W21, W59
- **Seen at** Shopify (pair programming that grows); Meta AI round "extend"; PostHog SuperDay; Stripe Integration

### EXT-2 · Add a new variant across an existing codebase
`practical · extend · react-ts · D3 · Target 40 · Window 60`
- **Tags** extend, discriminated-union, refactor · **Shape** F2, F3
- **Prompt.** A subscription management app models status as `'active' | 'cancelled'` in a union used by types, a reducer, badges, filters and an API mapper (5 files, 12 passing tests). Add **`paused`** (with a `resumesOn` date): the API sends it, users can pause and resume, the badge shows "Paused until <date>", and the filter includes it.
- **Contract** existing exports unchanged; buttons "Pause" and "Resume"; badge text "Paused until 12 Jan".
- **Core (tested)**
  - 12 existing tests still pass.
  - Pause/Resume call the API and update the row.
  - The badge and the filter handle `paused`.
  - `typecheck`: the codebase compiles. The starter's switches end in `assertNever(status)`, so a missed case is a compile error.
- **Design bar (reviewed)** `resumesOn` exists only on the `paused` variant; no `default:` added to silence the compiler; the change found by following the compiler rather than by text search. Dates rendered with the starter's `formatDate` (§0.5).
- **Requires** rtl, user-event, mock, req-log, multi-file, typecheck
- **Traps** [code] `resumesOn?: Date` on every subscription · [code] adding `default:` to silence the compiler · [process] missing the API mapper.
- **Warmups** W18, W19, W59
- **Seen at** "extend this repo" rounds (Shopify, Meta AI round, Atlassian browser coding)

## A13. Real-time, timers and streaming (RT)

### RT-1 · Streaming chat UI
`practical · ui · react-ts · D4 · Target 45 · Window 65`
- **Tags** streaming, async-iterator, abort · **Shape** F2, F8
- **Prompt.** A chat panel. Sending a message calls the injected `streamReply(prompt, signal)`, an async iterator of text chunks. Render the assistant's reply as it streams.
- **Contract** `export default function Chat()`. Textarea labelled "Message"; buttons "Send" and "Stop"; message list `role="log"`; stopped replies end with the text "(stopped)"; error text "Reply failed" + "Retry".
- **Core (tested)**
  - Chunks append in order to the current reply; previous turns stay.
  - Stop aborts mid-stream, keeps the partial reply and marks it "(stopped)".
  - An error mid-stream keeps the partial text and shows Retry.
  - No second send while streaming; Enter sends, Shift+Enter adds a newline.
- **Design bar (reviewed)** per-message status as a union; chunk appends via functional updates (no stale-closure losses).
- **Mock API** `streamReply` helper: chunk delay, chunk count, `failAfter(n)`.
- **Requires** rtl, user-event, clock, helpers
- **Stretch** auto-scroll unless the user has scrolled up (testable in the real-browser runner, §0.5) · edit and resend a previous message.
- **Traps** [code] the conversation as one string · [code] `setState(reply + chunk)` from a stale closure.
- **Warmups** W17, W41, W45
- **Seen at** OpenAI (streaming ChatGPT-style UI, Dec 2025–Feb 2026)

### RT-2 · Toast notifications
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** toasts, timers, queue, aria-live · **Shape** F7, F8
- **Prompt.** Build `toast(message, options)`, callable from anywhere in the app, rendering stacked toasts in a corner.
- **Contract** `export function toast(message: string, opts?: { type?: 'info' | 'error'; duration?: number }): string` (returns an id); `export function Toaster()`. Close buttons named "Dismiss".
- **Core (tested)**
  - Auto-dismiss after `duration` (default 4000 ms); manual Dismiss works.
  - Hovering the toast region pauses **all** visible toasts' timers; leaving resumes each with its **remaining** time.
  - At most 3 visible; extras queue (FIFO) and appear as others leave. A queued toast's timer starts only when it becomes visible.
  - `Toaster` renders **persistent** live regions on mount (`role="status"` for info, `role="alert"` for errors) and toasts are inserted into them, so screen readers announce them.
- **Design bar (reviewed)** a small external store with subscribe; the `toast()` function doesn't need React context.
- **Requires** rtl, user-event, clock
- **Stretch** `toast.promise(p, { loading, success, error })` · dedupe identical messages.
- **Traps** [code] restarting the full duration on resume · [code] timers not cleared when a toast leaves · [code] a live region mounted with the toast (often not announced).
- **Warmups** W02, W46
- **Seen at** OpenAI (toast notifications, manual and timed dismissal)

## A14. Games and state machines (GAME)

### GAME-1 · Connect-N
`practical · ui · react-ts · D3 · Target 45 · Window 65`
- **Tags** game, reducer, state-machine, config · **Shape** F2
- **Prompt.** Connect Four, but rows, columns and win length come from props (default 6 × 7, connect 4).
- **Contract** `export function reducer(state, action)` with actions `{ type: 'drop', column }` and `{ type: 'restart' }`; `export function initialState(rows, cols, connect)`; `export function cellAt(state, row, col): 0 | 1 | 2` (row 0 = top) so tests read the board without depending on its internal shape; `export default function Game(props)`. Columns are buttons named "Column N"; status text "Player 1's turn", "Player 2 wins", "Draw"; button "Restart".
- **Core (tested)**
  - Drops land in the lowest empty cell; players alternate; a full column is ignored.
  - Wins detected vertically, horizontally and on both diagonals, for any connect length.
  - Draw on a full board; input ignored once the game is over; Restart resets everything, including whose turn it is.
- **Design bar (reviewed)** win checked through the last move only; the state is a union (`playing | won | drawn`) so "winner while playing" can't exist; no mutation.
- **Requires** rtl, user-event
- **Stretch** highlight the winning line · undo.
- **Traps** [code] `winner`, `isOver` and `current` as separate state · [code] mutating the board (breaks undo and React updates).
- **Warmups** W18, W21, W41
- **Seen at** Airbnb, Uber (Connect Four)

### GAME-2 · Grid lights — reverse-order timer
`practical · dom · vanilla · D2 · Target 30 · Window 45`
- **Tags** grid, timers, ordering · **Shape** F8, F7
- **Prompt.** No framework. A 3×3 grid with the center cell absent. Clicking a cell lights it. When all 8 are lit, they turn off one at a time in **reverse order** of activation, 300 ms apart. Clicks during turn-off are ignored.
- **Contract** fixture `<div id="grid">`; export `init(root)` returning `destroy()`. Cells are buttons named "Cell 1"…"Cell 8" with `aria-pressed`.
- **Core (tested)**
  - Reverse-order deactivation: the last-lit cell goes off 300 ms after the 8th click, then one more every 300 ms.
  - Clicks ignored during deactivation; clicking a lit cell does nothing.
  - `destroy()` clears pending timers.
- **Design bar (reviewed)** activation order stored as data (an array of ids).
- **Requires** fixture, clock
- **Stretch** grid shape from a 2D array of 1/0.
- **Traps** [code] lit booleans only (order lost) · [code] timers never cleared.
- **Warmups** W03
- **Seen at** Uber (Grid Lights)

## A15. Data transformation (DATA)

### DATA-1 · Weekly activity report
`practical · js · ts · D2 · Target 25 · Window 35`
- **Tags** transform, groupBy, aggregation, dates · **Shape** F5
- **Prompt.** Given session records `{ userId, startedAt (ISO), minutes, type }`, return, per user per ISO week: total minutes, session count, and most common type.
- **Contract** `export function weeklyReport(records): { rows: { week: string; userId: string; total: number; count: number; topType: string }[]; skipped: number }`. Week key is the ISO week, zero-padded (`2026-W05`), computed in UTC.
- **Core (tested)**
  - Sorted by week asc, then total desc, then `userId` asc.
  - `topType` ties broken alphabetically.
  - Invalid rows (missing `userId`; `minutes` not a finite number or negative; unparseable date) skipped and counted.
  - Input not mutated.
- **Requires** —
- **Stretch** top 3 users per week · streaks.
- **Traps** [code] local time for week boundaries · [code] incomplete tie-breaks.
- **Warmups** W23, W25, W38
- **Seen at** Amazon FEE (JS data transformation)

### DATA-2 · Diff two snapshots
`practical · js · ts · D2 · Target 25 · Window 35`
- **Tags** diff, keyBy, deep-equal · **Shape** F5
- **Prompt.** Given yesterday's and today's member lists (arrays of objects, each with a unique `id`), return what was added, removed and changed.
- **Contract** `export function diff(before, after): { added: string[]; removed: string[]; changed: { id: string; fields: { path: string; before: unknown; after: unknown }[] }[] }`. Paths are dot paths (`address.city`); arrays compare **by order** and are reported as one change at the array's path.
- **Core (tested)** all three buckets, sorted by id; nested object changes reported at the deepest differing path; unchanged nested arrays not reported; key order ignored.
- **Requires** —
- **Stretch** ignore listed fields (`updatedAt`) · `applyDiff`.
- **Traps** [code] `===` on objects · [code] nested loops over both lists.
- **Warmups** W24, W58
- **Seen at** Amazon (data transformation); Google list (deep equal)

## A16. Backend for a full-stack loop (BE)

> Pure TypeScript server-side logic, no framework: the backend half of a full-stack practical round, sized for the app's runner.

### BE-1 · Rate limiter
`practical · backend · ts · D2 · Target 30 · Window 45`
- **Tags** rate-limit, time-window, clock · **Shape** F7
- **Prompt.** Implement a per-key limiter allowing at most `limit` requests per rolling `windowMs`.
- **Contract** `export function createLimiter(opts: { limit: number; windowMs: number; now?: () => number }): { allow(key: string): { allowed: boolean; retryAfterMs: number } }`. Window is rolling and half-open.
- **Core (tested)**
  - `limit` requests allowed, the next rejected, then allowed again once the oldest leaves the window.
  - `retryAfterMs` is exact.
  - Keys are independent.
  - Rejected requests don't count toward the limit.
- **Requires** —
- **Redirects** "switch to a token bucket that allows short bursts" (same interface).
- **Stretch** a cost per request · a global limit on top of per-key ones.
- **Design bar (reviewed)** memory per key bounded by `limit` (old timestamps dropped).
- **Traps** [code] fixed windows that allow 2× at the boundary · [code] timestamps that grow forever.
- **Warmups** W37, W62
- **Seen at** Stripe (rate limiter); common backend practical

### BE-2 · REST handlers — notes API
`practical · backend · ts · D3 · Target 45 · Window 65`
- **Tags** rest, validation, pagination, idempotency · **Shape** F2, F5
- **Prompt.** Write two handlers as pure functions over an in-memory store: list notes with cursor pagination, and create a note with validation and an idempotency key.
- **Contract** `export function listNotes(req: { query: Record<string, string> }, db: Db): HandlerResult` and `export function createNote(req: { headers: Record<string, string>; body: unknown }, db: Db): HandlerResult`, where `HandlerResult = { status: number; body: unknown }` and `Db = { notes: Note[]; idempotency: Map<string, unknown>; now(): number; newId(): string }`. Notes are `{ id, title, body, createdAt }`. Header names are lower-case (`idempotency-key`).
- **Core (tested)**
  - `listNotes`: `limit` default 20; non-numeric, < 1 or > 100 → 400; malformed cursor → 400; returns `{ items, nextCursor }` (`null` on the last page); items newest first; an opaque cursor stays correct when new notes are inserted between pages (no duplicates, no skips).
  - `createNote`: validates `title` (1–100 chars) and `body` (string) → 400 `{ errors: { field: message } }`; success → 201 with the note.
  - Same `Idempotency-Key` + same body → the **same** 201 response with no second note; same key + different body → 409.
- **Design bar (reviewed)** validation returns a typed result rather than throwing; the cursor is based on `(createdAt, id)`, not an offset.
- **Requires** —
- **Stretch** `PATCH` with partial validation · rate limit from BE-1.
- **Traps** [code] offset pagination (duplicates when inserting) · [code] trusting `body`'s shape without validating · [code] idempotency keyed on the key alone.
- **Warmups** W14, W61, W63
- **Seen at** full-stack practical rounds (PostHog SuperDay builds a small service; Stripe's API-shaped exercises)

## A17. Writing tests (TEST)

> The review rubric scores testing habits, so two problems ask only for tests. Graded by **mutants**: your tests must pass on the correct implementation and fail on the planted broken versions.

### TEST-1 · Unit tests for a duration formatter
`practical · tests · ts · D2 · Target 25 · Window 35`
- **Tags** testing, edge-cases, mutation · **Shape** —
- **Prompt.** `formatDuration(ms)` turns milliseconds into "1h 02m", "45s", "0s", "-3m 10s" (ASCII hyphen), etc. Its implementation is given and correct. Write the test file.
- **Core (tested)** your suite passes on the real implementation and kills **at least 7 of the 9** hidden mutants (off-by-one at unit boundaries, rounding vs truncating, missing zero padding, negative handling, `0` case).
- **Design bar (reviewed)** one behaviour per test; descriptive names; boundaries chosen deliberately, not at random.
- **Requires** multi-file, mutants
- **Traps** [code] snapshotting outputs from the real code without thinking · [code] only happy-path cases.
- **Warmups** W60
- **Seen at** testing expected at Amazon ("well-tested"), Stripe, Shopify (testability) and in AI rounds (R03 §3.2)

### TEST-2 · Component tests for a filterable list
`practical · tests · react-ts · D3 · Target 30 · Window 45`
- **Tags** testing, rtl, user-event, mutation · **Shape** —
- **Prompt.** A `FilterableList` (search box, category select, empty state, keyboard selection) is given and correct. Write its tests with React Testing Library.
- **Core (tested)** passes on the real component; kills **at least 6 of 8** hidden mutants (filter ignores case, empty state never shows, selection index not reset on filter change, Enter selects the wrong item, label missing, etc.).
- **Design bar (reviewed)** queries by role and name (not test ids or class names); `user-event` over `fireEvent`; no implementation details asserted.
- **Requires** rtl, user-event, multi-file, mutants
- **Traps** [code] `getByTestId` everywhere · [code] asserting on internal state.
- **Warmups** W59
- **Seen at** same as TEST-1

## A18. Performance (PERF)

### PERF-1 · Virtualized list — 10,000 readings
`practical · perf · react-ts · D4 · Target 45 · Window 65`
- **Tags** virtualization, scroll, windowing · **Shape** F4
- **Prompt.** Render 10,000 heart-rate readings in a scrollable list of fixed row height without rendering all of them.
- **Contract** `export function VirtualList({ items, rowHeight, height, overscan = 5, renderRow })`. Scroll container `role="list"`.
- **Core (tested)**
  - At any scroll position, the rendered rows are exactly the visible ones plus `overscan` on each side (tests set `scrollTop` and fire `scroll`; no real layout needed).
  - The scroll height equals `items.length × rowHeight`.
  - `items` shrinking while scrolled near the end doesn't render blank space.
- **Design bar (reviewed)** visible range computed from `scrollTop`, not per-row measurement; scroll handler doesn't re-render rows that stayed visible.
- **Requires** rtl
- **Stretch** variable row heights · keyboard selection that scrolls the selected row into view.
- **Traps** [code] rendering all rows and hiding them · [code] range math off by one at the bottom.
- **Warmups** W05, W65
- **Seen at** "infinite/virtualized list" is a common performance follow-up in UI rounds (R03 data table and feed problems)

### PERF-2 · Fix a slow filter
`practical · perf · react-ts · D3 · Target 30 · Window 45`
- **Tags** performance, memoization, re-renders · **Shape** —
- **Prompt.** A member directory (2,000 rows) re-renders every row on every keystroke in the filter box. The starter has render counters on every row and on each parent component. Make typing cheap.
- **Core (tested)** typing one character re-renders only rows whose visibility changed plus at most 2 parent components (render counter); results unchanged; existing tests pass.
- **Design bar (reviewed)** fixes the cause (unstable props, state too high, derived list recomputed) rather than sprinkling `memo` everywhere; can explain each change.
- **Requires** rtl, user-event, multi-file
- **Stretch** `useDeferredValue` for the list and why.
- **Traps** [code] `memo` on rows while still passing a new inline `onSelect` each render · [code] storing the filtered list in state via an effect.
- **Warmups** W07, W42, W64
- **Seen at** React performance follow-ups in UI rounds (R03 §2.1 data table, autocomplete)


## A19. Custom hooks (HOOK)

### HOOK-1 · `usePersistentState` — synced across components
`practical · ui · react-ts · D3 · Target 30 · Window 45`
- **Tags** hooks, localStorage, external-store · **Shape** F5
- **Prompt.** Write `usePersistentState(key, initial)`: like `useState`, but saved to `localStorage`, restored on load, and kept in sync between every component using the same key.
- **Contract** `export function usePersistentState<T>(key: string, initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void]`. Values are JSON-serialised.
- **Core (tested)**
  - First render uses the stored value if present, else `initial` (a lazy initialiser is called at most once per mount).
  - Setting writes to storage and re-renders; functional updates use the latest value.
  - Two components using the same key update together.
  - Corrupt JSON at the key falls back to `initial` without throwing; a `setItem` that throws (quota) keeps working in memory.
- **Design bar (reviewed)** a small external store per key read with `useSyncExternalStore`, rather than effects copying state around.
- **Requires** rtl, user-event, storage-shim
- **Stretch** cross-tab sync via the `storage` event · `remove()` back to `initial`.
- **Traps** [code] reading storage in the render body on every render · [code] `JSON.parse(null)` quietly returning `null` · [code] two instances drifting apart.
- **Warmups** W46, W69
- **Seen at** useLocalStorage (old bank #13); Anthropic practice lists (localStorage with expiry)

### HOOK-2 · `useInterval` — workout timer
`practical · ui · react-ts · D3 · Target 25 · Window 40`
- **Tags** hooks, timers, refs, stale-closure · **Shape** F7
- **Prompt.** Write `useInterval(callback, delay)` and use it for an interval-training timer: work and rest phases, pause, and a speed control that changes the delay while running.
- **Contract** `export function useInterval(callback: () => void, delay: number | null): void`; `export default function IntervalTimer({ workSec, restSec, rounds })`. Buttons "Start", "Pause", "Reset"; status text "Work 0:17 · Round 2 of 8", "Rest 0:05 · Round 2 of 8", "Done".
- **Core (tested)**
  - `delay: null` pauses; changing `delay` restarts the interval at the new rate without a burst of catch-up calls.
  - The callback always sees the latest props and state, without the interval resetting on every render.
  - The timer counts down, switches phases, advances rounds and stops at "Done".
  - Unmount clears the interval.
- **Design bar (reviewed)** latest callback held in a ref; the interval effect depends only on `delay`.
- **Requires** rtl, user-event, clock
- **Stretch** drift correction against clock time rather than counting ticks.
- **Traps** [code] `callback` in the effect's dependencies (resets every render) · [code] counting with a stale `count` captured at mount.
- **Warmups** W02, W70
- **Seen at** timers + hooks in UI rounds (Uber: React hooks with async/timers; Airbnb: carousel with per-slide durations)

---

## Coverage check

| Round family (R03) | Covered by |
|---|---|
| UI build | UI-1–4, APP-1–3, FORM-1–3, STATE-1–3, GAME-1–2, RT-1–2 |
| JS utility | JSU-1–3, ASYNC-1–3, DATA-1–2 |
| API integration | API-1–3, APP-1, RT-1, EXT-1 |
| Debugging | DBG-1–3 |
| Extend an existing codebase | EXT-1–2, PERF-2 |
| Data modeling / domain logic | MODEL-1–3, STATE-1–3, SCHEMA-1–3 |
| Vanilla DOM | DOM-1–2, GAME-2 |
| Backend half of full-stack | BE-1–2, MODEL-1–3 |
| Testing | TEST-1–2 |
| Performance | PERF-1–2 |
| Custom hooks | HOOK-1–2 |
| SQL | **Later (deferred Dec 18):** entries wait in `question-bank-later.md`. Practise outside the app until then. |
| AI-assisted | **Out of scope by design** (the app never writes code). Practise outside the app. |

**Backlog (not in this version):** live event feed with corrections (was RT-3; rare and ambiguous), image carousel with autoplay (timers + a11y), infinite scroll with `IntersectionObserver`, progress bars, drag-and-drop with the native API, Python versions once Pyodide lands.

---

# Part B — Warmups

Short (3–10 min), each building **one fundamental a main problem depends on**. Mostly pure functions with tests, so they run in the test output panel. Do 1–3 before the problem they feed, or a handful as a floor-day session.

Warmups are Orbit-only by default. **Check** says how a warmup is verified: `test` (hidden tests) · `type` (typecheck) · `predict` (you write the expected output as an array, then it's compared).

### B1. Closures and timers
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W01 | `once(fn)`: first call runs `fn`; later calls return the first result | test | 3 | JSU-2 |
| W02 | `createTimer(onDone, ms)` with `pause()`, `resume()`, `remaining()` | test | 8 | RT-2, HOOK-2 |
| W03 | `sleep(ms, signal?)`: resolves after `ms`; abort rejects and clears the timer | test | 5 | ASYNC-2, GAME-2 |
| W04 | Event-loop order: a snippet mixing `setTimeout`, `Promise.then`, `queueMicrotask` and sync logs. Write `expected = [...]` | predict | 4 | JSU-3, ASYNC-1 |
| W05 | `throttle(fn, wait)` with leading and trailing calls | test | 8 | JSU-1, PERF-1 |

### B2. `this` and wrappers
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W06 | `logCalls(fn)`: wrapper that records args and keeps `this` and the return value; works as an object method | test | 4 | JSU-1 |
| W07 | `memoize(fn, keyFn?)` | test | 6 | ASYNC-3, PERF-2 |

### B3. Promises
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W08 | `promisify(fnWithCallback)` for `(err, value)` callbacks | test | 5 | JSU-3 |
| W09 | Fix a function that awaits 5 independent requests one by one; first write the expected total time for both versions | predict + test | 5 | ASYNC-1, API-2 |
| W10 | `splitSettled(results)` → `{ values, errors }` from `allSettled` output, narrowing the union | test | 4 | JSU-3, API-2 |
| W11 | Worker-pool skeleton: N async workers pulling the next index from a shared counter until the list is done | test | 8 | ASYNC-1 |
| W12 | `backoffDelay(attempt, baseMs, maxMs)` and a full-jitter variant with an injected `random` | test | 4 | ASYNC-2 |

### B4. Fetch and HTTP
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W13 | `fetchJson<T>(url, init?)`: throws `HttpError` with `status` when `!res.ok` | test | 6 | FORM-1, API-1, API-2, API-3 |
| W14 | `buildUrl(base, params)` with `URLSearchParams`: skips `undefined`; a space becomes `+` and `&` becomes `%26`; and `parseQuery(url)` back | test | 5 | API-1, BE-2 |
| W15 | Send a JSON `PATCH` correctly (headers + `JSON.stringify`); a test reads the request log | test | 3 | FORM-1, API-3, DBG-1 |
| W16 | `latestOnly(fetcher)`: each call aborts the previous in-flight call | test | 8 | APP-1, FORM-1, DBG-3 |
| W17 | `isAbortError(err)` and a handler that ignores aborts but surfaces real failures | test | 3 | APP-1, ASYNC-2, RT-1 |

### B5. State shape and TypeScript
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W18 | Refactor `{ isLoading, isError, data, error }` into a `FetchState<T>` union and render it with an exhaustive `switch` (`never` check) | type + test | 8 | APP-1, APP-3, FORM-3, API-1, API-3, EXT-2, GAME-1 |
| W19 | A `Field` union over kinds (text, select) and a `renderField` switch; a select without `options` must not compile | type | 6 | SCHEMA-1, SCHEMA-3, EXT-2 |
| W20 | Derive `canGoBack`, `canGoNext` and a page label from `{ page, totalPages }` (no stored booleans) | test | 3 | APP-2, FORM-3, API-1, STATE-3 |
| W21 | Immutable updates: toggle an id in a `Set`, update one item by id in an array, update a nested field; originals untouched | test | 6 | UI-1, APP-2, APP-3, SCHEMA-3, API-3, STATE-1, STATE-2, DBG-2, EXT-1, GAME-1 |
| W22 | `ColumnDef<Row, V>` with `accessor` and `cell` so `cell`'s value is inferred | type | 6 | SCHEMA-2 |

### B6. Collections and transforms
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W23 | `groupBy(items, keyFn)` → `Map`, stable order inside groups | test | 4 | MODEL-1, DATA-1 |
| W24 | `keyBy(items, keyFn)` and a join of two arrays by id with an explicit default for missing | test | 5 | API-2, MODEL-3, DATA-2 |
| W25 | Stable multi-key sort with tie-breakers (e.g. week asc, total desc, id asc) | test | 5 | APP-2, SCHEMA-2, MODEL-2, DATA-1 |
| W26 | `view(rows, { filter, sort, page, size })`: filter → sort → slice, page clamped into range | test | 6 | APP-2, STATE-1 |
| W27 | `uniqueBy(items, keyFn, keep: 'first' \| 'last')` | test | 4 | MODEL-3 |
| W28 | `chunk(items, size)` | test | 3 | API-2 |
| W29 | A registry keyed by arbitrary strings: show `"toString"` and `"__proto__"` breaking a plain object, then fix with `Map` | test | 4 | JSU-2, MODEL-2 |

### B7. Recursion and trees
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W30 | `visibleNodes(tree, expanded: Set)` → flat list with depth; collapsed subtrees excluded | test | 6 | APP-3 |
| W31 | `checkState(node, checkedLeaves)` → `'checked' \| 'unchecked' \| 'indeterminate'` at any depth | test | 6 | STATE-2 |
| W32 | `pathTo(root, target)` → child indexes from root (`null` if absent) | test | 5 | APP-3, DOM-2 |
| W33 | Pre-order walk of a DOM subtree (document order), iterative with a stack | test | 5 | DOM-2 |

### B8. Ordering and time
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W34 | `rankBetween(a, b)` for inserting between two items; 20 inserts in one gap stay ordered | test | 6 | STATE-1 |
| W35 | `insertByTime(events, event)` keeping a list sorted by timestamp when events arrive out of order (ties by insertion) | test | 5 | MODEL-1, MODEL-2 |
| W36 | `parseMoney("$1,234.50")` → `123450` integer cents; garbage rejected | test | 4 | DBG-2 |
| W37 | `isActive(now, start, end)` on a half-open `[start, end)`; tests at both boundaries | test | 3 | ASYNC-3, MODEL-1, MODEL-2, BE-1 |
| W38 | ISO week key (`2026-W51`) for a UTC timestamp, including year-boundary weeks | test | 6 | DATA-1 |

### B9. React mechanics
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W39 | Controlled form: `<form onSubmit>` + `preventDefault`, labelled inputs, submit inside the form; Enter submits | test | 5 | UI-3, FORM-1, FORM-3, SCHEMA-1 |
| W40 | `useEffect` fetch with cleanup, two versions: ignore flag and `AbortController`; switching ids fast never shows stale data | test | 6 | APP-1, API-1, DBG-1, DBG-3 |
| W41 | `useReducer` machine `idle → running → done`, invalid transitions ignored (reducer tests) | test | 5 | STATE-3, RT-1, GAME-1 |
| W42 | Replace an effect that syncs derived state (`useEffect(() => setTotal(...))`) with a computed value | test | 3 | SCHEMA-3, DBG-3, PERF-2 |
| W43 | Fix index-as-key in a reorderable list of inputs: typed text follows its item | test | 4 | DBG-1 |
| W44 | Pure `history` reducer: `past / present / future` with `set`, `undo`, `redo` (set clears future) | test | 6 | STATE-3 |
| W45 | Consume an async iterator with `for await`, append via functional `setState`, stop with an `AbortSignal` | test | 6 | RT-1 |
| W46 | Tiny external store (`subscribe`, `getSnapshot`, `set`) read with `useSyncExternalStore` | test | 6 | RT-2, HOOK-1 |
| W47 | Ref array: focus box *i* programmatically; a paste handler that splits digits across boxes | test | 6 | FORM-2 |
| W48 | Set a checkbox's `indeterminate` via a ref in an effect | test | 3 | STATE-2 |

### B10. Accessibility and DOM events
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W49 | `nextIndex(current, key, length, { wrap })` for arrows and Home/End, including an empty list | test | 4 | UI-1, UI-2, UI-4, APP-1 |
| W50 | Store the trigger element on open; restore focus to it on close | test | 4 | UI-3 |
| W51 | `getFocusable(container)` and Tab/Shift+Tab wrapping at the ends | test | 6 | UI-3 |
| W52 | Read and write a query param with `replaceState`; react to `popstate` | test | 5 | UI-2 |
| W53 | Wire a static combobox: `role="combobox"`, `aria-autocomplete`, `aria-controls` → listbox, `aria-activedescendant` following arrows | test | 6 | APP-1 |
| W54 | Input with label, hint and error (`htmlFor`, `aria-describedby`, `aria-invalid`), asserted via `getByRole(..., { name, description })` | test | 4 | FORM-1, SCHEMA-1, DBG-1 |
| W55 | Event delegation: one listener, `event.target.closest('[data-id]')`; rows added later still work | test | 4 | DOM-1 |
| W56 | Render user text safely: show the `innerHTML` exploit, then fix with `textContent` | test | 3 | DOM-1 |

### B11. Testing and debugging
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W57 | Five 3-line snippets, one bug each (missing `await`, stale closure, mutation, `==` coercion, missing `return` in `map`). Submit the bug names as an array before running | predict | 5 | DBG-1, DBG-2, DBG-3 |
| W58 | `deepEqual(a, b)` for plain objects, arrays, `NaN`, `Date` (no cycles) | test | 8 | DATA-2 |
| W59 | Write one RTL test: render, query by role and name, `user.click`, assert visible text | test | 5 | EXT-1, EXT-2, TEST-2 |
| W60 | Write unit tests for `clamp(n, min, max)` that kill 4 given mutants | test | 5 | TEST-1 |

### B12. Backend and performance
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W61 | `validate(body)` returning `{ ok: true, value } \| { ok: false, errors }` without throwing | type + test | 6 | BE-2 |
| W62 | Token-bucket math: `tokensAt(now)` given capacity, refill rate and last refill | test | 5 | BE-1 |
| W63 | Encode/decode an opaque cursor (base64 of `{ createdAt, id }`), rejecting malformed input | test | 4 | BE-2 |
| W64 | Count renders with a ref; wrap a child in `memo`, then stabilise its callback prop with `useCallback` and show the count drop (and that `useCallback` alone does nothing) | test | 5 | PERF-2 |
| W65 | `visibleRange(scrollTop, rowHeight, height, count, overscan)` → `[start, end)` | test | 4 | PERF-1 |

### B13. Hooks
| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W69 | `safeParse(raw, fallback)`: a JSON parse that never throws and treats `null` as missing | test | 3 | HOOK-1 |
| W70 | `useLatest(value)`: a ref that always holds the latest value, read inside a long-lived callback | test | 4 | HOOK-2 |

---

## Decisions log


### Round 1: two cold reviews of v1

Reviewer A read as a senior practical-round interviewer; reviewer B read for learning design and implementability in the app. Both read only v1 and the app spec. **A** = accepted, **M** = accepted with changes, **R** = rejected.

| # | Finding (who) | Call | What changed and why |
|---|---|---|---|
| D1 | Core mixes testable lines with design claims that v0/v1 can't judge, since model review arrives in v2 (A, B: both rank it #1) | A | Core split into **Core (tested)**, which gates pass, and **Design bar (reviewed)**, which never gates in v0/v1. Design claims like "one collection" moved to the design bar. A two-array kanban can pass Ascension in v0; the review catches it once v2 exists. That's the honest trade. |
| D2 | Random-latency tests are flaky; no deterministic harness (A, B) | A | §0.3: seeded mock API, scripted `delay`/`failNth`/`failIds`/`empty`, a request log, one shared clock. Every race test now names its script. |
| D3 | No contract or starter code, so hidden tests have nothing fixed to query (A, B) | M | A **Contract** line per problem pins exports, signatures, roles, labels and status strings. SCHEMA-1 pins the field keys (`type`, `name`, `label`, `options`) so a test can write a third schema. The design under test is the union, not the key names. Full starter files and reference solutions are **reserved fields** written at implementation time: writing 47 starter repos now would be speculative. |
| D4 | The spec doesn't promise the runner capabilities the bank needs (B) | A | §0.2 lists them with codes; each problem has a **Requires** line. Recommendation: fold §0.2 into the spec's "Run, tests and console" section before v0 (not done here: this pass only changes the bank). |
| D5 | v0 seed needs more runner than v0 has (B) | M | Two-stage seed: JSU-1, STATE-1, SCHEMA-1 first (no mock API), then APP-1, API-1, DBG-1. Typeahead stays in v0 as the spec says, just second. |
| D6 | MODEL pass bar skips the level where weak models break; targets mis-sized (A) | A | Core is L1–L3 for all three; L4 is stretch. Targets: MODEL-1 45, MODEL-2 50, MODEL-3 40. |
| D7 | Replace MODEL-2 with a backend problem (A) | M | Added BE-1 and BE-2 instead and **kept MODEL-2**: the progressive-level OA format is common and fast to drill. Its "Seen at" now says the format is the point, not the bank employers. |
| D8 | Coverage is all greenfield; "extend an existing codebase" is missing (A) | A | New category **EXT** (EXT-1 feature in a 300-line dashboard, EXT-2 new union variant across 5 files). Added an `existing-code` set. |
| D9 | No backend at all for a full-stack candidate (A) | A | New category **BE**: rate limiter (BE-1), REST handlers with validation, cursor pagination and idempotency (BE-2). Pure TS, so they run in the existing runner. |
| D10 | No problem asks for tests, yet the rubric scores testing (A) | A | New category **TEST** graded by hidden mutants (TEST-1 unit, TEST-2 RTL). Mutation scoring makes "good tests" machine-checkable. |
| D11 | Performance only appears as follow-ups (A) | A | New category **PERF** (virtualized list; fix a slow filter with a render counter). |
| D12 | No easy on-ramp, no difficulty field (A, B) | A | `difficulty` D1–D5 on every problem; sets ordered easiest first; added UI-4 Star rating (D1, 15 min). Only one easy item added: Part B warmups are the real on-ramp. |
| D13 | Sets table disagrees with per-problem fields; DATA in no set; sets are blocked, not mixed (B) | A | Sets table is now the only source (per-problem set fields removed). Every problem is in at least one set (script-checked). Added five `mix-*` interleaving sets and a `confusable` pairs set. |
| D14 | Warmup mappings half-maintained; W19 (Set) → JSU-2 and W33 (BFS) → DOM-2 actively wrong (A, B). *Warmup IDs in this row are v1 numbers.* | A | Each problem's Warmups list is the single source; the Feeds column is **generated** by script, so the two can't drift. W19→JSU-2 removed (a Set is JSU-2's trap). BFS replaced with a pre-order walk (W33). Weak links removed (W47→ASYNC-2, W35→RT-1, W34→GAME-2, W43→UI-1, W2→JSU-1, W3→ASYNC-1, W9→ASYNC-3). |
| D15 | Missing fundamentals (A, B) | A | New warmups: focusables + Tab wrap (W51), URL state + popstate (W52), combobox wiring (W53), worker pool (W11), backoff math (W12), `for await` + abort + functional setState (W45), external store (W46), ref arrays + paste (W47), `indeterminate` via ref (W48), history reducer (W44), field-kind union (W19), `ColumnDef` inference (W22), Map vs object registry (W29), throttle (W05), one RTL test (W59), mutant-killing unit tests (W60), validation result (W61), token bucket (W62), opaque cursor (W63), render counting (W64), visible range (W65). |
| D16 | Untestable or trivia warmups (A, B) | A | "Predict" items now submit an expected array (W04, W09, W57). Cut flatten and classnames (fed nothing useful). Merged the booleans-to-union refactor into W18, prediction-only W8 into W09, Set toggle into W21. Warmups renumbered W01–W65 (safe: nothing is loaded yet). |
| D17 | Targets too tight (A) | A | UI-3 25→30, FORM-1 35→45, JSU-1 15→20, RT-2 35→45, APP-2 40→45; Windows recomputed. "Window is the countdown, Target is informational" stated in §0. |
| D18 | Type values don't match the spec's (A) | A | `type` uses the spec's values (`practical`, `api`, `debugging`); the finer grain moved to a new `format` field. |
| D19 | Correctness and ambiguity fixes (A, B) | A | APP-1 adds `role="listbox"` + `aria-autocomplete` and keeps focus in the input. RT-2 requires **persistent** live regions mounted before toasts. JSU-2 states snapshot semantics and which copy `off` removes. ASYNC-1's wrong stack-overflow trap replaced with "synchronous throw escapes". ASYNC-2 defines signal passing, already-aborted and `signal.reason`. ASYNC-3 defines the half-open TTL and `invalidate` during a load. SCHEMA-3 says changed-then-hidden fields aren't sent. STATE-1 orders by `createdAt`. DATA-2 defines the shape of `changed` (dot paths, arrays by order). UI-2 uses `replaceState` (popstate is stretch). GAME-2 is vanilla only. MODEL return types defined. APP-3 names the failing folder. FORM-2 states StrictMode on. STATE-3 tests both `ctrlKey` and `metaKey`. |
| D20 | DBG-1's CORS trap can't happen with a same-origin mock (A) | M | The planted unstringified body now returns 400 "Invalid request", a misleading error with the same lesson: don't trust the error's stated layer. |
| D21 | DBG-3 bug 3 had no planted cause (A) | A | Cause: the saved snapshot updates before the save resolves, so a failed save clears the banner. |
| D22 | RT-1 auto-scroll needs real layout (A, B) | A | Moved to stretch, marked untested. |
| D23 | Cut DOM-2 as DSA-flavoured (A) | M | Kept: the vanilla category needs it and Meta reports it. Cut the bundled `getByClass` to stretch, so it's one problem, and fixed the text-node trap. |
| D24 | Cut RT-3, rare and ambiguous (A) | A | Moved to the backlog. RT keeps two problems (streaming, toasts), both OpenAI-reported. |
| D25 | Replace GAME-2 with PERF-1 (A) | R | Kept GAME-2 (vanilla timers + order-as-data, Uber-reported) and **added** PERF instead. The ask was coverage, and the bank can grow. |
| D26 | Schema additions: version, tests hash, status, starter/readonly files, reference solution, tests tagged by tier, redirects vs stretch, briefing FAQ (B) | M | Redirects and Stretch now separate; Traps tagged `[code]`/`[process]`. The rest are listed as **reserved fields** to fill at implementation. |
| D27 | SQL problem via sql.js (A) | R (for now) → **reversed in E9** | Backlog. It needs an in-browser SQLite runner the spec doesn't have yet; revisit when Python/Pyodide lands. |
| D28 | `briefing_faq` (B) | R (for now) | Reserved field; it belongs to the v3 briefing feature. |

### Round 2: final cold review of v2

One fresh reviewer read v2 and the spec with both lenses (interviewer realism, implementability) and checked mappings, sets and windows by script (those held).

| # | Finding | Call | What changed and why |
|---|---|---|---|
| E1 | The mock matcher was undefined, so `delay('q=sq')` would also match `q=squ` and APP-1's race test would test nothing; `failNth`/`empty`/`failIds` signatures drifted between problems | A | §0.3 now has one signature table. `match` is **exact** (method + path + normalised query) or a RegExp/predicate. `failIds` replaced by `failWhere`. Every Mock API line rewritten to that one signature. |
| E2 | No environment policy: real layout or not, StrictMode, shared module state | A | New §0.5: real-browser iframe; StrictMode on for every `react-ts` problem; request counts never include mount-time fetches or aborted requests; fresh module per test; pinned date formatter; clock + injected ids for anything time- or id-sensitive. This revisits D22: auto-scroll is testable after all, but stays stretch because it isn't core to the round. |
| E3 | Contracts leave out data the tests must build | M | **Fixed for all six v0 seeds**, plus the cheap ones elsewhere: SCHEMA-1 schema shape, option type and submitted value types; SCHEMA-2 `column<Row>()` helper so inference survives inside an array; BE-2 `Db` shape, lower-case headers, `limit > 100` → 400; API-3 PATCH body; APP-1/APP-3/API-1/FORM-1 response shapes and validation rules; GAME-1 `cellAt`, so tests don't depend on the board's shape; DATA-2 input is arrays. The rest load as **`status: draft`** and get tightened on implementation. Pinning all 51 now would mean inventing starter code ahead of the app. |
| E4 | Core lines that were still judgment calls | A | MODEL-1 L3 replay semantics defined (validate on record, never rewrite history, `overdrawn()` reports shortfalls); MODEL-3 growing promotes FIFO; RT-2 hover pauses all, and queued timers start when visible; EXT-1 bulk applies to visible selected rows, with the count in the button; GAME-2 first light goes off at 300 ms; BE-1 "bounded memory" moved to the design bar and "rejected requests don't count" added; EXT-2 starter ships `assertNever` (tsc can't see a `default:`); UI-4 pins `data-filled`. |
| E5 | Nondeterminism, including in a v0 seed (STATE-1 ties, unseeded random moves; locale-dependent dates) | A | STATE-1 takes `now` and `newId`, uses `clock` + `rng`, and ties sort by id. Date formatting pinned (§0.5). New `rng` capability. |
| E6 | Under D1, a two-array kanban passes STATE-1, so v0 never checks the miss STATE-1 exists to catch | M | STATE-1's contract now emits **one flat `onChange(cards)` array**, and the move test asserts exactly one card's `columnId` changed. A two-array model can still convert at the boundary, but the contract pushes toward the right model; §0.4's claim is softened to match. Tests can't fully prove internal structure; the design bar covers the rest from v2. |
| E7 | Technically wrong lines | A | FORM-2 trap corrected (StrictMode double-runs updaters, and effects only on mount); UI-4 is a custom radiogroup (native radios wrap); UI-2 design bar no longer penalises read-once-write-through; SCHEMA-1 excess-property check limited to fresh literals; W14 pins `+` for spaces; W63 says "malformed" (base64 can't detect tampering); W64 adds `memo`; JSU-2 `off` follows Node (removes the most recent); TEST-1 pins an ASCII hyphen; GAME-1's whole-board-scan trap removed (correct, just slower; still on the design bar). |
| E8 | Consistency: sets not ordered by difficulty, a non-ID in `confusable`, Stage 2 missing `multi-file`, missing `mutants` and `.d.ts` capabilities, MODEL-2 L3 overloading, DOM-1 "one click listener", PERF-2 parent counters, BE-2 `Response` shadowing the DOM type, DBG-1 under-rated, DATA-1 week padding | A | Themed sets re-sorted by difficulty by script; `confusable` uses W05; Stage 2 lists `multi-file`; `mutants` and the `.d.ts` note added to §0.2; MODEL-2 L3 uses `setAt`/`getAt`…; DOM-1 says "listeners only on the list"; PERF-2's starter counts parents too; `HandlerResult`; DBG-1 → D3; ISO weeks zero-padded and invalid `minutes` defined. Window rule stated as "1.5×, rounded up to 5", so UI-4 = 25 and ASYNC-2 = 40 stand. |
| E9 | Reverse D27: sql.js is a JS library, not a new language runner | A | **Reversed.** New `sql` capability, **SQL-1** (joins, HAVING, top-N per group) and **SQL-2** (schema with constraints and a partial unique index), plus warmups W66–W68. Added to the `full-stack` set. |
| E10 | Coverage gaps: custom hooks, carousel, IntersectionObserver infinite scroll | M | Added **HOOK-1** (`usePersistentState` on an external store) and **HOOK-2** (`useInterval` with a latest-callback ref), plus W69–W70. Carousel and IntersectionObserver went to the backlog: API-2 covers load-more batching, and HOOK-2/RT-2 cover timers. |
| E11 | D20's message didn't really mislead | A | DBG-1's server now answers 400 "Missing required field: slotId", which points at the payload's contents when the bug is its encoding. |
| E12 | FORM-1 and RT-2 at Target 45 are heavy for their Core | R | Kept at 45. The round-1 reviewer judged them too tight at 35. Recalibrate after the first real attempt (`status: calibrated`). |

### Round 3: scope for early versions (Dec 18)

| # | Decision | What changed |
|---|---|---|
| F1 | Early versions are JavaScript, TypeScript and React only; other stacks are added later (Grant's call) | Defers E9 rather than reversing it. Moved the SQL category (SQL-1, SQL-2), warmups W66–W68, the `sql` runner capability, the `sql` stack and format values, and the `sql` set to `question-bank-later.md`, unchanged. `full-stack` is now BE-1, BE-2, API-3, MODEL-1. Runner capabilities for early versions go from 14 to 13. Warmup IDs W66–W68 stay reserved for them, so W69 and W70 keep their numbers. |
| F2 | Phase references follow `docs/product.md` v0.3 | The product doc re-ordered the phases: the pad is v0, the two modes are v1, and each later phase moved back by one (model review is now v3, the briefing v4). Updated the three live references in §0.1 and §0.2. Rows in rounds 1 and 2 keep the phase numbers they were written with. |
| F3 | Personal notes live outside the repo | Notes tied to specific interviews, and personal calibration data, moved to a git-ignored `docs/private/` folder before the repo went public. A few "Seen at" lines now read "first-hand (private notes)" or lost one source. No problem, contract or test changed. |
| F4 | Pools, building blocks and early DSA follow `docs/product.md` v0.4 | The product doc now gives every problem one pool (Orbit or Ascension), adds short building blocks to Orbit, and brings small DSA building blocks in early. No entry in this file changes yet: the pool and block fields join the manifest after JSU-1's is proven, and new content arrives through the agent-written route described there. Whether warmups become building blocks is open decision O16 in the product doc. |
