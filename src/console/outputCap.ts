/**
 * The console cap: how many console calls a Run may make before its output is
 * cut, in the pad's console and in DevTools alike (spec, "Console"). A log
 * inside a loop can then flood neither.
 */
export const CONSOLE_CALL_CAP = 1_000

/** Shown once in the pad's console, and written once to DevTools, when a Run goes past the cap. */
export const OUTPUT_CAPPED_NOTICE = `Output cut at ${CONSOLE_CALL_CAP.toLocaleString('en-US')} entries: the later console calls of this Run are not shown.`
