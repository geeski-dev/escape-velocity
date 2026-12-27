import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './theme.css'
import { Pad } from './pad/Pad.tsx'
import { jsu1 } from './problems/JSU-1/problem.ts'
import { createRunner } from './runner/runner.ts'

const runner = createRunner()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Pad runner={runner} problem={jsu1} />
  </StrictMode>,
)
