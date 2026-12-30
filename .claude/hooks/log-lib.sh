#!/usr/bin/env bash
# Shared logger for the hooks. Sourced, never run. One row per event, to one place for every repo.
#
# Each row is appended to a queue file outside the repo, then the queue is posted to the shared workbook
# (HARNESS_LOG_URL, an Apps Script address). Rows that could not be sent stay queued and go out with the next
# post. Nothing is written inside the repo, so there is no log file to commit.
#
# A logger must never change what a hook decides: every function here returns 0 and prints nothing.
#
#   harness_log <event> <tool> <detail> <decision> <reason> [needs_you] [rules_bent]
#   reads, if set: HARNESS_INPUT (the hook's JSON, for mode and session), CLAUDE_PROJECT_DIR, CLAUDE_CODE_REMOTE
#   HARNESS_LOG_DIR   where the queue lives (default ~/.harness-log)
#   HARNESS_LOG_URL   the workbook's address; unset means rows wait in the queue
#   HARNESS_LOG_SYNC  1 = post before returning (for hooks that run in the background, and for tests)

harness_log() {
  command -v jq >/dev/null 2>&1 || return 0
  local root repo branch where mode session now dir queue
  root=${CLAUDE_PROJECT_DIR:-$PWD}
  repo=$(printf '%s' "$(basename "$root")" | tr -c 'A-Za-z0-9._-' '-' | cut -c1-60)
  branch=$(git -C "$root" symbolic-ref --short -q HEAD 2>/dev/null || git -C "$root" rev-parse --short HEAD 2>/dev/null || echo unknown)
  where=local; [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && where=cloud
  mode=$(printf '%s' "${HARNESS_INPUT:-}" | jq -r '.permission_mode // empty' 2>/dev/null)
  session=$(printf '%s' "${HARNESS_INPUT:-}" | jq -r '.session_id // empty' 2>/dev/null)
  now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
  dir=${HARNESS_LOG_DIR:-$HOME/.harness-log}/$repo
  queue=$dir/queue.jsonl
  mkdir -p "$dir" 2>/dev/null || return 0
  jq -cn --arg time "$now" --arg repo "$repo" --arg branch "$branch" --arg where "$where" --arg mode "$mode" \
        --arg event "${1:-}" --arg tool "${2:-}" --arg detail "${3:-}" --arg decision "${4:-}" --arg reason "${5:-}" \
        --arg session "$session" --arg needs "${6:-}" --arg bent "${7:-}" \
        '{time:$time,repo:$repo,branch:$branch,where:$where,mode:$mode,event:$event,tool:$tool,
          detail:($detail|gsub("[\\n\\r\\t]+";" ")|.[0:600]),decision:$decision,
          reason:($reason|gsub("[\\n\\r\\t]+";" ")|.[0:300]),session:$session,
          needs_you:($needs|gsub("[\\n\\r\\t]+";" ")|.[0:300]),rules_bent:($bent|gsub("[\\n\\r\\t]+";" ")|.[0:300])}' >> "$queue" 2>/dev/null || return 0
  # With no workbook to send to, the queue would grow for ever. Keep the newest 5000 rows.
  if [ "$(wc -l < "$queue" 2>/dev/null | tr -d ' ')" -gt 6000 ] 2>/dev/null; then
    tail -n 5000 "$queue" > "$queue.trim" 2>/dev/null && mv "$queue.trim" "$queue" 2>/dev/null
  fi
  [ -n "${HARNESS_LOG_URL:-}" ] || return 0
  command -v curl >/dev/null 2>&1 || return 0
  if [ "${HARNESS_LOG_SYNC:-}" = "1" ]; then
    harness_log_flush "$dir" >/dev/null 2>&1
  else
    # Never waited for. Its output goes nowhere, so the hook's own output closes on time.
    ( harness_log_flush "$dir" ) </dev/null >/dev/null 2>&1 &
  fi
  return 0
}

# Posts everything queued. One sender at a time; a batch that fails goes back on the queue.
harness_log_flush() {
  local dir=$1 queue=$1/queue.jsonl lock=$1/.sending batch=$1/batch.$$ f
  # A sender that was killed leaves its lock behind. After a minute it is stale.
  [ -d "$lock" ] && [ -n "$(find "$lock" -maxdepth 0 -mmin +1 2>/dev/null)" ] && rmdir "$lock" 2>/dev/null
  mkdir "$lock" 2>/dev/null || return 0
  # Holding the lock, any batch file left over belongs to a sender that died: put its rows back.
  for f in "$dir"/batch.*; do [ -f "$f" ] && cat "$f" >> "$queue" && rm -f "$f"; done
  if [ -s "$queue" ] && mv "$queue" "$batch" 2>/dev/null; then
    if jq -cs '{rows: .}' "$batch" 2>/dev/null \
        | curl -sS -L --max-time 8 -H 'Content-Type: application/json' --data-binary @- "$HARNESS_LOG_URL" 2>/dev/null \
        | grep -q '^ok'; then
      rm -f "$batch"
    else
      cat "$batch" >> "$queue" && rm -f "$batch"
    fi
  fi
  rmdir "$lock" 2>/dev/null
  return 0
}
