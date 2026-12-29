#!/bin/zsh
# usage: measure.sh <label> <count> [test file]
S=/private/tmp/claude-501/s/696082789390/scratchpad
R=$(cd "$(dirname "$0")/../../../../.." && pwd)
F=$R/scripts/measure/trace-tools/failures
label=$1; count=$2; shift 2
cd $R
sum=$S/base/$label.tsv
for i in $(seq -w 1 $count); do
  out=$S/base/$label-$i.txt
  load=$(sysctl -n vm.loadavg | awk '{print $2}')
  t0=$(python3 -c 'import time;print(time.time())')
  pnpm test "$@" --reporter=default --reporter=json --outputFile.json=$S/base/$label-$i.json > $out 2>&1
  code=$?
  t1=$(python3 -c 'import time;print(time.time())')
  printf '%s\t%s\t%s\t%.1f\n' $i $code $load $((t1-t0)) >> $sum
  if [ $code -ne 0 ]; then
    cp $out $F/flake-900x600-$label-$i-of-$count.txt
    cp -R $R/.vitest/attachments/failure-screenshots $S/base/$label-$i-shots 2>/dev/null
  fi
done
echo finished $label
