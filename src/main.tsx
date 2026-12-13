import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Before App, so each screen's own styles come after the shared ones and win.
import './ui/tokens.css'
import './ui/base.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
