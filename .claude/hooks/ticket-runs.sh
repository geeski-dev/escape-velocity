#!/usr/bin/env bash
# UserPromptExpansion hook for /implement (harness template DECISIONS.md D17, item 7).
# In a cloud session it refuses a ticket that can't be built there: one marked `Runs: local`,
# or one with no `Runs:` line. On the human's machine it does nothing, since every ticket can run there.
# stdin: hook JSON {command_name, command_args, cwd, ...}
# exit 0 = allow, exit 2 = block (stderr is shown to the user as the reason). Exit 1 is NOT a block.
set -u
[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0

# Fail closed: without jq the ticket can't be read, and letting every ticket through is the worse mistake.
command -v jq >/dev/null 2>&1 || { echo 'ticket-runs: jq is not installed; refusing /implement in a cloud session until it is' >&2; exit 2; }

input=$(cat)
args=$(printf '%s' "$input" | jq -r '.command_args // empty')
root=${CLAUDE_PROJECT_DIR:-$(printf '%s' "$input" | jq -r '.cwd // empty')}

# The ticket is the first word that names a file under an issues/ folder. A leading @ is a file mention.
set -f
ticket=''
for word in $args; do
  word=${word#@}
  case "$word" in */issues/*.md) ticket=$word; break ;; esac
done
set +f
[ -z "$ticket" ] && exit 0 # a spec or plain words, not a ticket: nothing to check

case "$ticket" in /*) path=$ticket ;; *) path=$root/$ticket ;; esac
[ -f "$path" ] || exit 0 # no such file; /implement says so itself

value=$(grep -m1 -E '^\*\*Runs:\*\*' "$path" | sed -E 's/^\*\*Runs:\*\*[[:space:]]*//')
case "$value" in
  cloud*) exit 0 ;;
  local*) echo "ticket-runs: this ticket can't be built in a cloud session. It says \"Runs: $value\". Build it in a local session." >&2 ;;
  '') echo "ticket-runs: this ticket has no **Runs:** line, so it counts as local and can't be built in a cloud session. Add \"**Runs:** cloud\" or \"**Runs:** local (reason)\" under its Status line first." >&2 ;;
  *) echo "ticket-runs: can't read this ticket's Runs line (\"$value\"). It must start with cloud or local." >&2 ;;
esac
# A refusal is logged for the human (log-lib.sh). The logger can't change it: the hook still exits 2.
( lib="$(dirname "$0")/log-lib.sh"; [ -f "$lib" ] && . "$lib" && HARNESS_INPUT=$input harness_log runs-refused implement "$ticket" blocked "Runs: ${value:-no line}" ) >/dev/null 2>&1
exit 2
