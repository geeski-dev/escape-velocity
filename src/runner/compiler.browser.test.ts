import * as esbuild from 'esbuild-wasm/esm/browser.js'
import esbuildWasmURL from 'esbuild-wasm/esbuild.wasm?url'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { compile } from './compiler'
import { oneTestProblem } from './fixtures/oneTestProblem/problem'
import { oneFile } from './testHelpers'

// esbuild logs from its worker, where a test can't see the console. Without the worker it logs
// to this page's. It starts once per page, and each test file has a page of its own.
beforeAll(() => esbuild.initialize({ wasmURL: esbuildWasmURL, worker: false }))

afterEach(() => vi.restoreAllMocks())

describe("a compile that fails because the user's file lacks an export", () => {
  // esbuild's own message quotes the hidden test's import line.
  it.each([
    ['exports another name, which esbuild calls an error', `export function remindMe() {}\n`],
    ['exports nothing, which esbuild only warns about', ''],
  ])('prints nothing to DevTools, when it %s', async (_, code) => {
    const consoleLog = vi.spyOn(console, 'log').mockImplementation(() => {})

    const compiled = await compile({ ...oneTestProblem, files: oneFile(code) })

    expect(compiled).toHaveProperty('errors')
    expect(consoleLog.mock.calls).toEqual([])
  })
})
