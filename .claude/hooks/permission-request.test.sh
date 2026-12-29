#!/usr/bin/env bash
# Tests permission-request.sh. Each case: expected|remote|tool|command or file path
#   expected is allow, deny, or none (no answer: the prompt goes to the human). '|' is the delimiter.
# Run: bash .claude/hooks/permission-request.test.sh   (exit 0 = all pass)
set -u
h="$(cd "$(dirname "$0")" && pwd)/permission-request.sh"; fail=0; n=0
d=$(mktemp -d); git -C "$d" init -q -b 12-some-ticket 2>/dev/null
logdir=$(mktemp -d)
while IFS='|' read -r want remote tool arg; do
  [ -z "$want" ] && continue
  n=$((n+1))
  if [ "$tool" = "Bash" ]; then ti=$(jq -cn --arg c "$arg" '{command:$c}'); else ti=$(jq -cn --arg f "$arg" '{file_path:$f}'); fi
  out=$(jq -cn --arg t "$tool" --argjson i "$ti" --arg d "$d" '{hook_event_name:"PermissionRequest",permission_mode:"auto",session_id:"s1",tool_name:$t,tool_input:$i,cwd:$d}' \
    | CLAUDE_CODE_REMOTE="$remote" CLAUDE_PROJECT_DIR="$d" HARNESS_LOG_DIR="$logdir" HARNESS_LOG_URL= bash "$h" 2>/dev/null)
  got=$(printf '%s' "$out" | jq -r '.hookSpecificOutput.decision.behavior // "none"' 2>/dev/null); [ -n "$got" ] || got=none
  [ "$got" = "$want" ] || { echo "FAIL want=$want got=$got :: remote=$remote :: $tool :: $arg"; fail=1; }
done <<'CASES'
allow|true|Bash|git push -u origin 12-some-ticket
allow|true|Bash|git push
allow|true|Bash|git push origin HEAD
allow|true|Bash|git checkout main
allow|true|Bash|git checkout -b 12-some-ticket origin/main
allow|true|Bash|pnpm exec vitest run --project chromium --maxWorkers=1 --sequence.seed=11
allow|true|Bash|pnpm exec eslint src
allow|true|Bash|pnpm exec tsc -b
allow|true|Bash|pnpm exec playwright install chromium
allow|true|Bash|pnpm install --frozen-lockfile
deny|true|Bash|git push origin main
deny|true|Bash|git push origin HEAD:main
deny|true|Bash|git push --force origin 12-some-ticket
deny|true|Bash|git push -f
deny|true|Bash|git push --force-with-lease origin 12-some-ticket
deny|true|Bash|git push origin --delete 12-some-ticket
deny|true|Bash|git push origin :12-some-ticket
deny|true|Bash|git push origin 12-some-ticket && pnpm add left-pad
deny|true|Bash|git checkout main; npx cowsay hi
deny|true|Bash|pnpm exec vitest run $(cat /etc/passwd)
deny|true|Bash|pnpm exec cowsay hi
deny|true|Bash|pnpm exec
deny|true|Bash|npx vitest run
deny|true|Bash|pnpm dlx cowsay
deny|true|Bash|pnpm add left-pad
deny|true|Bash|pnpm install
deny|true|Bash|pnpm update
deny|true|Bash|npm install left-pad
deny|true|Bash|git reset --soft HEAD~1
deny|true|Bash|git rebase main
deny|true|Bash|git clean -n
deny|true|Bash|some-command-nobody-listed
deny|true|Edit|vitest.config.ts
deny|true|Edit|CLAUDE.md
deny|true|Edit|.claude/settings.json
deny|true|Write|.github/workflows/ci.yml
deny|true|Edit|package.json
none|false|Bash|git push -u origin 12-some-ticket
none||Bash|pnpm add left-pad
none||Edit|CLAUDE.md
none|false|Edit|vitest.config.ts
CASES
# the log: one row per case in the shared queue, and nothing written inside the repo
log="$logdir/$(basename "$d")/queue.jsonl"
lines=$(wc -l < "$log" 2>/dev/null | tr -d ' '); [ -n "$lines" ] || lines=0
[ "$lines" = "$n" ] || { echo "FAIL log has $lines rows, wanted $n"; fail=1; }
jq -es 'all(.[]; .event=="prompt" and .branch=="12-some-ticket" and .mode=="auto" and .session=="s1" and (.time|length)==20)' "$log" >/dev/null 2>&1 || { echo "FAIL a row is missing a field"; fail=1; }
[ "$(jq -s '[.[]|select(.decision=="deny" and .where=="cloud")]|length' "$log" 2>/dev/null)" = "27" ] || { echo "FAIL wanted 27 cloud deny rows"; fail=1; }
[ "$(jq -s '[.[]|select(.decision=="asked" and .where=="local")]|length' "$log" 2>/dev/null)" = "4" ] || { echo "FAIL wanted 4 local asked rows"; fail=1; }
[ -e "$d/.scratch" ] && { echo "FAIL the hook wrote inside the repo"; fail=1; }
[ "$fail" = 0 ] && echo "permission-request: all $n cases pass, and the log has a line for each"
exit $fail
