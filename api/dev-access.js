// Accès développeur : /api/dev-access?key=XXX pose un cookie de 12 h puis redirige vers /.
// Clé incorrecte ou absente → 404 sans aucun message (la route ne se révèle pas).
import { devCookieHeader, isDevKey } from './_pause.js'

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const key = req.query?.key ?? new URL(req.url, 'http://x').searchParams.get('key')
  if (!isDevKey(Array.isArray(key) ? key[0] : key)) {
    res.status(404).end()
    return
  }
  res.setHeader('Set-Cookie', devCookieHeader())
  res.setHeader('Location', '/')
  res.status(302).end()
}
