#!/bin/zsh
# batch.sh <name> <conds json> [ms]  -- one browser, 8 pages, conditions dealt out over the pages
S=/private/tmp/claude-501/s/696082789390/scratchpad; cd $S/copy; rm -f out/$1_*(N)
VITE_CUTOFF=${CUT:-20000} VITE_NAME=$1 VITE_CONDS=$2 VITE_MS=${3:-50000} pnpm test src/runner/par > $S/probe/$1.txt 2>&1
grep -E 'Tests  |Error' $S/probe/$1.txt | cut -c1-200; python3 $S/probe/rate.py "out/$1_*"
