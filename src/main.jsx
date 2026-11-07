import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

// Mode pause : avant tout rendu (connexion, pointage, admin…), on demande au serveur si
// l'application est suspendue. En cas d'erreur (réseau, route absente en local…) on affiche
// l'application normalement : on ne bloque jamais par erreur.
const lireStatut = async () => {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 4000)
  try {
    const r = await fetch('/api/status', { cache: 'no-store', signal: ctl.signal })
    if (!r.ok || !(r.headers.get('content-type') || '').includes('application/json')) return null
    const d = await r.json()
    return d?.paused === true ? d : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const demarrer = async () => {
  const root   = createRoot(document.getElementById('root'))
  const pause  = await lireStatut()
  if (pause) {
    const { default: PauseScreen } = await import('./components/PauseScreen.jsx')
    root.render(<PauseScreen contact={pause.contact} />)
    return
  }
  const { default: App } = await import('./App.jsx')
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

demarrer()
