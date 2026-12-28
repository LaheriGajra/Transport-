import React from 'react'
import ReactDOM from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { applyTheme, getThemeForUser } from './lib/theme'
import './styles.css'
import './styles/design-system.css'
import './styles/bilty-studio.css'

// Apply saved theme immediately before first paint (zero flash)
applyTheme(getThemeForUser())

// Prevent invalid scientific/negative keys & accidental scroll-wheel edits in number inputs
window.addEventListener('keydown', (e) => {
  const target = e.target as HTMLInputElement | null
  if (target?.tagName === 'INPUT' && target.type === 'number' && ['e', 'E', '+', '-'].includes(e.key)) {
    e.preventDefault()
  }
})
window.addEventListener('wheel', () => {
  const active = document.activeElement as HTMLInputElement | null
  if (active?.tagName === 'INPUT' && active.type === 'number') {
    active.blur()
  }
}, { passive: true })

// True Single-Page Application: URL stays fixed on `/` while supporting direct shared links on boot
const initialPath =
  window.location.pathname.startsWith('/view-bilty/') ||
  window.location.pathname.startsWith('/driver-track/')
    ? window.location.pathname + window.location.search
    : '/'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <MemoryRouter initialEntries={[initialPath]}>
      <App />
    </MemoryRouter>
  </React.StrictMode>
)
