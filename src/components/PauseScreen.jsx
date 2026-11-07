import { useState } from 'react'
import './PauseScreen.css'

// Écran plein écran affiché quand l'application est suspendue (APP_PAUSED=true côté serveur).
// Volontairement sans bouton, sans champ de mot de passe et sans lien vers l'application.
export default function PauseScreen({ contact }) {
  const [logoOk, setLogoOk] = useState(true)
  return (
    <main className="pause-screen">
      <div className="pause-card">
        {logoOk && (
          <img className="pause-logo" src="/logo-emblem.png" alt="" onError={() => setLogoOk(false)} />
        )}
        <div className="pause-brand">Centre Médical Dorigny</div>
        <h1>Service temporairement suspendu</h1>
        <p>
          L'application de pointage nécessite un abonnement d'hébergement pour continuer à fonctionner.{' '}
          {contact
            ? <>Merci de contacter <strong>{contact}</strong> pour la réactiver.</>
            : <>Merci de contacter l'administrateur de l'application pour la réactiver.</>}
        </p>
        <p className="pause-data">Vos données sont conservées et seront retrouvées à la réactivation.</p>
      </div>
    </main>
  )
}
