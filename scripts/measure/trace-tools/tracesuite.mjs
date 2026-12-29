// Throwaway: argv: label [test file filters...]. One traced `pnpm test`, with ps samples and per-test durations.
import { execFile, execFileSync, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdirSync, rmSync, writeFileSync, existsSync, statSync } from 'node:fs'
const [label, ...files] = process.argv.slice(2)
const HERE = import.meta.dirname, D = `${HERE}/out`, J = `${D}/tests-${label}.json`, T = `${D}/startup-${label}.json`
mkdirSync(D, { recursive: true })
for (const f of [J, T, T + '.args']) rmSync(f, { force: true })
// Chromium's trace clock is macOS's monotonic one, which Python reads too: note its offset from wall time.
const offset = () => +execFileSync('python3', ['-c', 'import time;print((time.time()-time.monotonic())*1000)'], { encoding: 'utf8' })
const cpuOf = (t) => t.split(':').map(Number).reduce((a, p) => a * 60 + p, 0)
const off0 = offset(), t0 = Date.now(), samples = []
const child = spawn('pnpm', ['test', ...files, '--reporter=default', '--reporter=json', `--outputFile=${J}`], { cwd: `${import.meta.dirname}/../../..`, env: { ...process.env, NODE_OPTIONS: `--require ${HERE}/preload.cjs`, PAD_TRACE: T } })
let out = '', done = false
child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d))
const loop = (async () => {
  while (!done) {
    const a = Date.now()
    const { stdout } = await promisify(execFile)('ps', ['-Ao', 'pid=,time=,command='], { maxBuffer: 64e6 })
    const b = Date.now(), cpu = {}
    for (const l of stdout.split('\n')) { const m = l.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/); if (m && m[3].includes('ms-playwright') && m[3].includes('--type=renderer')) cpu[m[1]] = cpuOf(m[2]) }
    samples.push({ t: (a + b) / 2, cpu })
    await new Promise((r) => setTimeout(r, Math.max(0, 500 - (Date.now() - a))))
  }
})()
const code = await new Promise((r) => child.on('close', r)); done = true; await loop
writeFileSync(`${D}/output-${label}.txt`, out.replace(/\x1b\[[0-9;]*m/g, ''))
writeFileSync(`${D}/raw-${label}.json`, JSON.stringify({ t0, code, samples, off0, off1: offset() }))
console.log(out.replace(/\x1b\[[0-9;]*m/g, '').split('\n').filter((l) => /FAIL |Tests  |Duration|rror:/.test(l)).join('\n'))
console.log(`exit ${code}; trace ${existsSync(T) ? (statSync(T).size / 1e6).toFixed(1) + ' MB' : 'MISSING'}`)
