#!/usr/bin/env bash
# Protects a branch on GitHub so nothing lands on it without a pull request and green CI.
# Run it yourself, once per repository:  bash scripts/protect-main.sh
# Needs the GitHub CLI (`gh`), signed in as an admin of the repository. Safe to run again.
#
# What it sets on the branch (default: main):
#   - changes arrive by pull request (no approval count: a solo owner can't approve their own)
#   - the CI jobs "Secret scan" and "Checks" must pass, on a branch that is up to date with the target
#   - "Harness files" must pass: it fails a pull request that changes the harness or a check, until a person
#     adds the approval label (.github/workflows/harness-files.yml)
#   - the rules bind admins too, so they also bind an agent working with the owner's credentials
#   - no force pushes, no deleting the branch
#
# The job names must match the `name:` of each job in .github/workflows/ci.yml and harness-files.yml. Change
# them together.
set -euo pipefail

branch="${1:-main}"
command -v gh >/dev/null 2>&1 || { echo 'protect-main: gh not found on PATH (brew install gh)' >&2; exit 1; }
repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"

echo "protect-main: protecting ${repo}@${branch}"
gh api --method PUT "repos/${repo}/branches/${branch}/protection" --input - >/dev/null <<'JSON'
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Secret scan", "Checks", "Harness files"]
  },
  "enforce_admins": true,
  "required_pull_request_reviews": {
    "required_approving_review_count": 0
  },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON

echo 'protect-main: now set to'
gh api "repos/${repo}/branches/${branch}/protection" --jq '{
  required_checks: .required_status_checks.contexts,
  branch_must_be_up_to_date: .required_status_checks.strict,
  binds_admins: .enforce_admins.enabled,
  pull_request_required: (.required_pull_request_reviews != null),
  approvals_needed: .required_pull_request_reviews.required_approving_review_count,
  force_pushes_allowed: .allow_force_pushes.enabled,
  deletion_allowed: .allow_deletions.enabled
}'
