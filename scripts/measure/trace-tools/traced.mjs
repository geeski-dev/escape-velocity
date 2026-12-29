import { readFileSync } from 'node:fs'
// Reads one traced run: which process each sandbox was put in, and each test's times. starts.mjs and
// failing.mjs import it. argv: label [smoke]
const D = `${import.meta.dirname}/out`
const [label, mode] = process.argv.slice(2)
const raw = JSON.parse(readFileSync(`${D}/raw-${label}.json`))
const j = JSON.parse(readFileSync(`${D}/startup-${label}.json`)), ev = (j.traceEvents ?? j).filter((e) => e.args && e.ts).sort((a, b) => a.ts - b.ts)
const files = JSON.parse(readFileSync(`${D}/tests-${label}.json`)).testResults
const at = (e) => (e.ts / 1000 + raw.off0 - raw.t0) / 1000
// Internal process number -> OS pid, from every place the trace names both.
const pidOf = new Map()
const walk = (o) => { if (!o || typeof o !== 'object') return; if (o.child_process_id && o.id !== undefined) pidOf.set(o.id, o.child_process_id); for (const v of Object.values(o)) walk(v) }
for (const e of ev) walk(e.args)
// Each sandbox: the frame navigated last before its process was set, and that process.
const boxes = []
let frame = null, pend = null
for (const e of ev) {
  if (e.name === 'RenderFrameHostManager::GetFrameHostForNavigation' && e.args.frame_tree_node_info) frame = e.args.frame_tree_node_info
  else if (e.name === 'SiteInstanceImpl::LockProcessIfNeeded' && e.args.site_instance) pend = e.args.site_instance.site_info?.is_sandboxed ? e.args.site_instance.process_assignment : null
  else if (e.name === 'SiteInstanceImpl::SetProcessInternal' && pend) {
    const c = frame?.current_frame_host
    boxes.push({ t: at(e), how: pend, id: e.args['process id'], pid: pidOf.get(e.args['process id']), frame: c?.frame_tree_node_id, parentPid: c?.parent?.process?.child_process_id, parentFrame: c?.parent?.frame_tree_node_id, url: c?.parent?.url })
    pend = null
  }
}
const tests = files.flatMap((f) => { let t = f.startTime; return f.assertionResults.map((a) => { const s = t; t += a.duration ?? 0; return { file: f.name.split('/').pop(), name: a.fullName, status: a.status, s: (s - raw.t0) / 1000, e: (t - raw.t0) / 1000, msg: (a.failureMessages[0] ?? '').replace(/\x1b\[[0-9;]*m/g, '').split('\n')[0] } }) })
const how = {}; for (const b of boxes) how[b.how] = (how[b.how] ?? 0) + 1
console.log(`clock offset drift ${(raw.off1 - raw.off0).toFixed(1)} ms; sandboxes ${boxes.length} ${JSON.stringify(how)}; without a pid ${boxes.filter((b) => !b.pid).length}`)
if (mode === 'smoke') { for (const b of boxes.slice(0, 8)) console.log(b.t.toFixed(2), b.how, 'id', b.id, 'pid', b.pid, 'frame', b.frame, 'in', b.parentFrame, b.url?.slice(0, 200)); for (const f of new Set(tests.map((t) => t.file))) { const ts = tests.filter((t) => t.file === f); console.log(f, ts[0].s.toFixed(2), ts.at(-1).e.toFixed(2)); let bad = 0; for (const t of ts) { const n = boxes.filter((b) => b.t >= t.s && b.t < t.e).length; if (n === 0) bad++; if (ts.indexOf(t) < 5) console.log('  ', t.s.toFixed(2), t.e.toFixed(2), n, t.name.slice(0, 60)) } console.log('  tests with no sandbox inside their time:', bad, 'of', ts.length) } }
export { raw, ev, boxes, tests, at, pidOf }
