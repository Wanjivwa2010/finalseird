// Secure client-side patient profile & medical history cache
// Supports Web Crypto AES-256-GCM encryption (PBKDF2 key derivation from user passphrase/PIN)
// and user-scoped offline localStorage caching with pending-sync tracking.

import { sanitizePlainText, PBKDF2_HASH_ITERATIONS } from './security.js'

const CACHE_PREFIX = 'sentinel_secure_patient_profile_v1:'
const PBKDF2_ITERATIONS = PBKDF2_HASH_ITERATIONS

const ALLOWED_STATUSES = ['Stable', 'Monitoring', 'Active Treatment', 'Urgent Follow-up']
const ALLOWED_BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'Unknown']

export const CLINICAL_STATUS_OPTIONS = ALLOWED_STATUSES
export const BLOOD_GROUP_OPTIONS = ALLOWED_BLOOD_GROUPS

export function createDefaultPatientProfile(seed = {}) {
  return {
    fullName: sanitizePlainText(seed.fullName || '', 100),
    dateOfBirth: sanitizePlainText(seed.dateOfBirth || '', 20),
    bloodGroup: ALLOWED_BLOOD_GROUPS.includes(seed.bloodGroup) ? seed.bloodGroup : 'Unknown',
    clinicalStatus: ALLOWED_STATUSES.includes(seed.clinicalStatus) ? seed.clinicalStatus : 'Stable',
    primaryPhysician: sanitizePlainText(seed.primaryPhysician || '', 120),
    primaryFacility: sanitizePlainText(seed.primaryFacility || '', 140),
    emergencyContactName: sanitizePlainText(seed.emergencyContactName || '', 100),
    emergencyContactPhone: sanitizePlainText(seed.emergencyContactPhone || '', 40),
    allergies: Array.isArray(seed.allergies) ? seed.allergies : [],
    chronicConditions: Array.isArray(seed.chronicConditions) ? seed.chronicConditions : [],
    pastHistory: Array.isArray(seed.pastHistory) ? seed.pastHistory : [],
    medications: Array.isArray(seed.medications) ? seed.medications : [],
    clinicalNotes: sanitizePlainText(seed.clinicalNotes || '', 1500),
    updatedAt: seed.updatedAt || new Date().toISOString(),
  }
}

export function sanitizePatientProfile(raw) {
  if (!raw || typeof raw !== 'object') return createDefaultPatientProfile()
  const cleanText = (v, max = 140) =>
    typeof v === 'string' ? sanitizePlainText(v, max) : ''

  const allergies = Array.isArray(raw.allergies)
    ? raw.allergies.slice(0, 30).map((a) => ({
        id: cleanText(a?.id, 40) || `alg-${Math.random().toString(36).slice(2, 9)}`,
        substance: cleanText(a?.substance, 80),
        severity: ['Mild', 'Moderate', 'Severe'].includes(a?.severity) ? a.severity : 'Moderate',
        reaction: cleanText(a?.reaction, 120),
      })).filter((a) => a.substance)
    : []

  const chronicConditions = Array.isArray(raw.chronicConditions)
    ? raw.chronicConditions.slice(0, 30).map((c) => ({
        id: cleanText(c?.id, 40) || `cond-${Math.random().toString(36).slice(2, 9)}`,
        name: cleanText(c?.name, 100),
        diagnosedYear: cleanText(c?.diagnosedYear, 12),
        status: ['Controlled', 'Monitoring', 'Active'].includes(c?.status) ? c.status : 'Monitoring',
      })).filter((c) => c.name)
    : []

  const pastHistory = Array.isArray(raw.pastHistory)
    ? raw.pastHistory.slice(0, 40).map((h) => ({
        id: cleanText(h?.id, 40) || `hist-${Math.random().toString(36).slice(2, 9)}`,
        event: cleanText(h?.event, 120),
        year: cleanText(h?.year, 12),
        facility: cleanText(h?.facility, 100),
      })).filter((h) => h.event)
    : []

  const medications = Array.isArray(raw.medications)
    ? raw.medications.slice(0, 40).map((m) => ({
        id: cleanText(m?.id, 40) || `med-${Math.random().toString(36).slice(2, 9)}`,
        name: cleanText(m?.name, 100),
        dosage: cleanText(m?.dosage, 60),
        frequency: cleanText(m?.frequency, 60),
      })).filter((m) => m.name)
    : []

  return {
    fullName: cleanText(raw.fullName, 100),
    dateOfBirth: cleanText(raw.dateOfBirth, 20),
    bloodGroup: ALLOWED_BLOOD_GROUPS.includes(raw.bloodGroup) ? raw.bloodGroup : 'Unknown',
    clinicalStatus: ALLOWED_STATUSES.includes(raw.clinicalStatus) ? raw.clinicalStatus : 'Stable',
    primaryPhysician: cleanText(raw.primaryPhysician, 120),
    primaryFacility: cleanText(raw.primaryFacility, 140),
    emergencyContactName: cleanText(raw.emergencyContactName, 100),
    emergencyContactPhone: cleanText(raw.emergencyContactPhone, 40),
    allergies,
    chronicConditions,
    pastHistory,
    medications,
    clinicalNotes: cleanText(raw.clinicalNotes, 1500),
    updatedAt: cleanText(raw.updatedAt, 40) || new Date().toISOString(),
  }
}

function getScopedKey(userId) {
  const safeScope = String(userId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'guest'
  return `${CACHE_PREFIX}${safeScope}`
}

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

export function isWebCryptoAvailable() {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle)
}

async function deriveAesKey(passphrase, saltBytes, iterations = PBKDF2_ITERATIONS) {
  const enc = new TextEncoder()
  const baseKey = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

export async function encryptProfileWithPassphrase(profileData, passphrase) {
  if (!isWebCryptoAvailable()) {
    throw new Error('Web Crypto API is unavailable in this browser context.')
  }
  const clean = sanitizePatientProfile(profileData)
  const salt = window.crypto.getRandomValues(new Uint8Array(16))
  const iv = window.crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveAesKey(passphrase, salt, PBKDF2_ITERATIONS)
  const encoded = new TextEncoder().encode(JSON.stringify(clean))
  const encryptedBuf = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  )
  return {
    encrypted: true,
    cipher: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations: PBKDF2_ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuf)),
  }
}

export async function decryptProfileWithPassphrase(envelope, passphrase) {
  if (!isWebCryptoAvailable()) {
    throw new Error('Web Crypto API is unavailable in this browser context.')
  }
  if (!envelope?.encrypted || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
    throw new Error('Invalid encrypted cache envelope.')
  }
  const salt = base64ToBytes(envelope.salt)
  const iv = base64ToBytes(envelope.iv)
  const ciphertext = base64ToBytes(envelope.ciphertext)
  const iterations = Math.min(Math.max(Number(envelope.iterations) || 150000, 100000), 1000000)
  const key = await deriveAesKey(passphrase, salt, iterations)
  try {
    const decryptedBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    )
    const parsed = JSON.parse(new TextDecoder().decode(decryptedBuf))
    return sanitizePatientProfile(parsed)
  } catch {
    throw new Error('Incorrect passphrase or PIN. Unable to decrypt medical history cache.')
  }
}

export function readCachedEnvelope(userId) {
  try {
    const raw = localStorage.getItem(getScopedKey(userId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      ...parsed,
      bytes: raw.length,
    }
  } catch {
    return null
  }
}

export async function writeCachedProfile(userId, profileData, options = {}) {
  const { passphrase = '', pendingSync = false, lastSyncedAt = null } = options
  const clean = sanitizePatientProfile(profileData)
  const key = getScopedKey(userId)

  let payload
  if (passphrase && passphrase.trim().length >= 4 && isWebCryptoAvailable()) {
    const encPayload = await encryptProfileWithPassphrase(clean, passphrase.trim())
    payload = {
      version: 1,
      encrypted: true,
      cipher: encPayload.cipher,
      kdf: encPayload.kdf,
      iterations: encPayload.iterations,
      salt: encPayload.salt,
      iv: encPayload.iv,
      ciphertext: encPayload.ciphertext,
      clinicalStatusPreview: clean.clinicalStatus,
      pendingSync: Boolean(pendingSync),
      lastSyncedAt: lastSyncedAt || null,
      cachedAt: new Date().toISOString(),
    }
  } else {
    payload = {
      version: 1,
      encrypted: false,
      cipher: 'Device LocalStorage Cache',
      profile: clean,
      pendingSync: Boolean(pendingSync),
      lastSyncedAt: lastSyncedAt || null,
      cachedAt: new Date().toISOString(),
    }
  }

  const serialized = JSON.stringify(payload)
  localStorage.setItem(key, serialized)
  return {
    ...payload,
    bytes: serialized.length,
  }
}

export function clearCachedProfile(userId) {
  try {
    localStorage.removeItem(getScopedKey(userId))
  } catch {
    // ignore storage errors
  }
}
