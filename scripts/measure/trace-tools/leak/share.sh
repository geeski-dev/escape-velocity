#!/bin/bash
# The process-limit trials: four cases, five trials each.
cd "$(dirname "$0")" || exit 1
node share.mjs 1 0 5
node share.mjs 0 0 5
node share.mjs 1 12 5
node share.mjs 0 12 5
echo "left running: $(pgrep -f 'ms-playwright|vite.js preview' | wc -l)"
