#!/usr/bin/env bash
# PreToolUse guard for Claude Code's Bash tool.
# stdin: hook JSON {tool_name, tool_input:{command}, cwd, agent_type?, ...}
# exit 0 = allow, exit 2 = block (stderr is shown to Claude as the reason). Exit 1 is NOT a block.
set -u

# Fail closed: without jq we can't read the command, and silently allowing everything is the worst outcome.
command -v jq >/dev/null 2>&1 || { echo 'guard-bash: jq is not installed; blocking all Bash until it is (brew install jq)' >&2; exit 2; }

input=$(cat)
cmd=$(printf '%s' "$input" | jq -r '.tool_input.command // empty')
[ -z "$cmd" ] && exit 0

# A block is logged for the human (log-lib.sh). The logger can't change the block: it runs first, in a
# subshell, and whatever it does the guard still exits 2.
deny() {
  ( lib="$(dirname "$0")/log-lib.sh"; [ -f "$lib" ] && . "$lib" && HARNESS_INPUT=$input harness_log guard-block Bash "$cmd" blocked "$1" ) >/dev/null 2>&1
  printf 'guard-bash: blocked: %s\n  command: %s\n' "$1" "$cmd" >&2; exit 2
}

# Regexes avoid \b (not portable to macOS grep) and never cross a pipe/semicolon/& ([^|;&]*).
# Deliberately over-broad: a false block costs one rephrased command; a false allow costs a bad commit.

# 1. Skipping git hooks or signing.
if printf '%s' "$cmd" | grep -Eq 'git[^|;&]*[[:space:]](commit|push|merge|rebase)[^|;&]*(--no-verify|--no-gpg-sign|[[:space:]]-n([[:space:]]|$))'; then
  deny 'git --no-verify / --no-gpg-sign / -n is not allowed; fix the code so the hook passes'
fi
# 2. Editing or re-pointing git hooks. Reading them is fine, so a command that mentions one is let through when
#    every part of it is a plain read: split at ; & | and newlines, each part must start with a command on a
#    short list that can't write. Matched without case: git's config keys and a Mac's file names ignore it.
#    The text may hold only the characters listed. bash and zsh both have many ways to run a command from inside
#    an argument, such as $(..), =(..) and *(e:..:), and all of them need a character that isn't on the list.
#    Left out because they can write, or change what the next call does: cd, file, find, less, sort, sed (except
#    `sed -n 1,20p`), and git's --output and --ext-diff.
reads_only() {
  local rest
  rest=$(printf '%s\n' "$cmd" | sed -E 's#(^|[[:space:]])[012&]?>[[:space:]]*/dev/null([[:space:];&|]|$)#\1\2#g; s#(^|[[:space:]])2>&1([[:space:];&|]|$)#\1\2#g')
  printf '%s\n' "$rest" | LC_ALL=C grep -q "[^[:alnum:] ._/:,@~^+;&|'\"-]" && return 1
  printf '%s\n' "$rest" | tr -d "'\"" | grep -Eq -- '--(ou|ext)' && return 1 # quotes can split a flag
  printf '%s\n' "$rest" | tr ';&|' '\n\n\n' | grep -Ev '^ *$' \
    | grep -Evq "^ *((cat|head|tail|wc|ls|grep|diff|cmp|shasum|sha256sum|echo) |git (diff|show|log|blame|ls-files|status)( |\$)|sed -n ['\"]?[0-9]+(,[0-9]+)?p['\"]? [[:alnum:]./_][^ ]* *\$)" && return 1
  return 0
}
if printf '%s' "$cmd" | grep -Eiq 'core\.hooksPath|\.git/+hooks|hooks/+pre-commit|husky'; then
  reads_only || deny 'editing, running or re-pointing git hooks is not allowed. Reading one is: use the Read tool, or one plain cat, head, grep or git diff, with no wildcards, variables or brackets'
fi
# 3. Bypassing pnpm's one-day minimum release age (template DECISIONS.md D4).
if printf '%s' "$cmd" | grep -Eq -- '--ignore-min-release-age'; then
  deny "bypassing pnpm's minimum release age is not allowed; ask the human"
fi
# 4. rm -rf aimed outside the working tree.
if printf '%s' "$cmd" | grep -Eq '(^|[[:space:];&|])rm[[:space:]]+(-[a-zA-Z]*[rRf][a-zA-Z]*[[:space:]]+)+(/|~|\.\.|\$HOME|\*)'; then
  deny 'rm -rf outside the working tree'
fi
# 5. Destructive git.
if printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+(push[[:space:]][^|;&]*(--force|-f([[:space:]]|$))|reset[[:space:]]+--hard|clean[[:space:]]+-[a-zA-Z]*f)'; then
  deny 'destructive git command; ask the human to run it'
fi

# 6. Starting a dev or preview server. The human runs `pnpm dev`; the agent verifies with tests.
#    Blocks package-manager scripts named dev, preview, start or serve (and dev:*, dev-*), and bare `vite`
#    (but not `vite build` or `vitest`). Only when the package manager starts a command, so a commit message
#    or grep that mentions "pnpm dev" is allowed.
if printf '%s' "$cmd" | grep -Eq '(^|[;&|(][[:space:]]*)(pnpm|npm|yarn|bun|turbo)[^|;&]*[[:space:]](dev|preview|start|serve)([:-][^[:space:]|;&]*)?([[:space:]]|$|[;&|])' \
  || printf '%s' "$cmd" | grep -Eq '(^|[;&|(][[:space:]]*)(((pnpm|npm|yarn|bun)([[:space:]]+(exec|dlx|run))?|npx)[[:space:]]+)?vite([[:space:]]+(dev|serve|preview)([[:space:]]|$)|[[:space:]]*($|[;&|])|[[:space:]]+-)'; then
  deny 'starting a dev server is not allowed; the human runs `pnpm dev`. Verify with tests, or give the human the exact command to run'
fi

# 7. Merging a pull request any way but the queue, which reads the ticket's Merge line, the checks and the order.
#    Only when `gh` starts a command, so a commit message or a grep that mentions one is allowed. It still starts one
#    after `NAME=value`, a path, or a command that runs another, such as `timeout 60`. A line ending in \ is joined
#    to the next first. It matches text, so it stops the easy ways, not a determined one.
joined=$(printf '%s\n' "$cmd" | awk '{ if (sub(/\\$/, "")) printf "%s ", $0; else print }')
runs_another='(env|command|exec|time|nohup|xargs|nice|g?timeout)([[:space:]]+(-[^[:space:]]*|[0-9][0-9.]*[smhd]?))*[[:space:]]+'
gh_start="(^|[;&|({][[:space:]]*)[[:space:]]*([A-Za-z_][A-Za-z0-9_]*=[^[:space:]]*[[:space:]]+|${runs_another})*([^[:space:]]*/)?gh"
gh_flags='([[:space:]]+-[^[:space:]]+([[:space:]]+[^-[:space:]][^[:space:]]*)?)*'
if printf '%s\n' "$joined" | grep -Eiq "${gh_start}[[:space:]][^|;&]*(pulls/[^/[:space:]]+/merge([^[:alnum:]_-]|\$)|/merges([^[:alnum:]_-]|\$)|/auto[_-]merge([^[:alnum:]_-]|\$)|mergePullRequest|enablePullRequestAutoMerge)" \
  || printf '%s\n' "$joined" | grep -Eiq "${gh_start}${gh_flags}[[:space:]]+pr${gh_flags}[[:space:]]+merge([[:space:]]|\$)"; then
  deny 'merge a pull request only with `node scripts/orchestrator/merge-queue.mjs merge <number>`'
fi

exit 0
