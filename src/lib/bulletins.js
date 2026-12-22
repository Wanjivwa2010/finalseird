import { assertNoScriptInjection, sanitizePlainText } from './security.js'

export const BULLETIN_POST_TYPES = ['outbreak_announcement', 'health_article']

export const BULLETIN_SEVERITIES = ['info', 'advisory', 'watch', 'urgent', 'emergency']

export const ZAMBIA_PROVINCE_OPTIONS = [
  'All Provinces',
  'Central',
  'Copperbelt',
  'Eastern',
  'Luapula',
  'Lusaka',
  'Muchinga',
  'Northern',
  'North-Western',
  'Southern',
  'Western',
]

export const HEALTH_ARTICLE_CATEGORIES = [
  'Malaria & Vector Control',
  'Cholera & Clean Water',
  'Maternal & Under-5 Health',
  'Vaccination & EPI',
  'Nutrition & Hydration',
  'Respiratory Health',
  'General Clinical Guidance',
]

export const OUTBREAK_DISEASE_CATEGORIES = [
  'Cholera',
  'Malaria Surge',
  'Measles',
  'Mpox',
  'Influenza / COVID-19',
  'Typhoid Fever',
  'Anthrax',
  'Public Health Advisory',
]

export const SEVERITY_META = {
  emergency: {
    label: 'Emergency Alert',
    rank: 5,
    toneClass: 'text-[var(--danger)]',
    surfaceClass: 'bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.28)]',
  },
  urgent: {
    label: 'Urgent Outbreak',
    rank: 4,
    toneClass: 'text-[var(--danger)]',
    surfaceClass: 'bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.24)]',
  },
  watch: {
    label: 'Health Watch',
    rank: 3,
    toneClass: 'text-[var(--warning)]',
    surfaceClass: 'bg-[var(--warning-soft)] border-[rgba(var(--warning-rgb),0.26)]',
  },
  advisory: {
    label: 'Advisory',
    rank: 2,
    toneClass: 'text-[var(--accent-text)]',
    surfaceClass: 'bg-[var(--surface-muted)] border-[var(--border)]',
  },
  info: {
    label: 'Health Article',
    rank: 1,
    toneClass: 'text-[var(--accent-text)]',
    surfaceClass: 'bg-[var(--surface)] border-[var(--border)]',
  },
}

const BULLETINS_CACHE_KEY = 'sentinel_health_bulletins_cache_v1'
const ALLOWED_AUTHOR_ROLES = ['individual', 'health_official', 'ngo', 'researcher', 'clinical_staff', 'admin']

export function buildBulletinDocument(input = {}, author = {}) {
  assertNoScriptInjection({
    title: input.title,
    summary: input.summary,
    body: input.body,
    category: input.category,
    province: input.province,
    district: input.district,
    action_guidance: input.action_guidance,
    organization_name: input.organization_name,
  })

  const postType = BULLETIN_POST_TYPES.includes(input.post_type)
    ? input.post_type
    : 'outbreak_announcement'

  const title = sanitizePlainText(input.title || '', 180)
  const summary = sanitizePlainText(input.summary || '', 360)
  const body = sanitizePlainText(input.body || '', 6000)
  const category = sanitizePlainText(input.category || '', 80) || (
    postType === 'outbreak_announcement' ? 'Public Health Advisory' : 'General Clinical Guidance'
  )
  const province = sanitizePlainText(input.province || 'All Provinces', 80) || 'All Provinces'
  const district = sanitizePlainText(input.district || '', 100)
  const actionGuidance = sanitizePlainText(input.action_guidance || '', 600)
  const organizationName = sanitizePlainText(
    input.organization_name || author.organization || 'Verified Health Institution',
    160
  )

  if (title.length < 3) {
    throw new Error('Title must be at least 3 characters.')
  }
  if (summary.length < 3) {
    throw new Error('Short summary must be at least 3 characters.')
  }
  if (body.length < 10) {
    throw new Error('Full announcement or article text must be at least 10 characters.')
  }
  if (!organizationName) {
    throw new Error('Please specify your health institution or facility name.')
  }

  let severity = BULLETIN_SEVERITIES.includes(input.severity) ? input.severity : null
  if (!severity) {
    severity = postType === 'outbreak_announcement' ? 'watch' : 'info'
  }

  const authorUid = sanitizePlainText(author.uid || '', 128)
  if (!authorUid) {
    throw new Error('Authenticated institutional account required.')
  }

  const authorName = sanitizePlainText(author.name || 'Institutional Officer', 120) || 'Institutional Officer'
  const rawRole = sanitizePlainText(author.role || 'health_official', 40)
  const authorRole = ALLOWED_AUTHOR_ROLES.includes(rawRole) ? rawRole : 'health_official'
  const status = input.status === 'archived' ? 'archived' : 'published'
  const now = new Date().toISOString()

  return {
    post_type: postType,
    title,
    summary,
    body,
    category,
    severity,
    province,
    district,
    action_guidance: actionGuidance,
    organization_name: organizationName,
    author_uid: authorUid,
    author_name: authorName,
    author_role: authorRole,
    status,
    created_at: now,
    updated_at: now,
  }
}

export function buildBulletinUpdateFields(input = {}) {
  assertNoScriptInjection({
    title: input.title,
    summary: input.summary,
    body: input.body,
    category: input.category,
    province: input.province,
    district: input.district,
    action_guidance: input.action_guidance,
    organization_name: input.organization_name,
  })

  const updates = {
    updated_at: new Date().toISOString(),
  }

  if (input.post_type && BULLETIN_POST_TYPES.includes(input.post_type)) {
    updates.post_type = input.post_type
  }
  if (typeof input.title === 'string') {
    const t = sanitizePlainText(input.title, 180)
    if (t.length < 3) throw new Error('Title must be at least 3 characters.')
    updates.title = t
  }
  if (typeof input.summary === 'string') {
    const s = sanitizePlainText(input.summary, 360)
    if (s.length < 3) throw new Error('Short summary must be at least 3 characters.')
    updates.summary = s
  }
  if (typeof input.body === 'string') {
    const b = sanitizePlainText(input.body, 6000)
    if (b.length < 10) throw new Error('Article text must be at least 10 characters.')
    updates.body = b
  }
  if (typeof input.category === 'string') {
    const c = sanitizePlainText(input.category, 80)
    if (c) updates.category = c
  }
  if (input.severity && BULLETIN_SEVERITIES.includes(input.severity)) {
    updates.severity = input.severity
  }
  if (typeof input.province === 'string') {
    updates.province = sanitizePlainText(input.province, 80) || 'All Provinces'
  }
  if (typeof input.district === 'string') {
    updates.district = sanitizePlainText(input.district, 100)
  }
  if (typeof input.action_guidance === 'string') {
    updates.action_guidance = sanitizePlainText(input.action_guidance, 600)
  }
  if (typeof input.organization_name === 'string') {
    const o = sanitizePlainText(input.organization_name, 160)
    if (!o) throw new Error('Organization name is required.')
    updates.organization_name = o
  }
  if (input.status === 'published' || input.status === 'archived') {
    updates.status = input.status
  }

  return updates
}

export function sortBulletins(items = []) {
  return [...items].sort((a, b) => {
    const dateA = new Date(a?.created_at || 0).getTime()
    const dateB = new Date(b?.created_at || 0).getTime()
    return dateB - dateA
  })
}

export function filterBulletins(items = [], { type = 'all', province = 'All Provinces', search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase()
  return sortBulletins(items).filter((item) => {
    if (!item || item.status === 'archived') return false
    if (type !== 'all' && item.post_type !== type) return false
    if (
      province &&
      province !== 'All Provinces' &&
      item.province &&
      item.province !== 'All Provinces' &&
      item.province.toLowerCase() !== province.toLowerCase()
    ) {
      return false
    }
    if (q) {
      const hay = [
        item.title,
        item.summary,
        item.category,
        item.province,
        item.district,
        item.organization_name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function cacheBulletinsLocally(items = []) {
  if (typeof localStorage === 'undefined') return
  try {
    const clean = Array.isArray(items) ? items.slice(0, 60) : []
    localStorage.setItem(BULLETINS_CACHE_KEY, JSON.stringify(clean))
  } catch {
    // ignore storage quota failures
  }
}

export function getCachedBulletinsLocally() {
  if (typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(BULLETINS_CACHE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? sortBulletins(parsed) : []
  } catch {
    return []
  }
}
