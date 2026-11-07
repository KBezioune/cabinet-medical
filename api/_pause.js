// Mode pause réversible : logique commune à toutes les routes api/.
// Le fichier commence par « _ » : Vercel ne l'expose pas comme une route.
//
//   APP_PAUSED=true  → service suspendu (les routes renvoient 503)
//   APP_PAUSED absente ou autre valeur → fonctionnement normal
//   APP_DEV_KEY      → clé secrète de l'accès développeur (jamais affichée ni journalisée)
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

const COOKIE  = 'dorigny_dev'
const DUREE_S = 12 * 60 * 60 // 12 h

export const isPaused = () => String(process.env.APP_PAUSED || '').trim().toLowerCase() === 'true'

// Comparaison à temps constant (les deux valeurs sont hachées pour avoir la même longueur)
const safeEqual = (a, b) => {
  const ha = createHash('sha256').update(String(a)).digest()
  const hb = createHash('sha256').update(String(b)).digest()
  return timingSafeEqual(ha, hb)
}

const sign = (exp) => createHmac('sha256', process.env.APP_DEV_KEY).update(String(exp)).digest('hex')

export const isDevKey = (key) =>
  !!process.env.APP_DEV_KEY && typeof key === 'string' && key.length > 0 && safeEqual(key, process.env.APP_DEV_KEY)

// Cookie signé « expiration.signature » : aucune session à stocker côté serveur
export const devCookieHeader = () => {
  const exp = Math.floor(Date.now() / 1000) + DUREE_S
  return `${COOKIE}=${exp}.${sign(exp)}; Max-Age=${DUREE_S}; Path=/; HttpOnly; Secure; SameSite=Strict`
}

export const hasDevAccess = (req) => {
  if (!process.env.APP_DEV_KEY) return false
  const pair = String(req.headers?.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`))
  if (!pair) return false
  const [exp, sig] = pair.slice(COOKIE.length + 1).split('.')
  if (!/^\d+$/.test(exp || '') || !sig) return false
  if (Number(exp) < Date.now() / 1000) return false
  return safeEqual(sig, sign(exp))
}

// La requête doit-elle être refusée à cause de la pause ?
export const blockedByPause = (req) => isPaused() && !hasDevAccess(req)

// À appeler en tête de chaque route : renvoie true si la requête vient d'être refusée (503).
//   if (guardPause(req, res)) return
export const guardPause = (req, res) => {
  if (!blockedByPause(req)) return false
  res.setHeader('Cache-Control', 'no-store')
  res.status(503).json({ error: 'Service suspendu' })
  return true
}
