// Indique au front si l'application est suspendue. Lit APP_PAUSED côté serveur uniquement :
// la valeur n'apparaît dans aucun fichier du front.
import { blockedByPause } from './_pause.js'

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const paused = blockedByPause(req)
  const body = { paused }
  // Coordonnées affichées sur l'écran de pause (facultatif, définies dans Vercel)
  if (paused && process.env.APP_PAUSE_CONTACT) body.contact = process.env.APP_PAUSE_CONTACT
  res.status(200).json(body)
}
