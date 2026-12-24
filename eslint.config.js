import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const NODE_ONLY =
  "Node's own modules are for the Node project's tests only (*.test.ts, not *.browser.test.ts)."

export default defineConfig([
  // Starters are text, not app code (DECISIONS.md D3).
  globalIgnores(['dist', 'src/problems/*/starter.ts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // Contracts are written as an interviewer would give them, `any` included (DECISIONS.md D3).
    files: ['src/problems/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // The app runs in a browser, so nothing in `src` may import one of Node's own modules.
    // The type-check can't catch `node:util`: `src/console/nodeUtil.d.ts` declares it.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ regex: '^node:', message: NODE_ONLY }] }],
      'no-restricted-syntax': [
        'error',
        { selector: 'ImportExpression[source.value=/^node:/]', message: NODE_ONLY },
      ],
    },
  },
  {
    // The exception: tests in the Node project (`vitest.config.ts`), which run in Node.
    files: ['src/**/*.test.{ts,tsx}'],
    ignores: ['src/**/*.browser.test.{ts,tsx}'],
    rules: { 'no-restricted-imports': 'off', 'no-restricted-syntax': 'off' },
  },
])
