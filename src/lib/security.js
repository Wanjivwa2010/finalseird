// Core client-side security primitives:
// 1. Cryptographic PBKDF2-HMAC-SHA256 password hashing & constant-time verification
// 2. Strong password entropy validation
// 3. Script injection (XSS), unsafe URL scheme, and prototype pollution guards

export const PBKDF2_HASH_ITERATIONS = 310000

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  'password123!',
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty',
  'qwerty123',
  'admin123',
  'admin1234',
  'letmein',
  'welcome1',
  'welcome123',
  'sentinel123',
  'changeme',
  'iloveyou',
  'abc12345',
])

const SCRIPT_INJECTION_PATTERNS = [
  /<\s*script\b/i,
  /<\/\s*script\s*>/i,
  /<\s*iframe\b/i,
  /<\s*object\b/i,
  /<\s*embed\b/i,
  /<\s*svg\b[^>]*\bon\w+\s*=/i,
  /<\s*(?:img|body|input|details|video|audio)\b[^>]*\bon\w+\s*=/i,
  /\bon(?:error|load|unload|click|dblclick|mouseover|mouseenter|focus|blur|input|change|submit)\s*=/i,
  /\b(?:javascript|vbscript)\s*:/i,
  /data\s*:\s*text\/html/i,
  /expression\s*\(/i,
  /document\s*\.\s*(?:cookie|write|writeln|domain)/i,
  /window\s*\.\s*(?:location|eval)/i,
]

function bytesToBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function constantTimeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array) || a.length !== b.length) {
    return false
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

/**
 * Derives a salted PBKDF2-HMAC-SHA256 verifier ($pbkdf2-sha256$i=310000$<salt>$<hash>)
 * using the Web Crypto API. Used for cryptographic PIN/passphrase verifiers and integrity checks,
 * complementing Firebase Auth's server-side scrypt password hashing.
 */
export async function hashPasswordPBKDF2(secret, existingSalt = null, iterations = PBKDF2_HASH_ITERATIONS) {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this browser context.')
  }
  const normalized = String(secret || '')
  if (!normalized) {
    throw new Error('Cannot derive hash from an empty secret.')
  }

  const saltBytes =
    existingSalt instanceof Uint8Array
      ? existingSalt
      : typeof existingSalt === 'string' && existingSalt
      ? base64ToBytes(existingSalt)
      : window.crypto.getRandomValues(new Uint8Array(16))

  const enc = new TextEncoder()
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(normalized),
    'PBKDF2',
    false,
    ['deriveBits']
  )

  const bits = await window.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    256
  )

  const hashBytes = new Uint8Array(bits)
  return `$pbkdf2-sha256$i=${iterations}$${bytesToBase64(saltBytes)}$${bytesToBase64(hashBytes)}`
}

export async function verifyPasswordPBKDF2(secret, storedVerifier) {
  if (typeof storedVerifier !== 'string' || !storedVerifier.startsWith('$pbkdf2-sha256$')) {
    return false
  }
  const parts = storedVerifier.split('$')
  // ["", "pbkdf2-sha256", "i=310000", "<salt>", "<hash>"]
  if (parts.length !== 5) return false
  const iterMatch = /^i=(\d+)$/.exec(parts[2])
  if (!iterMatch) return false
  const iterations = Math.min(Math.max(Number(iterMatch[1]), 100000), 1000000)
  const saltBytes = base64ToBytes(parts[3])
  const expectedBytes = base64ToBytes(parts[4])

  const candidateVerifier = await hashPasswordPBKDF2(secret, saltBytes, iterations)
  const candidateParts = candidateVerifier.split('$')
  const candidateBytes = base64ToBytes(candidateParts[4])
  return constantTimeEqualBytes(candidateBytes, expectedBytes)
}

export function validatePasswordStrength(password, email = '') {
  const pw = String(password || '')
  const emailLocal = String(email || '').split('@')[0]?.trim().toLowerCase() || ''

  const checks = {
    length: pw.length >= 10 && pw.length <= 128,
    upper: /[A-Z]/.test(pw),
    lower: /[a-z]/.test(pw),
    number: /[0-9]/.test(pw),
    symbol: /[^A-Za-z0-9\s]/.test(pw),
    notCommon:
      !COMMON_WEAK_PASSWORDS.has(pw.toLowerCase()) &&
      !(emailLocal.length >= 3 && pw.toLowerCase().includes(emailLocal)),
  }

  const errors = []
  if (!checks.length) errors.push('Use at least 10 characters (max 128).')
  if (!checks.upper) errors.push('Include at least one uppercase letter (A–Z).')
  if (!checks.lower) errors.push('Include at least one lowercase letter (a–z).')
  if (!checks.number) errors.push('Include at least one number (0–9).')
  if (!checks.symbol) errors.push('Include at least one special character (e.g. !@#$%&*).')
  if (!checks.notCommon) {
    errors.push('Avoid common passwords or parts of your email address.')
  }

  const passedCount = Object.values(checks).filter(Boolean).length
  let score = 0
  if (pw.length > 0) {
    score = Math.max(1, passedCount - 1)
    if (passedCount === 6 && pw.length >= 14) score = 5
  }

  const labelMap = ['Empty', 'Very weak', 'Weak', 'Fair', 'Strong', 'Very strong']

  return {
    valid: errors.length === 0,
    score,
    label: labelMap[score] || 'Weak',
    checks,
    errors,
  }
}

export function containsScriptInjection(value) {
  if (typeof value !== 'string' || !value) return false
  return SCRIPT_INJECTION_PATTERNS.some((re) => re.test(value))
}

export function sanitizePlainText(value, maxLength = 500) {
  if (value === null || value === undefined) return ''
  let text = String(value)
    // Remove ASCII control characters except newline/tab
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    // Strip script/style/iframe blocks first
    .replace(/<\s*(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
    // Strip remaining HTML/XML tags
    .replace(/<[^>]*>/g, '')
    // Neutralize inline event handlers and dangerous URI schemes
    .replace(/\bon\w+\s*=/gi, '')
    .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .trim()

  if (maxLength > 0 && text.length > maxLength) {
    text = text.slice(0, maxLength)
  }
  return text
}

export function assertNoScriptInjection(fields) {
  if (!fields || typeof fields !== 'object') return
  for (const [key, val] of Object.entries(fields)) {
    if (typeof val === 'string' && containsScriptInjection(val)) {
      throw new Error(
        `Blocked unsafe script or HTML markup in "${key}". Please enter plain text only.`
      )
    }
    if (Array.isArray(val)) {
      for (const item of val) {
        if (typeof item === 'string' && containsScriptInjection(item)) {
          throw new Error(
            `Blocked unsafe script or HTML markup in "${key}". Please enter plain text only.`
          )
        }
        if (item && typeof item === 'object') {
          assertNoScriptInjection(item)
        }
      }
    }
  }
}

export function sanitizeSafeUrl(url) {
  if (typeof url !== 'string') return '#'
  const trimmed = url.trim()
  if (!trimmed || containsScriptInjection(trimmed)) return '#'
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return '#'
  }
  return '#'
}

export function sanitizeImageDataUrl(url) {
  if (typeof url !== 'string') return ''
  const trimmed = url.trim()
  if (!trimmed || containsScriptInjection(trimmed)) return ''
  if (/^data:image\/(?:png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/i.test(trimmed)) {
    return trimmed
  }
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..')) {
    return trimmed
  }
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
  } catch {
    return ''
  }
  return ''
}

export function stripPrototypeKeys(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripPrototypeKeys(item))
  }
  if (value && typeof value === 'object') {
    const clean = {}
    for (const [k, v] of Object.entries(value)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      clean[k] = stripPrototypeKeys(v)
    }
    return clean
  }
  return value
}
