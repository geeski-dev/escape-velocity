// Serves a built pad for the scripts here and `../twenty-runs.mjs`, and says where JSU-1 is in it.
// `vite preview` and not `python3 -m http.server`: a problem has its own URL since ticket 23,
// and only a server that falls back to `index.html` can load or reload one.
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
const S = import.meta.dirname, ROOT = resolve(S, '../../../..'), PORT = 4321, ORIGIN = `http://127.0.0.1:${PORT}`
const answers = () => fetch(ORIGIN).then(() => true, () => false)
export const JSU_1_URL = `${ORIGIN}/orbit/JSU-1`
/** Resolves with the server's process once it answers. Kill it when done. */
export async function servePad(dist = `${S}/pad-dist`) {
  // First, or a server left over from another script would answer in place of this one.
  if (await answers()) throw new Error(`Something already answers on port ${PORT}. Stop it first: lsof -i :${PORT}`)
  const server = spawn(process.execPath, [`${ROOT}/node_modules/vite/bin/vite.js`, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--outDir', resolve(dist)], { cwd: ROOT, stdio: 'ignore' })
  for (let tries = 0; tries < 100; tries++) {
    if (server.exitCode !== null) throw new Error('vite preview did not start')
    if (await answers()) return server
    await new Promise((r) => setTimeout(r, 100))
  }
  server.kill()
  throw new Error('vite preview did not answer in 10 s')
}
