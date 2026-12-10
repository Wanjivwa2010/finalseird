// Offline-first local stores scoped strictly to authenticated accounts for personal data
// (Family & Under-5 profiles, Prescription Vault, Medication Reminders, Callback Requests),
// plus read-only cache for admin-approved facility updates and District Outbreak Reports.

import { sanitizePlainText, sanitizeImageDataUrl } from './security.js'

const KEYS = {
  FAMILY: 'sentinel_family_profiles_v1',
  VAULT: 'sentinel_prescription_vault_v1',
  REMINDERS: 'sentinel_reminders_v1',
  OUTBREAK_REPORTS: 'sentinel_institutional_outbreak_reports_v1',
  FACILITY_UPDATES: 'sentinel_approved_facility_updates_v1',
  CALLBACKS: 'sentinel_callback_requests_v1',
}

function scopedKey(base, userId) {
  if (!userId) return null
  return `${base}:${String(userId).replace(/[^a-zA-Z0-9_-]/g, '_')}`
}

function readJson(key, fallback) {
  if (!key) return fallback
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key, value) {
  if (!key) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore quota errors
  }
}

// 1. FAMILY & UNDER-5 PROFILES (Account-only)
export const EPI_UNDER5_SCHEDULE = [
  { id: 'bcg', label: 'BCG (Birth TB)', dueAge: 'At birth' },
  { id: 'opv0', label: 'OPV 0 (Polio birth)', dueAge: 'At birth' },
  { id: 'penta1', label: 'Pentavalent 1 + PCV 1 + Rota 1', dueAge: '6 weeks' },
  { id: 'penta2', label: 'Pentavalent 2 + PCV 2 + Rota 2', dueAge: '10 weeks' },
  { id: 'penta3', label: 'Pentavalent 3 + PCV 3 + IPV', dueAge: '14 weeks' },
  { id: 'mr1', label: 'Measles-Rubella (MR 1) + Vitamin A', dueAge: '9 months' },
  { id: 'mr2', label: 'Measles-Rubella (MR 2)', dueAge: '18 months' },
]

export function getFamilyProfiles(userId = null) {
  if (!userId) return []
  const key = scopedKey(KEYS.FAMILY, userId)
  const saved = readJson(key, null)
  if (saved && Array.isArray(saved) && saved.length > 0) return saved
  const defaults = [
    {
      id: 'self',
      name: 'Primary Member',
      relation: 'Self',
      ageGroup: 'Adult (18–64)',
      dob: '',
      bloodGroup: 'O+',
      allergies: 'None recorded',
      under5Vaccines: [],
      growthLogs: [],
    },
  ]
  writeJson(key, defaults)
  return defaults
}

export function saveFamilyMember(userId, member) {
  if (!userId) return []
  const key = scopedKey(KEYS.FAMILY, userId)
  const list = getFamilyProfiles(userId)
  const idx = list.findIndex((m) => m.id === member.id)
  const entry = {
    id: member.id || `fam-${Date.now()}`,
    name: sanitizePlainText(member.name || 'Family Member', 100) || 'Family Member',
    relation: sanitizePlainText(member.relation || 'Child', 60),
    ageGroup: sanitizePlainText(member.ageGroup || 'Infant / Toddler (0–4 yrs)', 60),
    dob: sanitizePlainText(member.dob || '', 20),
    bloodGroup: sanitizePlainText(member.bloodGroup || 'Unknown', 16),
    allergies: sanitizePlainText(member.allergies || 'None recorded', 240) || 'None recorded',
    under5Vaccines: member.under5Vaccines || [],
    growthLogs: member.growthLogs || [],
    updatedAt: new Date().toISOString(),
  }
  const next = idx >= 0 ? list.map((m, i) => (i === idx ? entry : m)) : [...list, entry]
  writeJson(key, next)
  return next
}

export function toggleMemberVaccine(userId, memberId, vaccineId) {
  if (!userId) return []
  const key = scopedKey(KEYS.FAMILY, userId)
  const list = getFamilyProfiles(userId)
  const next = list.map((m) => {
    if (m.id !== memberId) return m
    const current = m.under5Vaccines || []
    const updated = current.includes(vaccineId)
      ? current.filter((v) => v !== vaccineId)
      : [...current, vaccineId]
    return { ...m, under5Vaccines: updated, updatedAt: new Date().toISOString() }
  })
  writeJson(key, next)
  return next
}

export function addMemberGrowthEntry(userId, memberId, { ageMonths, weightKg, heightCm }) {
  if (!userId) return []
  const key = scopedKey(KEYS.FAMILY, userId)
  const list = getFamilyProfiles(userId)
  const next = list.map((m) => {
    if (m.id !== memberId) return m
    const entry = {
      id: `g-${Date.now()}`,
      ageMonths: Number(ageMonths) || 0,
      weightKg: Number(weightKg) || 0,
      heightCm: Number(heightCm) || 0,
      date: new Date().toLocaleDateString(),
    }
    return { ...m, growthLogs: [entry, ...(m.growthLogs || [])].slice(0, 20) }
  })
  writeJson(key, next)
  return next
}

export function deleteFamilyMember(userId, memberId) {
  if (!userId) return []
  if (memberId === 'self') return getFamilyProfiles(userId)
  const key = scopedKey(KEYS.FAMILY, userId)
  const next = getFamilyProfiles(userId).filter((m) => m.id !== memberId)
  writeJson(key, next)
  return next
}

// 2. PRESCRIPTION & LAB VAULT (Account-only offline compressed image + metadata vault)
export function getVaultItems(userId = null) {
  if (!userId) return []
  return readJson(scopedKey(KEYS.VAULT, userId), [])
}

export function addVaultItem(userId, item) {
  if (!userId) return []
  const key = scopedKey(KEYS.VAULT, userId)
  const current = getVaultItems(userId)
  const entry = {
    id: `vault-${Date.now()}`,
    memberId: sanitizePlainText(item.memberId || 'self', 60),
    memberName: sanitizePlainText(item.memberName || 'Primary Member', 100),
    title: sanitizePlainText(item.title || 'Clinical document', 140) || 'Clinical document',
    category: sanitizePlainText(item.category || 'Prescription', 60),
    facility: sanitizePlainText(item.facility || '', 140),
    notes: sanitizePlainText(item.notes || '', 500),
    imageDataUrl: sanitizeImageDataUrl(item.imageDataUrl || ''),
    createdAt: new Date().toISOString(),
  }
  const next = [entry, ...current].slice(0, 30)
  writeJson(key, next)
  return next
}

export function deleteVaultItem(userId, id) {
  if (!userId) return []
  const key = scopedKey(KEYS.VAULT, userId)
  const next = getVaultItems(userId).filter((v) => v.id !== id)
  writeJson(key, next)
  return next
}

export function compressImageFile(file, maxWidth = 960, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read file.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Invalid image file.'))
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

// 3. MEDICATION & CLINIC REMINDERS (Account-only)
export function getReminders(userId = null) {
  if (!userId) return []
  return readJson(scopedKey(KEYS.REMINDERS, userId), [])
}

export function addReminder(userId, rem) {
  if (!userId) return []
  const key = scopedKey(KEYS.REMINDERS, userId)
  const entry = {
    id: `rem-${Date.now()}`,
    title: rem.title?.trim() || 'Medication reminder',
    time: rem.time || '08:00',
    memberName: rem.memberName || 'Primary Member',
    channel: rem.channel || 'Browser notification',
    active: true,
  }
  const next = [entry, ...getReminders(userId)]
  writeJson(key, next)
  return next
}

export function toggleReminder(userId, id) {
  if (!userId) return []
  const key = scopedKey(KEYS.REMINDERS, userId)
  const next = getReminders(userId).map((r) => (r.id === id ? { ...r, active: !r.active } : r))
  writeJson(key, next)
  return next
}

export function deleteReminder(userId, id) {
  if (!userId) return []
  const key = scopedKey(KEYS.REMINDERS, userId)
  const next = getReminders(userId).filter((r) => r.id !== id)
  writeJson(key, next)
  return next
}

export async function triggerBrowserReminder(title, body) {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, reason: 'Notifications not supported in this browser.' }
  }
  let perm = Notification.permission
  if (perm === 'default') {
    perm = await Notification.requestPermission()
  }
  if (perm === 'granted') {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    })
    return { ok: true }
  }
  return { ok: false, reason: 'Browser notification permission denied.' }
}

// 4. ADMIN-APPROVED FACILITY VERIFICATION CACHE & ACCOUNT-ONLY CALLBACK REQUESTS
export function getFacilityVerifications() {
  return readJson(KEYS.FACILITY_UPDATES, {})
}

export function cacheApprovedFacilityVerifications(approvedList = []) {
  const map = {}
  for (const item of approvedList) {
    if (item.status !== 'approved' || !item.facility_id) continue
    const existing = map[item.facility_id]
    if (!existing || new Date(item.reviewed_at || 0) >= new Date(existing.verifiedAt || 0)) {
      map[item.facility_id] = {
        ...(item.phone ? { phone: item.phone } : {}),
        ...(item.hours ? { hours: item.hours } : {}),
        ...(item.beds ? { beds: item.beds } : {}),
        emergency24h: Boolean(item.emergency24h),
        verifiedBy: `${item.staff_role}${item.organization ? ` · ${item.organization}` : ''}`,
        verifiedBadge: true,
        verifiedAt: item.reviewed_at || item.created_at,
      }
    }
  }
  writeJson(KEYS.FACILITY_UPDATES, map)
  return map
}

export function getCallbackRequests(userId = null) {
  if (!userId) return []
  return readJson(scopedKey(KEYS.CALLBACKS, userId), [])
}

export function addCallbackRequest(userId, req) {
  if (!userId) return []
  const key = scopedKey(KEYS.CALLBACKS, userId)
  const entry = {
    id: `cb-${Date.now()}`,
    facilityId: req.facilityId,
    facilityName: req.facilityName,
    patientName: req.patientName?.trim(),
    phone: req.phone?.trim(),
    preferredWindow: req.preferredWindow || 'Today (Morning)',
    reason: req.reason?.trim() || 'General consultation',
    status: 'Queued for clinic callback',
    createdAt: new Date().toISOString(),
  }
  const next = [entry, ...getCallbackRequests(userId)].slice(0, 25)
  writeJson(key, next)
  return next
}

export const PARTNER_CARE_LISTINGS = [
  {
    id: 'partner-pharmacy-lsk',
    category: 'Verified Pharmacy Partner',
    name: 'Makeni & Cairo Road Care Pharmacy',
    city: 'Lusaka',
    offer: 'WHO ORS packets, malaria RDTs, blood pressure cuffs & pharmacist interaction screening',
    hours: '07:30 – 21:00 Daily',
    momoAccepted: 'MTN / Airtel Money accepted',
  },
  {
    id: 'partner-telehealth-zm',
    category: 'Verified Telehealth Clinic',
    name: 'Copperbelt Tele-Clinician Desk',
    city: 'Ndola & Kitwe',
    offer: 'Same-day video or voice doctor follow-up voucher after AI triage (150 ZMW)',
    hours: '08:00 – 20:00 Mon–Sat',
    momoAccepted: 'Mobile Money voucher ready',
  },
]

// 5. ADMIN-ISOLATED INSTITUTIONAL OUTBREAK FIELD INCIDENT REPORTS
export function getOutbreakReports(adminUid = null, isAdmin = false) {
  if (!adminUid || !isAdmin) return []
  const key = scopedKey(KEYS.OUTBREAK_REPORTS, adminUid)
  const saved = readJson(key, null)
  if (saved && Array.isArray(saved)) return saved
  const seed = [
    {
      id: 'rep-seed-1',
      district: 'Lusaka',
      province: 'Lusaka',
      facilityName: 'Kanyama Level 1 Hospital',
      disease: 'Cholera',
      suspectedCases: 18,
      hospitalized: 7,
      deaths: 0,
      severity: 'Elevated',
      notes: 'ORS oral rehydration corners expanded; borehole water chlorination started.',
      reportedAt: new Date(Date.now() - 86400000).toISOString(),
    },
    {
      id: 'rep-seed-2',
      district: 'Ndola',
      province: 'Copperbelt',
      facilityName: 'Ndola Teaching Hospital',
      disease: 'Malaria',
      suspectedCases: 42,
      hospitalized: 9,
      deaths: 1,
      severity: 'Moderate',
      notes: 'Post-rain seasonal RDT positivity rise across peri-urban clinics.',
      reportedAt: new Date(Date.now() - 172800000).toISOString(),
    },
  ]
  writeJson(key, seed)
  return seed
}

export function addOutbreakReport(adminUid, report, isAdmin = false) {
  if (!adminUid || !isAdmin) return []
  const key = scopedKey(KEYS.OUTBREAK_REPORTS, adminUid)
  const entry = {
    id: `rep-${Date.now()}`,
    district: report.district?.trim() || 'Lusaka',
    province: report.province || 'Lusaka',
    facilityName: report.facilityName?.trim() || 'District Health Office',
    disease: report.disease || 'Cholera',
    suspectedCases: Number(report.suspectedCases) || 1,
    hospitalized: Number(report.hospitalized) || 0,
    deaths: Number(report.deaths) || 0,
    severity: report.severity || 'Moderate',
    notes: report.notes?.trim() || '',
    reportedAt: new Date().toISOString(),
  }
  const next = [entry, ...getOutbreakReports(adminUid, isAdmin)]
  writeJson(key, next)
  return next
}

export function deleteOutbreakReport(adminUid, id, isAdmin = false) {
  if (!adminUid || !isAdmin) return []
  const key = scopedKey(KEYS.OUTBREAK_REPORTS, adminUid)
  const next = getOutbreakReports(adminUid, isAdmin).filter((r) => r.id !== id)
  writeJson(key, next)
  return next
}

export function purgeAllUserOfflineStores(userId) {
  if (!userId || typeof localStorage === 'undefined') return
  const scopedBases = [
    KEYS.FAMILY,
    KEYS.VAULT,
    KEYS.REMINDERS,
    KEYS.CALLBACKS,
    KEYS.OUTBREAK_REPORTS,
  ]
  for (const base of scopedBases) {
    try {
      const k = scopedKey(base, userId)
      if (k) localStorage.removeItem(k)
    } catch {
      // ignore storage errors
    }
  }
  const extraKeys = [
    `sentinel_local_doctor_history_v1_${userId}`,
    `sentinel_local_chat_v1_standard_${userId}`,
    `sentinel_local_chat_v1_institutional_${userId}`,
  ]
  for (const k of extraKeys) {
    try {
      localStorage.removeItem(k)
    } catch {
      // ignore storage errors
    }
  }
}
