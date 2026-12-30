#!/usr/bin/env bash
# Tests ticket-runs.sh both ways. Each case: expected_exit|remote|command_args  ('|' delimiter).
# Run: bash .claude/hooks/ticket-runs.test.sh   (exit 0 = all pass)
set -u
h="$(cd "$(dirname "$0")" && pwd)/ticket-runs.sh"; fail=0; n=0; blocks=0; starts=0
logdir=$(mktemp -d); export HARNESS_LOG_DIR="$logdir" HARNESS_LOG_URL=
d=$(mktemp -d); mkdir -p "$d/.scratch/f/issues"; i="$d/.scratch/f/issues"
printf '# 1\n\n**Status:** ready-for-agent\n\n**Runs:** cloud\n' > "$i/01-cloud.md"
printf '# 2\n\n**Status:** ready-for-agent\n\n**Runs:** cloud (no screen needed)\n' > "$i/02-cloud-reason.md"
printf '# 3\n\n**Status:** ready-for-agent\n\n**Runs:** local (real windows, docs/private)\n' > "$i/03-local.md"
printf '# 4\n\n**Status:** ready-for-agent\n' > "$i/04-no-line.md"
printf '# 5\n\n**Runs:** maybe\n' > "$i/05-unreadable.md"
printf '# 6\n\nThe words Runs: local appear in the text only.\n\n**Runs:** cloud\n' > "$i/06-words-in-text.md"
printf '# spec\n' > "$d/.scratch/f/spec.md"
while IFS='|' read -r want remote args; do
  [ -z "$want" ] && continue
  n=$((n+1)); got=0
  printf '{"hook_event_name":"UserPromptExpansion","command_name":"implement","command_args":%s,"cwd":%s}' \
    "$(printf '%s' "$args" | jq -Rs .)" "$(printf '%s' "$d" | jq -Rs .)" \
    | CLAUDE_CODE_REMOTE="$remote" CLAUDE_PROJECT_DIR="$d" bash "$h" 2>/dev/null >"$logdir/out" || got=$?
  [ -s "$logdir/out" ] && { echo "FAIL it printed to stdout, which reaches the agent :: $args"; fail=1; }
  [ "$got" = "$want" ] || { echo "FAIL want=$want got=$got :: remote=$remote :: $args"; fail=1; }
  [ "$want" = 2 ] && blocks=$((blocks+1))
  case "$want|$remote|$args" in '0|true|'*/issues/0*.md*) starts=$((starts+1)) ;; esac
done <<'CASES'
0|true|.scratch/f/issues/01-cloud.md
0|true|.scratch/f/issues/02-cloud-reason.md
0|true|@.scratch/f/issues/01-cloud.md
0|true|.scratch/f/issues/06-words-in-text.md
0|true|.scratch/f/issues/01-cloud.md and then some words
0|true|.scratch/f/spec.md
0|true|.scratch/f/issues/99-missing.md
0|true|build the thing we discussed
0|true|
2|true|.scratch/f/issues/03-local.md
2|true|@.scratch/f/issues/03-local.md
2|true|.scratch/f/issues/04-no-line.md
2|true|.scratch/f/issues/05-unreadable.md
2|true|please build @.scratch/f/issues/03-local.md now
0|false|.scratch/f/issues/03-local.md
0||.scratch/f/issues/03-local.md
0||.scratch/f/issues/04-no-line.md
CASES
# the log: in a cloud session one row per refusal and one per ticket started; none for a spec, a missing file,
# plain words, or anything on the human's machine
rows=$(wc -l < "$logdir/$(basename "$d")/queue.jsonl" 2>/dev/null | tr -d ' '); [ -n "$rows" ] || rows=0
[ "$rows" = "$((blocks+starts))" ] || { echo "FAIL log has $rows rows, wanted $blocks refusals and $starts starts"; fail=1; }
got=$(jq -s '[.[]|select(.event=="ticket-start")]|length' "$logdir/$(basename "$d")/queue.jsonl" 2>/dev/null)
[ "$got" = "$starts" ] && [ "$starts" = 5 ] || { echo "FAIL log has $got start rows, wanted $starts, which should be 5"; fail=1; }
jq -es 'all(.[]; ((.event=="runs-refused" and .decision=="blocked") or (.event=="ticket-start" and .decision=="started" and (.reason|startswith("Runs: cloud")))) and .where=="cloud" and (.detail|test("issues/")))' "$logdir/$(basename "$d")/queue.jsonl" >/dev/null 2>&1 || { echo "FAIL a row is missing a field"; fail=1; }
# a missing or broken logger changes neither answer
t=$(mktemp -d); cp "$h" "$t/ticket-runs.sh"
for lib in missing broken; do
  [ "$lib" = broken ] && printf 'exit 0\nharness_log() { exit 1; }\n' > "$t/log-lib.sh"
  for c in '0 01-cloud' '2 03-local'; do
    got=0
    printf '{"command_args":".scratch/f/issues/%s.md"}' "${c#* }" | CLAUDE_CODE_REMOTE=true CLAUDE_PROJECT_DIR="$d" bash "$t/ticket-runs.sh" >/dev/null 2>&1 || got=$?
    [ "$got" = "${c%% *}" ] || { echo "FAIL with a $lib log-lib.sh, ${c#* } gave $got"; fail=1; }
  done
done
[ "$fail" = 0 ] && echo "ticket-runs: all $n cases pass, each refusal and each start is logged, and a broken logger changes nothing"
exit $fail
