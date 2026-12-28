#!/usr/bin/env bash
# Runs at the start of every Claude Code session (SessionStart hook in .claude/settings.json).
# Does nothing on your own machine. In a cloud session, where every session is a fresh clone, it:
#   1. installs dependencies from the lockfile, unless they are already installed for this lockfile
#   2. installs the git pre-commit hook, which lives inside the clone and so is missing each time
# gitleaks and Chromium are not installed here. They belong to the cloud environment's setup script
# (scripts/cloud-setup.sh), which runs once and is cached.
# What it prints goes to the agent, so it stays short. It never fails the session: a missing piece
# is reported, and the pre-commit hook still refuses any commit it can't check.
set -u

[ "${CLAUDE_CODE_REMOTE:-}" = "true" ] || exit 0
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" || exit 0

note() { echo "cloud-session-start: $*"; }

# pnpm comes from Corepack, at the version package.json pins.
command -v corepack >/dev/null 2>&1 && corepack enable >/dev/null 2>&1
if ! command -v pnpm >/dev/null 2>&1; then
  note 'pnpm not found; dependencies NOT installed. Tell the human.'
else
  stamp=node_modules/.cloud-session-start.sha256
  if sha256sum --check --status "$stamp" 2>/dev/null; then
    note 'dependencies already installed for this lockfile'
  else
    rm -f "$stamp"
    if pnpm install --frozen-lockfile >/tmp/cloud-session-start.install.log 2>&1; then
      sha256sum package.json pnpm-lock.yaml scripts/cloud-session-start.sh > "$stamp" || rm -f "$stamp"
      note 'dependencies installed from the lockfile'
    else
      note 'pnpm install FAILED; see /tmp/cloud-session-start.install.log. Tell the human.'
    fi
  fi
fi

if sh scripts/install-hooks.sh >/tmp/cloud-session-start.hooks.log 2>&1; then
  note 'pre-commit hook installed'
else
  note 'pre-commit hook NOT installed; see /tmp/cloud-session-start.hooks.log. Tell the human.'
fi

command -v gitleaks >/dev/null 2>&1 || note 'gitleaks is missing, so every commit will be refused. The environment setup script did not run or failed. Tell the human.'
exit 0
