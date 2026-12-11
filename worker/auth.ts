const COOKIE = 'mdpa_admin'
const DAYS = 60

async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export async function isAdmin(request: Request, secret?: string) {
  if (!secret) return false
  const c = request.headers.get('cookie') ?? ''
  const m = c.match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`))
  if (!m) return false
  const [exp, sig] = decodeURIComponent(m[1]).split('.')
  if (!exp || !sig || Number(exp) < Date.now()) return false
  return safeEqual(sig, await hmac(secret, 'admin:' + exp))
}

export async function loginCookie(secret: string) {
  const exp = String(Date.now() + DAYS * 864e5)
  const value = `${exp}.${await hmac(secret, 'admin:' + exp)}`
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`
}

export const logoutCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`

export async function checkPassword(given: string, real: string) {
  // compare hashes so the comparison time doesn't depend on the password length
  return safeEqual(await hmac('pw', given), await hmac('pw', real))
}
