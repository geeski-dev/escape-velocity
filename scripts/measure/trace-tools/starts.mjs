// How long sandboxes took to start, and how many renderers were busy. argv: label
const label = process.argv[2]
const log = console.log; console.log = () => {}
const { raw, ev, boxes, tests, at } = await import('./traced.mjs')
console.log = log
const findFrame = (o, d = 0) => { if (!o || typeof o !== 'object' || d > 5) return; if (o.frame_tree_node_id !== undefined && o.frame_type) return o.frame_tree_node_id; for (const v of Object.values(o)) { const r = findFrame(v, d + 1); if (r !== undefined) return r } }
const commits = ev.filter((e) => /DidCommitNavigation|DidCommitProvisionalLoad/.test(e.name)).map((e) => ({ t: at(e), f: findFrame(e.args) }))
const lat = boxes.map((b) => ({ t: b.t, d: (commits.find((c) => c.f === b.frame && c.t >= b.t)?.t ?? NaN) - b.t }))
const med = (x) => { const s = [...x].sort((p, q) => p - q), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN }
const show = (a, z) => { const x = lat.filter((l) => l.t >= a && l.t < z), ok = x.map((l) => l.d).filter((d) => !Number.isNaN(d)); return `${x.length} sandboxes, median ${med(ok).toFixed(2)} s, longest ${ok.length ? Math.max(...ok).toFixed(2) : '-'} s, never loaded ${x.length - ok.length}` }
const stuck = boxes.filter((b) => { const x = raw.samples.filter((s) => b.pid in s.cpu); return x.length && x.at(-1).cpu[b.pid] > 1 })
const cpu = stuck.map((b) => raw.samples.filter((s) => b.pid in s.cpu).at(-1).cpu[b.pid])
let peak = 0; const S = raw.samples
for (let i = 0; i < S.length; i++) { const j = S.findIndex((s) => s.t - S[i].t >= 1500); if (j < 0) break; if ((S[i].t - raw.t0) / 1000 < 13) continue; const dt = (S[j].t - S[i].t) / 1000; peak = Math.max(peak, Object.keys(S[j].cpu).filter((p) => p in S[i].cpu && (S[j].cpu[p] - S[i].cpu[p]) / dt >= 0.5).length) }
const failed = tests.filter((t) => t.status === 'failed'), last = Math.max(...tests.map((t) => t.e))
console.log(`${label}: ${raw.code === 0 ? 'PASS' : 'FAIL'}; tests ended ${last.toFixed(1)} s; passed ${tests.filter((t) => t.status === 'passed').length}, failed ${failed.length}, other ${tests.filter((t) => !['passed', 'failed'].includes(t.status)).length}; sandboxes ${boxes.length}, reused ${boxes.filter((b) => b.how === 'REUSED_EXISTING_PROCESS').length}`)
console.log(`   starts 15-22 s: ${show(15, 22)} | 8-14 s: ${show(8, 14)}`)
console.log(`   15-22 s each: ${lat.filter((l) => l.t >= 15 && l.t < 22).map((l) => `${l.t.toFixed(1)}:${Number.isNaN(l.d) ? 'never' : l.d.toFixed(2)}`).join(' ')}`)
console.log(`   sandboxes using over 1 s CPU: ${cpu.length} (${cpu.map((c) => c.toFixed(1)).join(' ')}); most renderers busy after 13 s: ${peak}`)
for (const t of failed) console.log(`   FAILED ${t.s.toFixed(1)}-${t.e.toFixed(1)} s [${t.file}] ${t.name} — ${t.msg}`)
