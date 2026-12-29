// argv: channel -- reads typing2-<channel>.json and applies the rule fixed before the run.
import { readFileSync } from 'node:fs'
const { info, keys, frames } = JSON.parse(readFileSync(new URL(`typing2-${process.argv[2]}.json`, import.meta.url)))
const med = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2 }
const p95 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(0.95 * s.length))] }
const of = (pred) => keys.filter((k) => pred(k.tag.split('|'))).map((k) => k.ms), f = (x) => x.toFixed(1)
const baseChunks = [...new Set(keys.filter((k) => k.tag.startsWith('base')).map((k) => k.tag))].map((t) => of((p) => p.join('|') === t))
const bm = baseChunks.map(med), spread = Math.max(...bm) - Math.min(...bm), all = of((p) => p[0] === 'base')
console.log(`${process.argv[2]}: ${JSON.stringify(info)}`)
console.log(`  frames the test got in 4 s: new ${frames.filter((x) => x[0].startsWith('new')).map((x) => x[1])} | old ${frames.filter((x) => x[0].startsWith('old')).map((x) => x[1])}`)
console.log(`  baseline, no sandbox: ${all.length} keys in ${baseChunks.length} chunks, chunk medians ${bm.map(f).join(' ')} (spread ${f(spread)}), pooled median ${f(med(all))}, p95 ${f(p95(all))}`)
const rounds = [...new Set(keys.map((k) => k.tag.split('|')[2]).filter((x) => x !== undefined))].filter((r) => keys.some((k) => k.tag === `new|run|${r}`))
for (const c of ['run', 'debug', 'quiet']) {
  const nw = of((p) => p[0] === 'new' && p[1] === c), od = of((p) => p[0] === 'old' && p[1] === c), d = med(nw) - med(od)
  const per = rounds.map((r) => med(of((p) => p.join('|') === `new|${c}|${r}`)) - med(of((p) => p.join('|') === `old|${c}|${r}`)))
  const outside = per.filter((x) => Math.abs(x) > spread).length, verdict = Math.abs(d) <= spread ? 'inside the spread: passes, with a note' : outside >= 3 ? 'CONSISTENTLY OUTSIDE: report the cost' : 'outside pooled, not consistently'
  console.log(`  ${c.padEnd(5)} new ${nw.length} keys median ${f(med(nw))} p95 ${f(p95(nw))} | old ${od.length} keys median ${f(med(od))} p95 ${f(p95(od))} | new-old ${f(d)} (per round ${per.map(f).join(' ')}) | new-baseline median ${f(med(nw) - med(all))} p95 ${f(p95(nw) - p95(all))} | ${verdict}`)
}
