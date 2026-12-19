import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Every font the settings offer. Each file loads only when its font is in use.
import '@fontsource-variable/nunito'
import '@fontsource-variable/inter'
import '@fontsource-variable/noto-sans/wdth.css'
import '@fontsource-variable/noto-serif/wdth.css'
import '@fontsource-variable/lexend'
import '@fontsource-variable/literata'
import '@fontsource/atkinson-hyperlegible/400.css'
import '@fontsource/atkinson-hyperlegible/700.css'
import '@fontsource/charis-sil/400.css'
import '@fontsource/charis-sil/700.css'
import '@fontsource/doulos-sil/400.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Makes the site installable as an app and lets it open offline (production build only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {})
  })
}
