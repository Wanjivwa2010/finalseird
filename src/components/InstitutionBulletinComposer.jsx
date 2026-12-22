import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  Send,
  Archive,
  RotateCcw,
  Trash2,
  CheckCircle,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import {
  HEALTH_ARTICLE_CATEGORIES,
  OUTBREAK_DISEASE_CATEGORIES,
  SEVERITY_META,
  ZAMBIA_PROVINCE_OPTIONS,
} from '../lib/bulletins.js'
import {
  deleteHealthBulletin,
  getInstitutionalHealthBulletins,
  publishHealthBulletin,
  updateHealthBulletin,
} from '../lib/firestoreDb.js'

export function InstitutionBulletinComposer({ onPublished }) {
  const { user, profile, isAdmin, canPublishBulletins } = useAuth()
  const [postType, setPostType] = useState('outbreak_announcement')
  const [title, setTitle] = useState('')
  const [organizationName, setOrganizationName] = useState(
    profile?.organization || 'Zambia Health Institution'
  )
  const [category, setCategory] = useState(OUTBREAK_DISEASE_CATEGORIES[0])
  const [severity, setSeverity] = useState('watch')
  const [province, setProvince] = useState(profile?.province || 'Lusaka')
  const [district, setDistrict] = useState(profile?.district || '')
  const [summary, setSummary] = useState('')
  const [actionGuidance, setActionGuidance] = useState('')
  const [body, setBody] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  const [items, setItems] = useState([])
  const [loadingItems, setLoadingItems] = useState(true)

  useEffect(() => {
    if (profile?.organization) {
      setOrganizationName(profile.organization)
    }
    if (profile?.province) {
      setProvince(profile.province)
    }
    if (profile?.district) {
      setDistrict(profile.district)
    }
  }, [profile?.organization, profile?.province, profile?.district])

  const loadBulletins = async () => {
    if (!canPublishBulletins) {
      setItems([])
      setLoadingItems(false)
      return
    }
    setLoadingItems(true)
    try {
      const list = await getInstitutionalHealthBulletins(100)
      setItems(Array.isArray(list) ? list : [])
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load published bulletins.')
    } finally {
      setLoadingItems(false)
    }
  }

  useEffect(() => {
    loadBulletins()
  }, [canPublishBulletins, user?.uid])

  const handlePostTypeChange = (nextType) => {
    setPostType(nextType)
    if (nextType === 'outbreak_announcement') {
      setCategory(OUTBREAK_DISEASE_CATEGORIES[0])
      setSeverity('watch')
    } else {
      setCategory(HEALTH_ARTICLE_CATEGORIES[0])
      setSeverity('info')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!canPublishBulletins) {
      setErrorMsg('Verified health institution credentials are required to publish.')
      return
    }
    setErrorMsg('')
    setStatusMsg('')
    setSubmitting(true)
    try {
      const created = await publishHealthBulletin(user, profile, {
        post_type: postType,
        title,
        summary,
        body,
        category,
        severity: postType === 'health_article' ? 'info' : severity,
        province,
        district,
        action_guidance: actionGuidance,
        organization_name: organizationName,
        status: 'published',
      })
      setItems((prev) => [created, ...prev])
      setTitle('')
      setSummary('')
      setActionGuidance('')
      setBody('')
      setStatusMsg(
        postType === 'outbreak_announcement'
          ? 'Outbreak announcement published and now visible to individual accounts.'
          : 'Health article published and now visible to individual accounts.'
      )
      onPublished?.(created)
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to publish bulletin.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleArchive = async (item) => {
    const nextStatus = item.status === 'archived' ? 'published' : 'archived'
    setErrorMsg('')
    try {
      const updated = await updateHealthBulletin(item.id, { status: nextStatus })
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, ...updated } : row))
      )
      setStatusMsg(
        nextStatus === 'published'
          ? `"${item.title}" restored to public feed.`
          : `"${item.title}" archived from public feed.`
      )
    } catch (err) {
      setErrorMsg(err?.message || 'Could not update status.')
    }
  }

  const handleDelete = async (item) => {
    setErrorMsg('')
    try {
      await deleteHealthBulletin(item.id)
      setItems((prev) => prev.filter((row) => row.id !== item.id))
      setStatusMsg(`Deleted "${item.title}".`)
    } catch (err) {
      setErrorMsg(err?.message || 'Could not delete item.')
    }
  }

  const categoryChoices =
    postType === 'outbreak_announcement'
      ? OUTBREAK_DISEASE_CATEGORIES
      : HEALTH_ARTICLE_CATEGORIES

  if (!canPublishBulletins) return null

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 health-card p-6 space-y-4 bg-[var(--surface)]"
        aria-labelledby="composer-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <h2 id="composer-heading" className="font-display font-normal text-xl text-[var(--text)]">
            Publish Public Health Update
          </h2>
          <Link
            to="/bulletins"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] hover:underline min-h-[36px]"
          >
            <span>View public feed</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="field-label">Publication Type</legend>
          <div
            role="radiogroup"
            aria-label="Choose announcement or health article"
            className="grid grid-cols-2 gap-2"
          >
            <button
              type="button"
              role="radio"
              aria-checked={postType === 'outbreak_announcement'}
              onClick={() => handlePostTypeChange('outbreak_announcement')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-2 transition-colors ${
                postType === 'outbreak_announcement'
                  ? 'bg-[#1F3D2B] text-[#EDE6DB] border-[#1F3D2B] dark:bg-[var(--accent)] dark:text-[#132319] dark:border-[var(--accent)]'
                  : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Outbreak Alert</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={postType === 'health_article'}
              onClick={() => handlePostTypeChange('health_article')}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-2 transition-colors ${
                postType === 'health_article'
                  ? 'bg-[#1F3D2B] text-[#EDE6DB] border-[#1F3D2B] dark:bg-[var(--accent)] dark:text-[#132319] dark:border-[var(--accent)]'
                  : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Health Article</span>
            </button>
          </div>
        </fieldset>

        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-lg bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.28)] text-xs text-[var(--text)] flex items-center gap-2"
          >
            <CheckCircle className="w-4 h-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] text-xs text-[var(--danger)]"
          >
            {errorMsg}
          </div>
        )}

        <div>
          <label className="field-label" htmlFor="bulletin-title">
            Headline
          </label>
          <input
            id="bulletin-title"
            required
            minLength={3}
            maxLength={180}
            className="field-input text-xs"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              postType === 'outbreak_announcement'
                ? 'e.g. Lusaka District Cholera ORS Point Expansion'
                : 'e.g. Recognizing Early Severe Malaria Symptoms in Children'
            }
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="field-label" htmlFor="bulletin-org">
              Health institution / facility
            </label>
            <input
              id="bulletin-org"
              required
              maxLength={160}
              className="field-input text-xs"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder="e.g. Lusaka Provincial Health Office"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="bulletin-category">
              {postType === 'outbreak_announcement' ? 'Disease / Event' : 'Health Topic'}
            </label>
            <select
              id="bulletin-category"
              className="field-input text-xs"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categoryChoices.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <div>
            <label className="field-label" htmlFor="bulletin-province">
              Province
            </label>
            <select
              id="bulletin-province"
              className="field-input text-xs"
              value={province}
              onChange={(e) => setProvince(e.target.value)}
            >
              {ZAMBIA_PROVINCE_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="bulletin-district">
              District (optional)
            </label>
            <input
              id="bulletin-district"
              maxLength={100}
              className="field-input text-xs"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="e.g. Kitwe / All"
            />
          </div>

          {postType === 'outbreak_announcement' && (
            <div>
              <label className="field-label" htmlFor="bulletin-severity">
                Alert level
              </label>
              <select
                id="bulletin-severity"
                className="field-input text-xs"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
              >
                <option value="advisory">Advisory</option>
                <option value="watch">Health Watch</option>
                <option value="urgent">Urgent Outbreak</option>
                <option value="emergency">Emergency Alert</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="field-label" htmlFor="bulletin-summary">
            Short summary (shown in alert feed)
          </label>
          <input
            id="bulletin-summary"
            required
            minLength={3}
            maxLength={360}
            className="field-input text-xs"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One or two concise sentences for fast scanning by families and clinics."
          />
        </div>

        <div>
          <label className="field-label" htmlFor="bulletin-guidance">
            Recommended public action (optional)
          </label>
          <input
            id="bulletin-guidance"
            maxLength={600}
            className="field-input text-xs"
            value={actionGuidance}
            onChange={(e) => setActionGuidance(e.target.value)}
            placeholder="e.g. Boil drinking water, use treated nets, and visit clinic promptly for fever."
          />
        </div>

        <div>
          <label className="field-label" htmlFor="bulletin-body">
            {postType === 'outbreak_announcement' ? 'Full outbreak bulletin' : 'Full health article'}
          </label>
          <textarea
            id="bulletin-body"
            required
            minLength={10}
            maxLength={6000}
            rows={6}
            className="field-input text-xs leading-relaxed"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Provide verified symptoms, prevention guidance, vaccination clinic hours, or district updates."
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full !min-h-[44px] text-xs justify-center"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>
            {submitting
              ? 'Publishing…'
              : postType === 'outbreak_announcement'
              ? 'Publish Outbreak Announcement'
              : 'Publish Health Article'}
          </span>
        </button>
      </form>

      <section
        aria-labelledby="managed-bulletins-heading"
        className="lg:col-span-6 health-card p-6 space-y-4 bg-[var(--surface)]"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
          <div>
            <h2 id="managed-bulletins-heading" className="font-display font-normal text-xl text-[var(--text)]">
              Published Announcements &amp; Articles ({items.length})
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Active items appear immediately in the Alerts &amp; Articles feed for individual accounts.
            </p>
          </div>
        </div>

        {loadingItems ? (
          <p className="text-xs font-mono text-[var(--text-muted)] py-6">Loading institution posts…</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No outbreak announcements or health articles posted yet. Use the form on the left to publish the first update.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-lg bg-[var(--bg)]">
            {items.map((item) => {
              const canEditRow = isAdmin || item.author_uid === user?.uid
              const sev = SEVERITY_META[item.severity] || SEVERITY_META.info
              const isOutbreak = item.post_type === 'outbreak_announcement'
              return (
                <article key={item.id} className="p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`font-mono uppercase text-[11px] font-semibold ${sev.toneClass}`}>
                        {isOutbreak ? sev.label : 'Health Article'}
                      </span>
                      <span aria-hidden="true" className="text-[var(--text-subtle)]">·</span>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {item.province}{item.district ? ` (${item.district})` : ''}
                      </span>
                    </div>
                    <span
                      className={`font-mono text-[11px] uppercase ${
                        item.status === 'archived' ? 'text-[var(--text-subtle)]' : 'text-[var(--accent-text)]'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <h3 className="font-display font-normal text-base text-[var(--text)]">
                    {item.title}
                  </h3>
                  <p className="text-[var(--text-muted)] leading-relaxed">{item.summary}</p>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    {item.organization_name} · {item.category} ·{' '}
                    {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                  </p>

                  {canEditRow && (
                    <div className="pt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleArchive(item)}
                        className="btn-secondary !min-h-[38px] !py-1 !px-3 text-xs"
                      >
                        {item.status === 'archived' ? (
                          <>
                            <RotateCcw className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                            <span>Republish</span>
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                            <span>Archive</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="btn-secondary !min-h-[38px] !py-1 !px-3 text-xs !text-[var(--danger)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
