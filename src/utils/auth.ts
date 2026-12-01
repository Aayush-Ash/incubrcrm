export interface AuthUserRecord {
  id: string
  name: string
  email: string
  salt: string
  passwordHash: string
  createdAt: string
}

export interface AuthSession {
  userId: string
  name: string
  email: string
  signedInAt: string
}

const USERS_KEY = 'lead-desk-auth-users-v1'
const SESSION_KEY = 'lead-desk-auth-session-v1'

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16)
  }
  return bytes
}

function generateSalt(): string {
  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256)
    }
  }
  return toHex(bytes)
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `usr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder()
  const passwordBytes = encoder.encode(password)
  const saltBytes = fromHex(saltHex)

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      passwordBytes,
      'PBKDF2',
      false,
      ['deriveBits']
    )
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes as BufferSource,
        iterations: 100_000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    )
    return toHex(new Uint8Array(derivedBits))
  }

  // Deterministic fallback only if Web Crypto SubtleCrypto is unavailable
  let acc = 2166136261
  const combined = `${saltHex}:${password}`
  for (let i = 0; i < combined.length; i++) {
    acc ^= combined.charCodeAt(i)
    acc = Math.imul(acc, 16777619)
  }
  return (acc >>> 0).toString(16).padStart(8, '0')
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

function loadUsers(): AuthUserRecord[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as AuthUserRecord[]) : []
  } catch {
    return []
  }
}

function saveUsers(users: AuthUserRecord[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function saveSession(session: AuthSession | null) {
  if (!session) {
    localStorage.removeItem(SESSION_KEY)
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  }
}

export function getActiveSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const session = JSON.parse(raw) as AuthSession
    if (!session?.userId || !session?.email) return null
    const users = loadUsers()
    const exists = users.some((u) => u.id === session.userId)
    return exists ? session : null
  } catch {
    return null
  }
}

export function getUserWorkspaceKeys(userId: string) {
  return {
    leadsKey: `lead-desk-csv-leads-v1:${userId}`,
    sourceKey: `lead-desk-csv-source-v1:${userId}`,
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function signUpUser(input: {
  name: string
  email: string
  password: string
}): Promise<AuthSession> {
  const name = input.name.trim()
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (name.length < 2) {
    throw new Error('Please enter your name (at least 2 characters).')
  }
  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid email address.')
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.')
  }

  const users = loadUsers()
  if (users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists. Please sign in.')
  }

  const salt = generateSalt()
  const passwordHash = await hashPassword(password, salt)
  const user: AuthUserRecord = {
    id: createId(),
    name,
    email,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  }

  saveUsers([...users, user])

  const session: AuthSession = {
    userId: user.id,
    name: user.name,
    email: user.email,
    signedInAt: new Date().toISOString(),
  }
  saveSession(session)
  return session
}

export async function signInUser(input: {
  email: string
  password: string
}): Promise<AuthSession> {
  const email = input.email.trim().toLowerCase()
  const password = input.password

  if (!EMAIL_REGEX.test(email)) {
    throw new Error('Please enter a valid email address.')
  }
  if (!password) {
    throw new Error('Please enter your password.')
  }

  const users = loadUsers()
  const matched = users.find((u) => u.email === email)
  if (!matched) {
    throw new Error('Invalid email or password.')
  }

  const candidateHash = await hashPassword(password, matched.salt)
  if (!constantTimeEqual(candidateHash, matched.passwordHash)) {
    throw new Error('Invalid email or password.')
  }

  const session: AuthSession = {
    userId: matched.id,
    name: matched.name,
    email: matched.email,
    signedInAt: new Date().toISOString(),
  }
  saveSession(session)
  return session
}

export function signOutUser() {
  saveSession(null)
}
