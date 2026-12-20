import { KEYS, read, write, remove } from './storage.js'

const normalizeEmail = (email) => email.trim().toLowerCase()

async function hashPassword(password, salt) {
  const bytes = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const getUsers = () => {
  const users = read(KEYS.users, [])
  return Array.isArray(users) ? users : []
}

const publicUser = ({ name, email }) => ({ name, email })

export async function register({ name, email, password }) {
  const users = getUsers()
  const cleanEmail = normalizeEmail(email)
  if (users.some((u) => u.email === cleanEmail)) throw new Error('هذا البريد الإلكتروني مسجّل مسبقًا، سجّل الدخول بدلًا من ذلك')
  const salt = crypto.randomUUID()
  const user = { name: name.trim(), email: cleanEmail, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() }
  write(KEYS.users, [...users, user])
  write(KEYS.session, { email: cleanEmail })
  return publicUser(user)
}

export async function login({ email, password }) {
  const user = getUsers().find((u) => u.email === normalizeEmail(email))
  if (!user || (await hashPassword(password, user.salt)) !== user.hash) {
    throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة')
  }
  write(KEYS.session, { email: user.email })
  return publicUser(user)
}

export function currentUser() {
  const session = read(KEYS.session, null)
  const user = session && getUsers().find((u) => u.email === session.email)
  return user ? publicUser(user) : null
}

export const logout = () => remove(KEYS.session)

export function requireUser() {
  const user = currentUser()
  if (!user) location.replace(`login.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}`)
  return user
}

export function safeNext(fallback = 'index.html') {
  const next = new URLSearchParams(location.search).get('next') || ''
  return /^[a-z-]+\.html(\?[\w=&%-]*)?$/i.test(next) ? next : fallback
}
