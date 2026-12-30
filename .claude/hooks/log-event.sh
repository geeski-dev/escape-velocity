#!/usr/bin/env bash
# Logs the events that stop or slow a run and that no other hook sees (log-lib.sh has the where and how).
# It only watches: it prints nothing and always exits 0, so it can never block, answer or keep a turn going.
#
#   PermissionDenied   auto mode refused a tool call                      logged everywhere
#   StopFailure        a turn ended on an API error (rate limit, ...)     logged everywhere
#   Stop               Claude finished a turn and is waiting              cloud sessions only
#   Notification       a prompt or a session is waiting for the human     cloud sessions only
#
# On the human's machine a finished turn is just a reply they are reading, so Stop and Notification are noise there.
# Not seen by any hook: a call refused by a `deny` rule in settings.json.
# stdin: hook JSON. Runs with "async": true, so it posts before it returns (HARNESS_LOG_SYNC).
set -u
command -v jq >/dev/null 2>&1 || exit 0
lib="$(dirname "$0")/log-lib.sh"
[ -f "$lib" ] || exit 0
# shellcheck source=/dev/null
. "$lib" 2>/dev/null || exit 0

input=$(cat)
event=$(printf '%s' "$input" | jq -r '.hook_event_name // empty' 2>/dev/null)
cloud=0; [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && cloud=1
field() { printf '%s' "$input" | jq -r "$1 // empty" 2>/dev/null; }
# CLAUDE.md has the agent end a cloud turn with a "Needs you:" and a "Rules bent:" line. Each gets a column.
# Read from the whole message, because the row keeps only its first 600 characters. The last such line wins.
# A missing line is logged as "not stated", which is not the same as "none".
closing() {
  local value
  value=$(field .last_assistant_message | sed -nE "s/^[^[:alnum:]]*$1:[*_\`]*[[:space:]]*(.*)\$/\\1/p" | tail -n 1)
  printf '%s' "${value:-not stated}"
}
export HARNESS_LOG_SYNC=1

case "$event" in
  PermissionDenied)
    detail=$(field '.tool_input.command // .tool_input.file_path // .tool_input.notebook_path')
    [ -n "$detail" ] || detail=$(printf '%s' "$input" | jq -c '.tool_input // {}' 2>/dev/null)
    HARNESS_INPUT=$input harness_log auto-refused "$(field .tool_name)" "$detail" deny "$(field .reason)" ;;
  StopFailure)
    HARNESS_INPUT=$input harness_log turn-failed '' "$(field .error_details)" stopped "$(field .error)" ;;
  Stop)
    [ "$cloud" = 1 ] || exit 0
    HARNESS_INPUT=$input harness_log stop '' "$(field .last_assistant_message)" stopped 'turn ended; the session is waiting' \
      "$(closing 'Needs you')" "$(closing 'Rules bent')" ;;
  Notification)
    [ "$cloud" = 1 ] || exit 0
    HARNESS_INPUT=$input harness_log notice '' "$(field .message)" waiting "$(field .notification_type)" ;;
esac
exit 0
