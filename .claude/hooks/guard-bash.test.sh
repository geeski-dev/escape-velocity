#!/usr/bin/env bash
# Tests guard-bash.sh both ways. Each case: expected_exit|command  ('|' delimiter; no command may contain '|').
# Run: bash .claude/hooks/guard-bash.test.sh   (exit 0 = all pass)
set -u
h="$(cd "$(dirname "$0")" && pwd)/guard-bash.sh"; fail=0; n=0; blocks=0
logdir=$(mktemp -d); proj=$(mktemp -d)/some-repo; mkdir -p "$proj"
export HARNESS_LOG_DIR="$logdir" HARNESS_LOG_URL= CLAUDE_PROJECT_DIR="$proj"
while IFS='|' read -r want cmd; do
  [ -z "$want" ] && continue
  n=$((n+1)); got=0
  printf '{"tool_name":"Bash","tool_input":{"command":%s}}' "$(printf '%s' "$cmd" | jq -Rs .)" | bash "$h" 2>/dev/null || got=$?
  [ "$got" = "$want" ] || { echo "FAIL want=$want got=$got :: $cmd"; fail=1; }
  [ "$want" = 2 ] && blocks=$((blocks+1))
done <<'CASES'
2|git commit -m x --no-verify
2|git commit --no-verify -m x
2|git -c user.name=x commit -n -m x
2|git push --no-verify
2|git commit --no-gpg-sign -m x
2|git config core.hooksPath /dev/null
2|chmod -x .git/hooks/pre-commit
2|pnpm add left-pad --ignore-min-release-age
2|rm -rf /
2|rm -rf ~/
2|rm -fr ../other-project
2|git push -f origin main
2|git push --force origin main
2|git reset --hard HEAD~1
2|git clean -fd
2|pnpm dev
2|pnpm run dev
2|pnpm --filter web dev
2|npm run dev
2|pnpm dev --port 5199
2|cd apps/web && pnpm dev
2|pnpm dev:api
2|npm run dev-server
2|pnpm preview
2|pnpm start
2|turbo run dev
2|npx vite
2|pnpm exec vite --port 3000
2|vite
0|git commit -m "feat(x): y"
0|git log --oneline -n 5
0|git push origin main
0|grep -n foo src/a.ts
0|pnpm test
0|pnpm test src/a.test.ts
0|rm -rf node_modules/.cache
0|rm -rf dist
0|pnpm build
0|vite build
0|pnpm exec vite build
0|pnpm vitest run
0|pnpm add -D @types/node
0|git commit -m "docs: explain pnpm dev"
0|grep -rn "pnpm dev" docs
0|pnpm test src/dev/a.test.ts
0|cat vite.config.ts
0|pnpm why vite
0|pnpm add -D vite
0|gh api repos/o/r/pulls/12
0|gh api repos/o/r/pulls/12/merge-notes
0|git commit -m "docs: say why gh pr merge is blocked"
0|node scripts/orchestrator/merge-queue.mjs merge 12
0|gh pr create --title "feat: merge the panels" --body-file /tmp/b.md
0|gh pr list --search merge
0|gh pr view 12
2|gh pr merge 12 --squash
2|gh pr -R o/r merge 12
2|gh pr --repo=o/r merge 12
2|GH_PAGER=cat gh api -X PUT repos/o/r/pulls/12/merge
2|env GH_PAGER=cat gh pr merge 12
2|/usr/bin/gh pr merge 12
2|gh api -X PUT repos/o/r/pulls/12/ccr/auto_merge
2|gh api repos/o/r/merges -f base=main -f head=x
2|gh -R o/r pr merge 12
2|gh api repos/o/r/pulls/12/merge -X PUT
2|gh api -X PUT /repos/o/r/pulls/12/merge -f merge_method=squash
2|git status; gh pr merge 12 --auto
2|timeout 60 gh api -X PUT repos/o/r/pulls/12/merge
2|timeout -k 5 1m gh pr merge 12
2|nohup gh pr merge 12
2|env -i PATH=/usr/bin gh pr merge 12
0|gh api repos/o/r --jq .allow_auto_merge
0|timeout 60 gh pr view 12
0|time pnpm test
2|gh api graphql -f query='mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }'
CASES
# Commands that hold a '|' or a line break, so this list is delimited by '^'. Most are about git hook files:
# reading is allowed, anything that could change, run or re-point one is not.
while IFS='^' read -r want cmd; do
  [ -z "$want" ] && continue
  n=$((n+1)); got=0
  cmd=$(printf '%b' "$cmd")
  printf '{"tool_name":"Bash","tool_input":{"command":%s}}' "$(printf '%s' "$cmd" | jq -Rs .)" | bash "$h" 2>/dev/null || got=$?
  [ "$got" = "$want" ] || { echo "FAIL want=$want got=$got :: $cmd"; fail=1; }
  [ "$want" = 2 ] && blocks=$((blocks+1))
done <<'HOOKS'
2^gh api -X PUT \\\n  repos/o/r/pulls/12/merge
2^gh pr \\\n merge 12
2^echo 12 | xargs gh pr merge
0^gh pr view 12 \\\n  --json title
0^cat scripts/hooks/pre-commit
0^cat .git/hooks/pre-commit
0^head -20 scripts/hooks/pre-commit
0^sed -n '1,20p' scripts/hooks/pre-commit
0^ls -l .git/hooks
0^ls -l .git/hooks/pre-commit 2>/dev/null
0^cat .git/hooks/pre-commit 2>&1 | head -5
0^grep -n gitleaks scripts/hooks/pre-commit
0^git diff main -- scripts/hooks/pre-commit
0^git show HEAD:scripts/hooks/pre-commit
0^git log --oneline -- scripts/hooks/pre-commit
0^grep -rn core.hooksPath scripts
0^cat .git/hooks/pre-commit | grep -c "run lint"
0^git log -3 HEAD~3 -- scripts/hooks/pre-commit
0^diff scripts/hooks/pre-commit .git/hooks/pre-commit && echo same
0^git status; cat scripts/hooks/pre-commit
2^echo x > .git/hooks/pre-commit
2^echo x >> scripts/hooks/pre-commit
2^cat /dev/null >.git/hooks/pre-commit
2^cat a 2> .git/hooks/pre-commit
2^cat a >| .git/hooks/pre-commit
2^cat a > /dev/null/../../.git/hooks/pre-commit
2^echo x | tee .git/hooks/pre-commit
2^ls .git/hooks/pre-commit | xargs rm
2^cat .git/hooks/pre-commit; rm .git/hooks/pre-commit
2^cat .git/hooks/pre-commit\nrm .git/hooks/pre-commit
2^cat .git/hooks/pre-commit & rm .git/hooks/pre-commit
2^cat $(rm .git/hooks/pre-commit)
2^cat `rm .git/hooks/pre-commit`
2^cat <(rm .git/hooks/pre-commit)
2^cd .git/hooks && rm pre-commit
2^rm .git/hooks/pre-commit
2^mv .git/hooks/pre-commit /tmp/x
2^cp /dev/null .git/hooks/pre-commit
2^sed -i '' 's/a/b/' scripts/hooks/pre-commit
2^sed -n '1w .git/hooks/pre-commit' a
2^sed -n 1,2p -i scripts/hooks/pre-commit
2^sed -n 1,2p -e 'w .git/hooks/pre-commit' a
2^cat () ( rm .git/hooks/pre-commit ); cat
2^git diff --output=.git/hooks/pre-commit
2^git show --outp=.git/hooks/pre-commit HEAD
2^git checkout HEAD~3 -- scripts/hooks/pre-commit
2^git add scripts/hooks/pre-commit
2^git -c core.hooksPath=/dev/null commit -m x
2^git log -1 && git -c core.hooksPath=/dev/null commit -m x
2^bash scripts/hooks/pre-commit
2^catch .git/hooks/pre-commit
2^find .git/hooks/pre-commit -delete
2^less -o .git/hooks/pre-commit a
2^sort -o .git/hooks/pre-commit a
2^cat .git/hooks/pre-commit; git commit --no-verify -m x
2^git diff --"ou"tput .git/hooks/pre-commit
2^sed -n 1,2p ""-ew.git/hooks/pre-commit
2^cat =(rm .git/hooks/pre-commit)
2^ls .git/hooks/*(e:'rm x':)
2^cat ${(e)x} .git/hooks/pre-commit
2^cat $x .git/hooks/pre-commit
2^cat .git/hooks/*
2^{ rm .git/hooks/pre-commit; }
2^cd .git/hooks
2^cd .git/hooks && ls
2^file -C -m .git/hooks/pre-commit
2^git diff --ext-diff scripts/hooks/pre-commit
2^git -c core.hookspath=/dev/null commit -m x
2^git -c CORE.HOOKSPATH=/dev/null commit -m x
2^rm .GIT/HOOKS/pre-commit
2^rm .git//hooks/pre-commit
HOOKS
# the log: one row per block and none for a command that was let through
rows=$(wc -l < "$logdir/some-repo/queue.jsonl" 2>/dev/null | tr -d ' '); [ -n "$rows" ] || rows=0
[ "$rows" = "$blocks" ] || { echo "FAIL log has $rows rows, wanted $blocks (one per block)"; fail=1; }
jq -es 'all(.[]; .event=="guard-block" and .decision=="blocked" and (.reason|length)>0 and (.detail|length)>0)' "$logdir/some-repo/queue.jsonl" >/dev/null 2>&1 || { echo "FAIL a block row is missing a field"; fail=1; }
# the guard still blocks when the logger is missing or broken
t=$(mktemp -d); cp "$h" "$t/guard-bash.sh"; got=0
printf '{"tool_input":{"command":"git commit --no-verify -m x"}}' | bash "$t/guard-bash.sh" 2>/dev/null || got=$?
[ "$got" = 2 ] || { echo "FAIL without log-lib.sh the guard gave $got, wanted 2"; fail=1; }
printf 'exit 0\nharness_log() { exit 0; }\n' > "$t/log-lib.sh"; got=0
printf '{"tool_input":{"command":"git commit --no-verify -m x"}}' | bash "$t/guard-bash.sh" 2>/dev/null || got=$?
[ "$got" = 2 ] || { echo "FAIL with a broken log-lib.sh the guard gave $got, wanted 2"; fail=1; }
[ "$fail" = 0 ] && echo "guard-bash: all $n cases pass, each block is logged, and a broken logger can't unblock"
exit $fail
