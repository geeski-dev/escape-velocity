// Throwaway: when Playwright starts the test browser, add Chromium's own startup-trace flags.
const cp = require('node:child_process')
const real = cp.spawn
cp.spawn = function (cmd, args, ...rest) {
  if (typeof cmd === 'string' && cmd.includes('ms-playwright') && Array.isArray(args) && args.includes('--remote-debugging-pipe')) {
    args = ['--trace-startup=-*,navigation', `--trace-startup-file=${process.env.PAD_TRACE}`, '--trace-startup-duration=0', '--trace-startup-format=json', '--trace-startup-record-mode=record-as-much-as-possible', ...args]
    require('node:fs').appendFileSync(process.env.PAD_TRACE + '.args', args.join(' ') + '\n')
  }
  return real.call(this, cmd, args, ...rest)
}
require('node:module').syncBuiltinESMExports()
