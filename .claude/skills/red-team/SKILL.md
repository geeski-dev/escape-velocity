---
name: red-team
description: "Adversarial review of a spec by a fresh, read-only sub-agent, before tickets are cut. Writes findings to red-team.md next to the spec. Run after /to-spec, before /to-tickets."
disable-model-invocation: true
argument-hint: "<path to spec.md>"
---

The argument is the spec path (e.g. `.scratch/<feature>/spec.md`). If none was given, ask for it. Check the
file exists before going further.

## 1. Delegate the review
Spawn one `Plan` sub-agent and wait for its report. Give it exactly the brief below with the path filled in.
Don't add a summary of the spec, the interview, or your own view: author framing makes reviewers miss
problems. Plan starts without `CLAUDE.md`, so the brief tells it to read it; don't remove that line.

> Red-team the spec at `<path>`. Read it, then `CLAUDE.md`, then `DECISIONS.md`, then the code the spec
> touches. Don't read `red-team.md`. Change no files. You may run short read-only commands (e.g. `node -e`)
> to check how a language or library behaves.
>
> Specs leave out file paths and code by design; that is not a finding.
>
> Posture: assume the spec is flawed. Attack the document, not the author. If it wouldn't change the spec,
> it isn't a finding. A review with zero findings must say, per lens, what was checked and why it held.
>
> Lenses, in order (earlier matters more):
> 1. **Drift and scope creep:** stories or decisions that don't serve the Problem Statement and Solution,
>    contradict Out of Scope, or add components nobody asked for (a database, framework, abstraction layer).
> 2. **Can't be sliced:** nothing demoable until everything lands.
> 3. **Claims vs sources:** anything the spec says about the existing code, `CLAUDE.md`, `DECISIONS.md`, an
>    external API or a setup step. Open the source and check it. Quote both.
> 4. **Contradictions and uncovered inputs:** a decision that breaks a story, two stories that conflict, or
>    an awkward input no story or decision covers (empty, huge, unusual characters, missing, duplicate).
> 5. **Ambiguity:** a story or decision two engineers could build differently; an interface without types;
>    "handle errors" without the errors named.
> 6. **What the tests won't catch:** ways every Testing Decision could pass while the feature is wrong,
>    including no end-to-end check a human could run.
> 7. **Missing decisions:** choices the spec makes silently that a later session could overturn, or that
>    contradict an accepted `DECISIONS.md` entry.
>
> Output a numbered list, most severe first, at most 8 items. Severity: S1 blocks the goal, S2 blocks a
> ticket, S3 costs a session. Each item: `**S<n> — <title>**`, one sentence on the problem, one sentence on
> the change to the spec or the question the human must answer, and the spec line quoted. No code. If you
> have more than 8, keep the most severe and end with "<N> more dropped: <their severities>".

## 2. Record
Write the numbered list (only the list, not any wrapper text around the report) to `red-team.md` in the
spec's folder, under `## <YYYY-MM-DD>`. Add a line `Verdict: _(accepted / rejected — why)_` under each
finding. If the file exists, add the new dated section below the earlier ones. Change no other file.

Then say: "Review recorded in `<path>`. Mark each verdict, edit the spec, then run `/to-tickets`." Stop and
wait.
