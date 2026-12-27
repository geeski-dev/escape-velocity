import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './theme.css'
import { App } from './App.tsx'
import { PROBLEMS } from './problems/problems.ts'
import { createRunner } from './runner/runner.ts'

const runner = createRunner()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App runner={runner} problems={PROBLEMS} />
    </BrowserRouter>
  </StrictMode>,
)
