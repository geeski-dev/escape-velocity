#!/bin/zsh
cd /private/tmp/claude-501/s/862776131464/scratchpad/copy
for r in $(seq -f %02g 1 $1); do
  pnpm test src/runner/sixteen --reporter=default --reporter=json --outputFile.json=/private/tmp/claude-501/s/862776131464/scratchpad/sixteen/round-$r.json > /private/tmp/claude-501/s/862776131464/scratchpad/sixteen/round-$r.txt 2>&1
  echo "round $r exit $?"
done
