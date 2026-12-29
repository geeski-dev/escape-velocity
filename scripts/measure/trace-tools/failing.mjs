// Each failed test's sandboxes and their processes, and every sandbox that reused a process. argv: label
const { raw, boxes, tests } = await import('./traced.mjs')
const ownerOf = (b) => { const f = decodeURIComponent(b.url ?? '').split('/').pop(); return tests.filter((t) => t.file === f && b.t >= t.s - 0.1 && b.t < t.e).at(-1) }
// Share of a core a process used between two times.
const rate = (pid, a, z) => { const xs = raw.samples.map((x) => ({ t: (x.t - raw.t0) / 1000, c: x.cpu[pid] })).filter((x) => x.c !== undefined); const p = xs.filter((x) => x.t <= a).at(-1) ?? xs[0], q = xs.filter((x) => x.t >= z)[0] ?? xs.at(-1); return p && q && q.t > p.t ? ((q.c - p.c) / (q.t - p.t)).toFixed(2) : 'n/a' }
const lived = (pid) => { const xs = raw.samples.filter((x) => pid in x.cpu); return xs.length ? `${((xs[0].t - raw.t0) / 1000).toFixed(1)}-${((xs.at(-1).t - raw.t0) / 1000).toFixed(1)} s, ${xs.at(-1).cpu[pid]} s CPU` : 'not sampled' }
const desc = (b) => `t=${b.t.toFixed(2)} ${b.how} pid ${b.pid}`
for (const t of tests.filter((t) => t.status === 'failed')) {
  console.log(`\nFAILED [${t.file}] ${t.name}\n  ${t.s.toFixed(2)}-${t.e.toFixed(2)} s; ${t.msg}`)
  const mine = boxes.filter((b) => ownerOf(b) === t)
  if (!mine.length) console.log('  no sandbox in its time')
  for (const b of mine) {
    console.log(`  sandbox ${desc(b)}; core share during the test ${rate(b.pid, b.t, t.e)}; process ${lived(b.pid)}`)
    for (const o of boxes.filter((o) => o !== b && o.pid === b.pid && o.t < b.t)) { const w = ownerOf(o); console.log(`    earlier in it: ${desc(o)} for [${w?.file}] ${w?.name}`) }
  }
}
const reused = boxes.filter((b) => b.how === 'REUSED_EXISTING_PROCESS')
console.log(`\nreused in all: ${reused.length}; first at ${reused[0]?.t.toFixed(2)} s, last at ${reused.at(-1)?.t.toFixed(2)} s`)
for (const b of reused) { const w = ownerOf(b); console.log(`  ${desc(b)} share before ${rate(b.pid, b.t - 1, b.t)} ${w?.status} [${w?.file}] ${w?.name.slice(0, 90)}`) }
