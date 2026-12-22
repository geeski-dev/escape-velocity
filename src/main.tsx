import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './theme.css'
import { Pad } from './pad/Pad.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Pad />
  </StrictMode>,
)
