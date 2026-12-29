#!/usr/bin/env bash
# PermissionRequest hook: answers and logs permission prompts (harness template DECISIONS.md D16, item 3).
#
# Every prompt gets one line in .scratch/ask-log/<branch>.csv, wherever it happens.
# On the human's machine that is all: the prompt still goes to the human.
# In a cloud session nobody is there to answer, so the hook answers:
#   - a short allow list (below) is approved;
#   - everything else is refused with a message, so the run carries on instead of waiting.
# Harness and check files are never approved here. An agent must not change a check to pass it.
#
# stdin: hook JSON {tool_name, tool_input, cwd, ...}
# stdout: nothing (leave the prompt alone) or a PermissionRequest decision. Exit codes are not decisions here.
set -u

input=$(cat)
remote=${CLAUDE_CODE_REMOTE:-}
have_jq=1; command -v jq >/dev/null 2>&1 || have_jq=0

# Without jq nothing can be read. Cloud: refuse, so the run doesn't wait. Local: let the human see the prompt.
if [ "$have_jq" = 0 ]; then
  [ "$remote" = "true" ] && printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"permission-request: jq is not installed, so this request could not be read. Refused."}}}'
  exit 0
fi

tool=$(printf '%s' "$input" | jq -r '.tool_name // empty')
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
file=$(printf '%s' "$input" | jq -r '.tool_input.file_path // .tool_input.notebook_path // empty')
root=${CLAUDE_PROJECT_DIR:-$(printf '%s' "$input" | jq -r '.cwd // empty')}
[ -n "$root" ] || root=$PWD
detail=${cmd:-$file}
[ -n "$detail" ] || detail=$(printf '%s' "$input" | jq -c '.tool_input // {}' | cut -c1-300)

decision=asked; reason='left for the human'

if [ "$remote" = "true" ]; then
  decision=deny
  reason='not on the cloud allow list, and nobody is here to answer'
  if [ "$tool" = "Bash" ] && [ -n "$cmd" ]; then
    # Only one plain command can be approved. Chains, pipes, substitutions and redirects are refused,
    # because an approved first word says nothing about the rest. Rephrasing costs one try.
    if printf '%s' "$cmd" | grep -Eq '[;&|`<>]|\$\(' || [ "$(printf '%s' "$cmd" | wc -l | tr -d ' ')" != "0" ]; then
      reason='a chained or piped command is never approved here; run it as one plain command'
    else
      case "$cmd" in
        'git push'|'git push '*)
          if printf '%s' " $cmd " | grep -Eq '[[:space:]](-f|--force[^[:space:]]*|--delete|-d|--mirror|--all|--tags|--no-verify)[[:space:]]'; then
            reason='this push uses a flag that is never approved here'
          elif printf '%s' " $cmd " | grep -Eq '[[:space:]:+](main|master)[[:space:]]|[[:space:]]:[^[:space:]]'; then
            reason='pushes to main, and branch deletions, are the human'"'"'s'
          else
            decision=allow; reason='push of a work branch'
          fi ;;
        'git checkout '*)
          decision=allow; reason='checkout in a disposable machine' ;;
        'pnpm exec vitest'|'pnpm exec vitest '*|'pnpm exec eslint'|'pnpm exec eslint '*|'pnpm exec tsc'|'pnpm exec tsc '*|'pnpm exec playwright'|'pnpm exec playwright '*)
          decision=allow; reason='a tool already in the lockfile' ;;
        'pnpm install --frozen-lockfile'|'pnpm i --frozen-lockfile'|'pnpm install --frozen-lockfile --prefer-offline')
          decision=allow; reason='installs only what the lockfile names' ;;
      esac
    fi
  elif [ -n "$file" ]; then
    reason='harness, check and package files are the human'"'"'s to change; describe the change you want in the ticket'"'"'s Notes'
  fi
fi

# --- log: one CSV line per prompt, in the repo, so it travels with the branch ---
branch=$(git -C "$root" symbolic-ref --short -q HEAD 2>/dev/null || git -C "$root" rev-parse --short HEAD 2>/dev/null || echo unknown)
repo=$(basename "$root")
where=local; [ "$remote" = "true" ] && where=cloud
now=$(date -u +%Y-%m-%dT%H:%M:%SZ)
csv() { printf '"%s"' "$(printf '%s' "$1" | tr '\n\r' '  ' | sed 's/"/""/g')"; }
dir="$root/.scratch/ask-log"
log="$dir/$(printf '%s' "$branch" | tr '/ ' '--').csv"
if mkdir -p "$dir" 2>/dev/null; then
  [ -f "$log" ] || printf 'time,repo,branch,where,tool,detail,decision,reason\n' > "$log"
  printf '%s,%s,%s,%s,%s,%s,%s,%s\n' "$now" "$(csv "$repo")" "$(csv "$branch")" "$where" "$(csv "$tool")" "$(csv "$detail")" "$decision" "$(csv "$reason")" >> "$log" 2>/dev/null
fi

# --- optional: the same row to one shared workbook, never waited for ---
if [ -n "${ASK_LOG_URL:-}" ] && command -v curl >/dev/null 2>&1; then
  jq -cn --arg time "$now" --arg repo "$repo" --arg branch "$branch" --arg where "$where" --arg tool "$tool" \
        --arg detail "$detail" --arg decision "$decision" --arg reason "$reason" \
        '{time:$time,repo:$repo,branch:$branch,where:$where,tool:$tool,detail:$detail,decision:$decision,reason:$reason}' \
    | curl -sS -L --max-time 5 -H 'Content-Type: application/json' --data-binary @- "$ASK_LOG_URL" >/dev/null 2>&1 &
fi

# --- answer ---
case "$decision" in
  allow) jq -cn '{hookSpecificOutput:{hookEventName:"PermissionRequest",decision:{behavior:"allow"}}}' ;;
  deny)  jq -cn --arg m "Refused, and logged for the human: $reason. Don't retry it and don't do the same thing another way. Carry on with work that doesn't need it, and say in your report what you could not do." \
           '{hookSpecificOutput:{hookEventName:"PermissionRequest",decision:{behavior:"deny",message:$m}}}' ;;
esac
exit 0
