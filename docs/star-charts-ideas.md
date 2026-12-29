# Star Charts — shape training in Escape Velocity (ideas, Dec 21 2026)

**For the Escape Velocity build thread.** These are ideas from the Career project. Nothing here is decided or built yet. Grant liked all four; build the first-move drill first.

## Why

The skill this trains is **speed to the data model on an unseen problem**. What the research says:

- Experts sort problems by underlying structure; novices sort by the surface story.
- **Comparing 2–3 problems that share a structure**, looking for what they have in common, with the principle revealed afterwards, is the best-supported way to build that skill.
- **Interleaving** confusable problem types, so you have to choose the approach, beats practising one type in a block.

Theme: **Star Charts**. You learn to read constellations, the patterns behind problems. It becomes the third log type the spec mentions ("study"), separate from Orbit and Ascension.

## The shape catalog (from T3)

The question bank already has a **Shape** field on every problem.

- **Frontend shapes:**
  - F1 membership is a field
  - F2 status is a union
  - F3 kinds, not instances
  - F4 cursor into a sequence
  - F5 join by id
  - F6 store the leaves, derive the branches
  - F7 the pending thing is a value
  - F8 order is data
- **DSA shapes (D1–D8):**
  - D1 hash lookup
  - D2 two pointers
  - D3 sliding window
  - D4 BFS
  - D5 tree recursion
  - D6 binary search on a transition
  - D7 heap/top-K
  - D8 DP state

Each card has a **tell** (the cue that signals the shape), a **representation**, an **invariant** sentence and the **surface trap**.

## Feature ideas

### 1. Shape tags and shape-aware shuffle (small; mostly done)
- Every problem already carries `Shape` in `docs/question-bank.md`. Make it a filterable field.
- Shuffle can **interleave by shape** and deliberately put confusable pairs back to back (e.g. "membership is a field" vs "join by id", sliding window vs two pointers).

### 2. First-move drill (build first)
- Show a problem stem only. **~60–90 s timer.**
- The user types three sentences, no code:
  1. **Shape:** "This is a ___ problem because ___ (the tell)."
  2. **State:** "State is ___, and ___ is derived by ___."
  3. **Invariant:** "The thing that must always hold is ___."
- **Grading:**
  - v0: compare against a written answer key (self-check is out per the spec's no-self-score rule, so show the key and log time only).
  - Later: the AI judges the sentences against the key and the shape card. It never writes code.
- Log latency and correctness.

### 3. Sorting round (doubles as the progress test)
- 8–16 problem cards are dragged into shape groups against a clock, scored against an answer key.
- **Baseline and post-test must use different, matched card sets.** Re-sorting the same set measures memory, not recognition.
- Run a fresh set again 2–3 weeks later for a durability number.

### 4. Side-by-side comparison view
- 3 problems that share one shape, side by side. One should be a problem the user has already solved; the other two are new.
- Directive prompts, similarities first:
  1. What is stored in each?
  2. What is derived?
  3. What must always hold?
  4. Where does the surface story mislead?
- The user writes the shared principle in one sentence, **then** the shape card is revealed. Revealing it after is what the research found works best.

## Metrics to track (from T3 §7)

| Measure | Target |
|---|---|
| Unseen sort accuracy | ≥ 80%, or +15 points over baseline |
| First-move accuracy and median latency | ≥ 80% correct, median ≤ 90 s |
| Time to data model on an unseen practical problem | ≤ 5 min, twice, on different days |
| Durability (fresh set 2–3 weeks later) | Within 10 points of the post-test |

## Content needed

- Answer keys per problem: shape, state sentence, invariant. These can be generated from the bank plus T3's catalog.
- Two or three matched 16-card sort sets: 8 frontend and 8 DSA each.
- Comparison triads per shape. T3 §5.2 lists a 10-day set.

## Suggested order

1. Shape field filterable + interleaved shuffle.
2. First-move drill with answer keys and the Star Charts log.
3. Sorting round + baseline/post-test sets.
4. Comparison view.
5. AI judging of first-move answers (with the v2 AI work).
