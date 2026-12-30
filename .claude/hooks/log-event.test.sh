#!/usr/bin/env bash
# Tests log-lib.sh and log-event.sh: what gets a row, what the row holds, and that sending never loses rows.
# No network: `curl` is a stand-in on PATH that records what it was sent and answers as told.
# Run: bash .claude/hooks/log-event.test.sh   (exit 0 = all pass)
set -u
here="$(cd "$(dirname "$0")" && pwd)"; h="$here/log-event.sh"; fail=0; n=0
ok() { n=$((n+1)); [ "$1" = "$2" ] || { echo "FAIL $3: wanted '$2', got '$1'"; fail=1; }; }
proj=$(mktemp -d)/some-repo; mkdir -p "$proj"; git -C "$proj" init -q -b 12-some-ticket 2>/dev/null
logdir=$(mktemp -d); q="$logdir/some-repo/queue.jsonl"
bin=$(mktemp -d); sent="$bin/sent"
cat > "$bin/curl" <<'CURL'
#!/usr/bin/env bash
# stand-in: saves the body, then answers "ok", an error page, or nothing with a failure
cat >> "$FAKE_SENT"; echo >> "$FAKE_SENT"
[ -n "${FAKE_SLOW:-}" ] && sleep "$FAKE_SLOW"
case "${FAKE_CURL:-ok}" in ok) echo ok ;; page) echo '<html>Sign in</html>' ;; *) exit 7 ;; esac
CURL
chmod +x "$bin/curl"
export CLAUDE_PROJECT_DIR="$proj" HARNESS_LOG_DIR="$logdir" FAKE_SENT="$sent"
rows() { if [ -f "$q" ]; then wc -l < "$q" | tr -d ' '; else echo 0; fi; }
run() { # run <remote> <json>   (no workbook address: rows stay queued so they can be read)
  printf '%s' "$2" | CLAUDE_CODE_REMOTE="$1" HARNESS_LOG_URL= bash "$h"; echo $?; }

# --- what gets a row ---
ok "$(run true  '{"hook_event_name":"PermissionDenied","permission_mode":"auto","session_id":"s9","tool_name":"Bash","tool_input":{"command":"rm -rf /tmp/build"},"reason":"[Irreversible Local Destruction]"}')" 0 'PermissionDenied exit'
ok "$(rows)" 1 'auto-mode refusal is logged in the cloud'
ok "$(jq -r '[.event,.tool,.detail,.decision,.reason,.mode,.session,.where,.branch,.repo]|join("~")' "$q")" 'auto-refused~Bash~rm -rf /tmp/build~deny~[Irreversible Local Destruction]~auto~s9~cloud~12-some-ticket~some-repo' 'the row holds every field'
ok "$(run false '{"hook_event_name":"PermissionDenied","tool_name":"Edit","tool_input":{"file_path":"a.ts"},"reason":"r"}')" 0 'PermissionDenied local exit'
ok "$(rows)" 2 'auto-mode refusal is logged on the Mac too'
ok "$(run true  '{"hook_event_name":"Stop","last_assistant_message":"Two decisions for you:\n1. keep\n2. drop","stop_hook_active":false}')" 0 'Stop exit'
ok "$(rows)" 3 'a cloud stop is logged'
ok "$(tail -1 "$q" | jq -r '.event+"~"+.detail')" 'stop~Two decisions for you: 1. keep 2. drop' 'the stop row holds the last message on one line'
ok "$(run false '{"hook_event_name":"Stop","last_assistant_message":"done"}')" 0 'Stop local exit'
ok "$(rows)" 3 'a stop on the Mac is not logged'
ok "$(run true  '{"hook_event_name":"Notification","notification_type":"agent_needs_input","message":"Claude needs your input"}')" 0 'Notification exit'
ok "$(tail -1 "$q" | jq -r '.event+"~"+.decision+"~"+.reason')" 'notice~waiting~agent_needs_input' 'a cloud notice is logged with its type'
ok "$(run ''    '{"hook_event_name":"Notification","notification_type":"idle_prompt","message":"x"}')" 0 'Notification local exit'
ok "$(rows)" 4 'a notice on the Mac is not logged'
ok "$(run ''    '{"hook_event_name":"StopFailure","error":"rate_limit","error_details":"429 Too Many Requests"}')" 0 'StopFailure exit'
ok "$(tail -1 "$q" | jq -r '.event+"~"+.reason+"~"+.detail')" 'turn-failed~rate_limit~429 Too Many Requests' 'a failed turn is logged everywhere'
ok "$(run true  '{"hook_event_name":"PostToolUse","tool_name":"Bash"}')" 0 'other event exit'
ok "$(run true  'not json')" 0 'bad input exit'
ok "$(rows)" 5 'an event it does not know, and bad input, add no row'
long=$(head -c 5000 /dev/zero | tr '\0' 'x')
run true "{\"hook_event_name\":\"Stop\",\"last_assistant_message\":\"$long\"}" >/dev/null
ok "$(tail -1 "$q" | jq -r '.detail|length')" 600 'a long message is cut to 600 characters'
ok "$(printf '%s' '{"hook_event_name":"Stop","last_assistant_message":"x"}' | CLAUDE_CODE_REMOTE=true HARNESS_LOG_URL= bash "$h" 2>&1 | wc -c | tr -d ' ')" 0 'it prints nothing'

# --- the two closing lines get their own columns (rows go to a queue of their own) ---
close() { # close <message> -> "needs_you~rules_bent"
  local dir; dir=$(mktemp -d)
  jq -cn --arg m "$1" '{hook_event_name:"Stop",last_assistant_message:$m}' | CLAUDE_CODE_REMOTE=true HARNESS_LOG_URL= HARNESS_LOG_DIR="$dir" bash "$h"
  jq -r '.needs_you+"~"+.rules_bent' "$dir/some-repo/queue.jsonl"; }
ok "$(close $'Done.\n\nNeeds you: pick A or B\nRules bent: none')" 'pick A or B~none' 'both lines are read'
ok "$(close $'Done.\n\n**Needs you:** none\n- **Rules bent:** content in the same PR')" 'none~content in the same PR' 'bold and bullets are read through'
ok "$(close $'Done.\n\n`Needs you:` none\n`Rules bent:` none')" 'none~none' 'and so are backticks'
ok "$(close 'Should I open a pull request?')" 'not stated~not stated' 'missing lines say so'
ok "$(close "$long"$'\nNeeds you: a yes\nRules bent: none')" 'a yes~none' 'they are read past the 600 characters the row keeps'
ok "$(close $'Needs you: old\nmore\nNeeds you: new\nRules bent: none')" 'new~none' 'the last one wins'
ok "$(close $'It says Needs you: in the text\nRules bent: none')" 'not stated~none' 'the words inside a sentence are not the line'

# --- sending ---
send() { printf '%s' '{"hook_event_name":"StopFailure","error":"server_error"}' | PATH="$bin:$PATH" FAKE_CURL="$1" HARNESS_LOG_URL=https://example.invalid/hook bash "$h"; }
before=$(rows)                                   # 7 rows waiting
send fail; ok "$(rows)" "$((before+1))" 'a failed send keeps every row'
send page; ok "$(rows)" "$((before+2))" 'an answer that is not "ok" keeps every row'
send ok;   ok "$(rows)" 0 'a good send empties the queue'
ok "$(tail -2 "$sent" | head -1 | jq -r '.rows|length')" "$((before+3))" 'the good send carried every waiting row in one post'
ok "$(tail -2 "$sent" | head -1 | jq -r '.rows[0].event')" 'auto-refused' 'oldest row first'
ok "$(ls "$logdir/some-repo" | grep -c -E 'batch|\.sending' )" 0 'no batch file or lock is left behind'
mkdir "$logdir/some-repo/.sending"; send ok; ok "$(rows)" 1 'while another sender holds the lock, the row waits'
touch -t 202001010000 "$logdir/some-repo/.sending"; send ok; ok "$(rows)" 0 'a stale lock is cleared and the rows go out'
printf '%s\n' '{"time":"t","event":"orphan"}' > "$logdir/some-repo/batch.999"; send ok
ok "$(grep -c orphan "$sent")" 1 'rows left by a sender that died are sent'
ok "$(rows)" 0 'and the queue is empty again'

# --- the other hooks send in the background: the hook returns at once and the rows still go out ---
start=$(date +%s)
out=$( . "$here/log-lib.sh"; PATH="$bin:$PATH" FAKE_SLOW=2 HARNESS_LOG_URL=https://example.invalid/hook harness_log prompt Bash 'git push' allow 'push of a work branch' )
took=$(( $(date +%s) - start ))
[ "$took" -le 1 ] && fast=yes || fast="no, ${took}s"
ok "$fast" yes 'a background send does not hold the hook up'
ok "$out" '' 'and prints nothing'
i=0; while [ "$(rows)" != 0 ] && [ $i -lt 40 ]; do sleep 0.25; i=$((i+1)); done
ok "$(rows)" 0 'the background send empties the queue'

# --- with no workbook address the queue is capped ---
: > "$q"; i=0; while [ $i -lt 6001 ]; do echo '{"n":1}'; i=$((i+1)); done > "$q"
run '' '{"hook_event_name":"StopFailure","error":"unknown"}' >/dev/null
ok "$(rows)" 5000 'the waiting queue is cut back to its newest 5000 rows'
ok "$(tail -1 "$q" | jq -r .event)" 'turn-failed' 'and the newest row is kept'

[ "$fail" = 0 ] && echo "log-event: all $n checks pass"
exit $fail
