// Throwaway: one `pnpm test`, raw CPU time per test-browser renderer plus each test's start and end.
// argv: label [burners startSec stopSec]
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
const [label, burners = 0, from = 0, to = 0] = process.argv.slice(2)
const D = `${import.meta.dirname}/out`
const run = promisify(execFile)
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const J = `${D}/tests-${label}.json`
mkdirSync(D, { recursive: true })
rmSync(J, { force: true })
const child = spawn('pnpm', ['test', '--reporter=default', '--reporter=json', `--outputFile=${J}`], { cwd: `${import.meta.dirname}/../../..` })
let out = '', done = false
child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d))
const t0 = Date.now(), samples = []
const spin = []
if (+burners) {
  setTimeout(() => { for (let i = 0; i < +burners; i++) spin.push(spawn('node', ['-e', 'for(;;){}'])) }, from * 1000)
  setTimeout(() => spin.forEach((p) => p.kill('SIGKILL')), to * 1000)
}
const loop = (async () => {
  while (!done) { // sequential, so two samples never bunch up
    const a = Date.now()
    const { stdout } = await run('ps', ['-Ao', 'pid=,time=,command='], { maxBuffer: 64e6 })
    const b = Date.now()
    const cpu = {}
    for (const l of stdout.split('\n')) {
      const m = l.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/)
      if (m && m[3].includes('ms-playwright') && m[3].includes('--type=renderer')) cpu[m[1]] = cpuOf(m[2])
    }
    samples.push({ t: (a + b) / 2, took: b - a, cpu })
    await new Promise((r) => setTimeout(r, Math.max(0, 500 - (Date.now() - a))))
  }
})()
const code = await new Promise((r) => child.on('close', r))
done = true; await loop
spin.forEach((p) => p.kill('SIGKILL'))
const tests = JSON.parse(readFileSync(J)).testResults.flatMap((f) => f.assertionResults.map((a) => ({ name: a.fullName, status: a.status, start: a.startTime, end: a.endTime ?? a.startTime + (a.duration ?? 0) })))
writeFileSync(`${D}/raw-${label}.json`, JSON.stringify({ t0, code, samples, tests, burners, from, to }))
console.log(`${label}: exit ${code}, ${samples.length} samples, slowest ps ${Math.max(...samples.map((s) => s.took))} ms, ${tests.filter((t) => t.status === 'failed').length} failed`)
console.log(out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => /Tests  |Duration/.test(l)).join('\n'))
