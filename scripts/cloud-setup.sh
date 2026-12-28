#!/bin/bash
# Setup script for the Claude Code cloud environment this repo uses.
# It is NOT run from the repo. Its text is pasted into the environment's "Setup script" box at
# claude.ai/code, and this copy is kept here so changes are reviewed and versioned. Keep the two in step.
# It runs once as root when the environment is built, and the result is cached for later sessions.
# It must finish in about five minutes to be cached, and it must exit 0 or sessions fail to start.
#
# Installs the two things the pre-commit hook and the tests need that the cloud image lacks:
#   - gitleaks, the same pinned release as .github/workflows/ci.yml (change both together)
#   - Playwright's Chromium and its system libraries, for the playwright version in package.json
#     (change both together)
# The environment's allowed domains must include Playwright's download host, cdn.playwright.dev.

GITLEAKS_VERSION=8.30.1
GITLEAKS_SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
PLAYWRIGHT_VERSION=1.66.1

(
  set -e
  curl -sSfL -o /tmp/gitleaks.tar.gz \
    "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz"
  echo "${GITLEAKS_SHA256}  /tmp/gitleaks.tar.gz" | sha256sum --check
  tar -xzf /tmp/gitleaks.tar.gz -C /usr/local/bin gitleaks
  gitleaks version
) || echo "cloud-setup: gitleaks NOT installed; commits will be refused until it is" >&2

npx --yes "playwright@${PLAYWRIGHT_VERSION}" install --with-deps chromium \
  || echo "cloud-setup: Chromium NOT installed; the browser tests will fail" >&2

exit 0
