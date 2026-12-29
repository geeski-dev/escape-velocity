# flake-900x600: scripts and evidence for ticket 49

Throwaway scripts written inside single sessions while ticket 49 was measured (Dec 27 and 28 2026), with
the small text logs they produced. They moved here from the git-ignored `docs/private/` on Dec 29 2026.

**They do not run as they are.** Most point at one session's temporary folder through a constant near the top
(`S=` or `D=`, a path under `/private/tmp/claude-501/`). Build a copy of the pad, point that constant at it,
then run the script. `measure.sh` finds the repo from its own location; that change was not run.

- `scripts/`: the drivers and the made-up tests they load.
- `evidence/`: text logs and summaries. The large `.json` and `.jsonl` traces are git-ignored. In the logs, the
  path to the repo on the machine that ran them is written as `<repo>`.
- What each run showed is in ticket 49's Notes and `DECISIONS.md` D25.
