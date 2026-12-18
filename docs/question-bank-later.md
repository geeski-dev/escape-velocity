# Escape Velocity — question bank, later

Deferred from `question-bank.md` on Dec 18 2026: early versions are JavaScript, TypeScript and React only (decisions log, F1). Nothing here is dropped. The entries are unchanged apart from personal notes, and their IDs stay reserved, ready to move back when the app grows past JS/TS/React.

Runner capability that comes back with them:

| Code | Capability | Why |
|---|---|---|
| `sql` | sql.js (SQLite compiled to WebAssembly) loaded in the sandbox; tests compare result rows | SQL problems |

Set that comes back with them: `sql` (SQL-1, SQL-2). Both problems were also in `full-stack`.

## A20. SQL (SQL)

> Runs on sql.js in the sandbox (`sql`). Tests compare result rows, so output column names and order are part of the contract. Full-stack loops ask for SQL.

### SQL-1 · Queries over a training app
`practical · sql · sql · D3 · Target 35 · Window 55`
- **Tags** sql, joins, group-by, window-functions · **Shape** F5
- **Prompt.** Given `users(id, name, created_at)`, `workouts(id, user_id, type, started_at, minutes)` and `follows(follower_id, followee_id)`, write four queries:
  1. Users with **no** workouts in the 30 days before `:asOf`, with their last workout date (or NULL).
  2. Per user, total minutes per workout type, only for types with at least 3 sessions.
  3. Each user's **top 2** longest workouts (ties broken by earliest `started_at`).
  4. For `:userId`, the people they follow, ranked by total minutes in the 7 days before `:asOf`.
- **Contract** four named queries in `queries.sql`, separated by `-- name: q1` … `-- name: q4`; parameters `:asOf` and `:userId`; exact output columns and order listed in the starter.
- **Core (tested)** all four return the expected rows in the stated order on a seeded dataset that includes ties, NULLs, and users with no rows.
- **Design bar (reviewed)** `LEFT JOIN` + `IS NULL` (or `NOT EXISTS`) for "no workouts"; `HAVING` for the aggregate filter; a window function (`ROW_NUMBER`) for top-N per group.
- **Requires** sql
- **Stretch** a 7-day rolling average per user · q3 without window functions.
- **Traps** [code] `INNER JOIN` dropping users with no workouts · [code] filtering an aggregate in `WHERE` · [code] `LIMIT 2` across the whole table instead of per user.
- **Warmups** W66, W67
- **Seen at** SQL screens in full-stack and data-adjacent loops

### SQL-2 · Schema and queries — appointment booking
`practical · sql · sql · D4 · Target 45 · Window 70`
- **Tags** sql, schema-design, constraints · **Shape** F1, F2
- **Prompt.** Design the tables for a practitioner booking system: practitioners, clients, appointment slots and bookings. A slot holds at most one active booking; a booking can be cancelled and the slot rebooked. Then write the queries.
- **Contract** `schema.sql` creates the tables (with `PRAGMA foreign_keys = ON` in the starter); `queries.sql` holds named statements `open_slots(:practitionerId, :day)`, `book(:slotId, :clientId)`, `cancel(:bookingId)`, `client_history(:clientId)`. Output columns listed in the starter.
- **Core (tested)**
  - Booking a slot that already has an active booking fails with a constraint error.
  - Cancelling frees the slot; rebooking works; `client_history` still shows the cancelled booking.
  - `open_slots` excludes booked slots and orders by start time.
  - A booking for a client who doesn't exist is rejected by a foreign key.
- **Design bar (reviewed)** status as a constrained column (`CHECK (status IN (...))`) or cancelled rows kept with `cancelled_at`; a **partial unique index** on active bookings per slot rather than an application-side check.
- **Requires** sql
- **Stretch** an index for `open_slots` and why · no overlapping slots per practitioner.
- **Traps** [code] deleting cancelled bookings (history lost) · [code] a plain `UNIQUE(slot_id)` that blocks rebooking after a cancel · [code] uniqueness enforced only in app code.
- **Warmups** W66, W68
- **Seen at** data-modeling rounds (R03 §2.3) expressed in SQL; full-stack loops with a schema-design step

## Warmups

| ID | Warmup | Check | Min | Feeds |
|---|---|---|---|---|
| W66 | `LEFT JOIN` + `GROUP BY` + `HAVING`: count per group, keeping groups with zero rows | test | 6 | SQL-1, SQL-2 |
| W67 | Top-N per group with `ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)` | test | 6 | SQL-1 |
| W68 | `CREATE TABLE` with a foreign key, a `CHECK` and a partial unique index; show each rejecting a bad insert | test | 8 | SQL-2 |
