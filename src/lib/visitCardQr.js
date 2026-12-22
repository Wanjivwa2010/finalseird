import { sanitizePlainText, stripPrototypeKeys } from './security.js'

const MAX_ENCODED_PARAM_LEN = 3800
const DEFAULT_EPI_TOTAL = 14

function toBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64')
  }
  let binary = ''
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function fromBase64(b64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'))
  }
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function encodeBase64UrlUtf8(text) {
  const bytes = new TextEncoder().encode(String(text || ''))
  return toBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeBase64UrlUtf8(encoded) {
  const raw = String(encoded || '').trim()
  if (!raw || !/^[A-Za-z0-9\-_]+$/.test(raw)) {
    throw new Error('Malformed base64url payload')
  }
  const padded = raw.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((raw.length + 3) % 4)
  const bytes = fromBase64(padded)
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

function sanitizeDateText(value) {
  const clean = sanitizePlainText(value, 24)
  if (!clean) return ''
  return clean
}

function sanitizeEntryList(list, maxItems, maxTitleLen = 48, maxSummaryLen = 96) {
  if (!Array.isArray(list)) return []
  return list
    .slice(0, maxItems)
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const title = sanitizePlainText(item.title ?? item.t ?? '', maxTitleLen)
      const summary = sanitizePlainText(item.summary ?? item.s ?? '', maxSummaryLen)
      const dateRaw = item.created_at ?? item.d ?? ''
      let dateLabel = ''
      if (dateRaw) {
        const parsed = new Date(dateRaw)
        dateLabel = Number.isNaN(parsed.getTime())
          ? sanitizeDateText(dateRaw)
          : parsed.toISOString().slice(0, 10)
      }
      if (!title && !summary) return null
      return {
        t: title || 'Entry',
        s: summary,
        ...(dateLabel ? { d: dateLabel } : {}),
      }
    })
    .filter(Boolean)
}

export function buildCompactVisitCardPayload({
  member = {},
  vitals = [],
  meds = [],
  triage = [],
  vaultCount = 0,
  epiTotal = DEFAULT_EPI_TOTAL,
  preparedDate = null,
} = {}) {
  const name = sanitizePlainText(member?.name || 'Patient', 64) || 'Patient'
  const relation = sanitizePlainText(member?.relation || 'Self', 32) || 'Self'
  const ageGroup = sanitizePlainText(member?.ageGroup || 'Adult (18–64)', 40) || 'Adult (18–64)'
  const bloodGroup = sanitizePlainText(member?.bloodGroup || 'Unknown', 16) || 'Unknown'
  const allergies = sanitizePlainText(member?.allergies || 'None recorded', 140) || 'None recorded'

  const vcRaw = Array.isArray(member?.under5Vaccines)
    ? member.under5Vaccines.length
    : Number(member?.vc ?? 0)
  const vc = Number.isFinite(vcRaw) ? Math.max(0, Math.min(99, Math.round(vcRaw))) : 0
  const vtRaw = Number(epiTotal)
  const vt = Number.isFinite(vtRaw) && vtRaw > 0 ? Math.min(99, Math.round(vtRaw)) : DEFAULT_EPI_TOTAL
  const qxRaw = Number(vaultCount)
  const qx = Number.isFinite(qxRaw) && qxRaw >= 0 ? Math.min(999, Math.round(qxRaw)) : 0

  const dt = sanitizePlainText(
    preparedDate || new Date().toISOString().slice(0, 10),
    20
  )

  return {
    v: 1,
    n: name,
    r: relation,
    a: ageGroup,
    b: bloodGroup,
    al: allergies,
    vc,
    vt,
    qx,
    dt,
    vi: sanitizeEntryList(vitals, 3, 48, 90),
    md: sanitizeEntryList(meds, 5, 48, 80),
    tr: sanitizeEntryList(triage, 3, 48, 90),
  }
}

export function normalizeDecodedVisitCard(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) {
    return null
  }
  const cleanObj = stripPrototypeKeys(rawObj)
  const name = sanitizePlainText(cleanObj.n || '', 64)
  if (!name) return null

  const vcNum = Number(cleanObj.vc ?? 0)
  const vtNum = Number(cleanObj.vt ?? DEFAULT_EPI_TOTAL)
  const qxNum = Number(cleanObj.qx ?? 0)

  return {
    v: 1,
    n: name,
    r: sanitizePlainText(cleanObj.r || 'Self', 32) || 'Self',
    a: sanitizePlainText(cleanObj.a || 'Adult (18–64)', 40) || 'Adult (18–64)',
    b: sanitizePlainText(cleanObj.b || 'Unknown', 16) || 'Unknown',
    al: sanitizePlainText(cleanObj.al || 'None recorded', 140) || 'None recorded',
    vc: Number.isFinite(vcNum) ? Math.max(0, Math.min(99, Math.round(vcNum))) : 0,
    vt: Number.isFinite(vtNum) && vtNum > 0 ? Math.min(99, Math.round(vtNum)) : DEFAULT_EPI_TOTAL,
    qx: Number.isFinite(qxNum) && qxNum >= 0 ? Math.min(999, Math.round(qxNum)) : 0,
    dt: sanitizePlainText(cleanObj.dt || new Date().toISOString().slice(0, 10), 20),
    vi: sanitizeEntryList(cleanObj.vi, 5, 48, 96),
    md: sanitizeEntryList(cleanObj.md, 6, 48, 96),
    tr: sanitizeEntryList(cleanObj.tr, 4, 48, 96),
  }
}

export function formatVisitCardPlainText(payload) {
  const card = payload && payload.n ? payload : buildCompactVisitCardPayload()
  const latestVital = card.vi?.[0]
  const medNames = (card.md || []).map((m) => m.t).filter(Boolean).join(', ')
  const lines = [
    'SENTINEL CLINIC CARD',
    `Name: ${card.n} (${card.r})`,
    `Age: ${card.a} | Blood: ${card.b}`,
    `Allergies: ${card.al}`,
    latestVital
      ? `Latest Vital: ${latestVital.t}${latestVital.s ? ` - ${latestVital.s}` : ''}`
      : 'Latest Vital: None',
    medNames ? `Meds: ${medNames}` : 'Meds: None listed',
  ]

  if (card.tr && card.tr.length > 0) {
    lines.push(`Recent Triage: ${card.tr[0].t}${card.tr[0].s ? ` - ${card.tr[0].s}` : ''}`)
  }

  lines.push(`Under-5 Vaccines: ${card.vc}/${card.vt}`)
  lines.push(`Date: ${card.dt}`)
  lines.push('Emergency (Zambia): 991 / 992 / 112')
  return lines.join('\n')
}

export function buildVisitCardWebUrl(payload, origin = '') {
  const baseOrigin =
    sanitizePlainText(origin, 180).replace(/\/+$/, '') ||
    (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '')

  // Keep encoded payload compact so QR density remains easy to scan on older clinic phones.
  let candidate = {
    ...payload,
    vi: (payload.vi || []).slice(0, 3),
    md: (payload.md || []).slice(0, 5),
    tr: (payload.tr || []).slice(0, 2),
  }
  let encoded = encodeBase64UrlUtf8(JSON.stringify(candidate))

  if (encoded.length > 1300) {
    candidate = {
      ...candidate,
      vi: candidate.vi.slice(0, 2),
      md: candidate.md.slice(0, 3),
      tr: candidate.tr.slice(0, 1),
    }
    encoded = encodeBase64UrlUtf8(JSON.stringify(candidate))
  }

  // Use URL fragment (#d=...) so clinical details remain client-side and out of server HTTP logs.
  const pathWithHash = `/visit-card#d=${encoded}`
  return baseOrigin ? `${baseOrigin}${pathWithHash}` : pathWithHash
}

export function decodeVisitCardFromUrl({ hash = '', search = '' } = {}) {
  let token = ''

  const rawHash = String(hash || '').replace(/^#/, '')
  if (rawHash) {
    const hashParams = new URLSearchParams(rawHash)
    token = hashParams.get('d') || ''
  }

  if (!token && search) {
    const rawSearch = String(search || '').replace(/^\?/, '')
    const searchParams = new URLSearchParams(rawSearch)
    token = searchParams.get('d') || ''
  }

  if (!token) {
    return { status: 'empty', data: null }
  }

  if (token.length > MAX_ENCODED_PARAM_LEN) {
    return {
      status: 'invalid',
      data: null,
      error: 'Visit card link exceeds the maximum safe size.',
    }
  }

  try {
    const jsonText = decodeBase64UrlUtf8(token)
    const parsed = JSON.parse(jsonText)
    const normalized = normalizeDecodedVisitCard(parsed)
    if (!normalized) {
      return {
        status: 'invalid',
        data: null,
        error: 'Visit card link is missing required patient details.',
      }
    }
    return { status: 'ok', data: normalized }
  } catch {
    return {
      status: 'invalid',
      data: null,
      error: 'This clinic visit link is incomplete or could not be decoded safely.',
    }
  }
}

export function resolveQrPayload({
  payload,
  isOnline = true,
  modePreference = 'auto',
  origin = '',
} = {}) {
  const safePayload = payload && payload.n ? payload : buildCompactVisitCardPayload()
  const plainText = formatVisitCardPlainText(safePayload)
  const webUrl = buildVisitCardWebUrl(safePayload, origin)

  let effectiveMode = 'text'
  if (modePreference === 'url') {
    effectiveMode = webUrl.startsWith('http') || webUrl.startsWith('/') ? 'url' : 'text'
  } else if (modePreference === 'text') {
    effectiveMode = 'text'
  } else {
    effectiveMode = isOnline ? 'url' : 'text'
  }

  return {
    effectiveMode,
    qrValue: effectiveMode === 'url' ? webUrl : plainText,
    plainText,
    webUrl,
    webPath: webUrl.replace(/^https?:\/\/[^/]+/, ''),
  }
}
