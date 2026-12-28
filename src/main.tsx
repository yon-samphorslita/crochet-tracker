import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { isInstalledApp, requestPersistentStorage } from './lib/storage'

// Browsers are most likely to say yes once the app is on the home screen.
if (isInstalledApp()) {
  requestPersistentStorage()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
