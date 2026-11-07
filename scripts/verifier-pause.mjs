// Vérifie le mode pause côté serveur (sans Vercel : requêtes simulées).
// Lancer : node scripts/verifier-pause.mjs
import status from '../api/status.js'
import devAccess from '../api/dev-access.js'
import keepAlive from '../api/keep-alive.js'

let ko = 0
const check = (nom, obtenu, attendu) => {
  const ok = JSON.stringify(obtenu) === JSON.stringify(attendu)
  if (!ok) ko++
  console.log(`${ok ? 'OK ' : 'ECHEC'}  ${nom}${ok ? '' : ` → ${JSON.stringify(obtenu)} (attendu ${JSON.stringify(attendu)})`}`)
}

const mkRes = () => {
  const r = { code: null, body: null, headers: {} }
  r.setHeader = (k, v) => { r.headers[k.toLowerCase()] = v }
  r.status = (c) => { r.code = c; return r }
  r.json = (b) => { r.body = b; return r }
  r.end = () => r
  return r
}
const appeler = async (h, { cookie, query = {}, url = '/' } = {}) => {
  const res = mkRes()
  await h({ headers: cookie ? { cookie } : {}, query, url }, res)
  return res
}

const CLE = 'cle-secrete-de-test'
delete process.env.VITE_SUPABASE_URL // keep-alive répondrait 500 s'il était autorisé : on le distingue ainsi du 503

// 1. APP_PAUSED absente → fonctionnement normal
delete process.env.APP_PAUSED
process.env.APP_DEV_KEY = CLE
check('Normal : /api/status → paused false', (await appeler(status)).body, { paused: false })
check('Normal : keep-alive n\'est pas bloqué (500 = variables Supabase absentes ici)', (await appeler(keepAlive)).code, 500)
process.env.APP_PAUSED = 'false'
check('APP_PAUSED=false → paused false', (await appeler(status)).body, { paused: false })

// 2. Pause active
process.env.APP_PAUSED = 'true'
check('Pause : /api/status → paused true', (await appeler(status)).body, { paused: true })
process.env.APP_PAUSE_CONTACT = 'Prénom 079 000 00 00'
check('Pause : le contact configuré est renvoyé', (await appeler(status)).body, { paused: true, contact: 'Prénom 079 000 00 00' })
delete process.env.APP_PAUSE_CONTACT
const bloque = await appeler(keepAlive)
check('Pause : keep-alive → 503', [bloque.code, bloque.body], [503, { error: 'Service suspendu' }])

// 3. Accès développeur
const mauvaise = await appeler(devAccess, { query: { key: 'mauvaise' } })
check('dev-access clé fausse → 404 sans corps', [mauvaise.code, mauvaise.body, mauvaise.headers['set-cookie']], [404, null, undefined])
check('dev-access sans clé → 404', (await appeler(devAccess)).code, 404)
const bonne = await appeler(devAccess, { query: { key: CLE } })
check('dev-access bonne clé → 302 vers /', [bonne.code, bonne.headers.location], [302, '/'])
const cookie = bonne.headers['set-cookie']
check('Cookie httpOnly + Secure + SameSite=Strict + 12 h', ['HttpOnly', 'Secure', 'SameSite=Strict', 'Max-Age=43200'].every(x => cookie.includes(x)), true)
check('La clé n\'apparaît pas dans le cookie', cookie.includes(CLE), false)
const c = cookie.split(';')[0]
check('Avec le cookie : /api/status → paused false', (await appeler(status, { cookie: c })).body, { paused: false })
check('Avec le cookie : keep-alive non bloqué', (await appeler(keepAlive, { cookie: c })).code, 500)
check('Cookie falsifié → toujours en pause', (await appeler(status, { cookie: c.slice(0, -3) + 'abc' })).body, { paused: true })
check('Cookie expiré → en pause', (await appeler(status, { cookie: 'dorigny_dev=1.deadbeef' })).body, { paused: true })

// 4. Sans APP_DEV_KEY : aucun accès développeur possible
delete process.env.APP_DEV_KEY
check('Sans APP_DEV_KEY : dev-access → 404', (await appeler(devAccess, { query: { key: CLE } })).code, 404)
check('Sans APP_DEV_KEY : cookie ignoré', (await appeler(status, { cookie: c })).body, { paused: true })

console.log(ko ? `\n${ko} échec(s)` : '\nMode pause : tout fonctionne comme prévu.')
process.exit(ko ? 1 : 0)
