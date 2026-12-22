import { playwright } from '@vitest/browser-playwright'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

// Two projects (DECISIONS.md D5). Both inherit the Vite config above them.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          test: {
            name: 'node',
            environment: 'node',
            include: ['src/**/*.test.{ts,tsx}'],
            exclude: ['src/**/*.browser.test.{ts,tsx}'],
          },
        },
        {
          test: {
            name: 'chromium',
            include: ['src/**/*.browser.test.{ts,tsx}'],
            browser: {
              enabled: true,
              // Full Chromium, not Playwright's default headless shell. The shell runs a
              // sandboxed iframe in the page's own process, so a looping sandbox freezes
              // the test page and the run hangs. Full Chromium gives the sandbox its own
              // process, as desktop Chrome does.
              provider: playwright({ launchOptions: { channel: 'chromium' } }),
              headless: true,
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
    },
  }),
)
