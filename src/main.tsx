import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ErrorBoundary } from './components/ui/ErrorBoundary'
import { ToastProvider } from './context/ToastContext'
import { StoreProvider } from './context/StoreContext'
import './styles/tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'

document.documentElement.classList.add('js')
try {
  const stored = localStorage.getItem('co-ercio-theme')
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme =
    stored === 'light' || stored === 'dark' ? stored : prefersDark ? 'dark' : 'light'
} catch {
  document.documentElement.dataset.theme = 'light'
}

const container = document.getElementById('root')
if (!container) throw new Error('No se encontró #root')

createRoot(container).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary>
        <ToastProvider>
          <StoreProvider>
            <App />
          </StoreProvider>
        </ToastProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
)

// Retira el splash de arranque con una transición corta.
const boot = document.getElementById('boot')
if (boot) {
  window.setTimeout(() => {
    boot.classList.add('done')
    window.setTimeout(() => boot.remove(), 600)
  }, 260)
}

// PWA: el service worker solo se registra en producción para no estorbar a Vite HMR.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
