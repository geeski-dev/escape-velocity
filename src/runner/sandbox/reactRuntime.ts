/**
 * The React runtime: the sandbox runtime of a `react-ts` problem (DECISIONS.md D20). It holds
 * React's development build, because React Testing Library needs `act`, which no other build has.
 */
import * as React from 'react'
import * as ReactJSXRuntime from 'react/jsx-runtime'
import * as ReactDOM from 'react-dom'
import type { ReactPackages } from './protocol'
import { act, reactTestHooks, render, screen, user, within } from './reactTestApi'
import { startRuntime } from './runtime'

const packages: ReactPackages = {
  react: React,
  'react/jsx-runtime': ReactJSXRuntime,
  'react-dom': ReactDOM,
}

startRuntime({
  packages,
  testApi: { act, render, screen, user, within },
  hooks: reactTestHooks,
})
