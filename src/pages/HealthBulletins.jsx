import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  Search,
  Megaphone,
  Printer,
  X,
  Loader2,
  MapPin,
  ShieldCheck,
  ChevronRight,
  Plus,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { getPublishedHealthBulletins } from '../lib/firestoreDb.js'
import {
  SEVERITY_META,
  ZAMBIA_PROVINCE_OPTIONS,
  filterBulletins,
  getCachedBulletinsLocally,
} from '../lib/bulletins.js'
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap.js'
import { useOnlineStatus } from '../hooks/usePWAInstall.js'
import { InstitutionBulletinComposer } from '../components/InstitutionBulletinComposer.jsx'

const FILTER_TABS = [
  { id: 'all', label: 'All Updates' },
  { id: 'outbreak_announcement', label: 'Outbreak Alerts' },
  { id: 'health_article', label: 'Health Articles' },
]

export default function HealthBulletins() {
  const { user, canPublishBulletins, canAccessPredictor } = useAuth()
  const isOnline = useOnlineStatus()

  const initialCached = useMemo(() => getCachedBulletinsLocally(), [])
  const [bulletins, setBulletins] = useState(initialCached)
  const [loading, setLoading] = useState(initialCached.length === 0)
  const [activeType, setActiveType] = useState('all')
  const [province, setProvince] = useState('All Provinces')
  const [search, setSearch] = useState('')
  const [selectedBulletin, setSelectedBulletin] = useState(null)
  const [showComposer, setShowComposer] = useState(false)

  const readerDialogRef = useRef(null)
  useDialogFocusTrap(Boolean(selectedBulletin), readerDialogRef, () => setSelectedBulletin(null))

  const loadFeed = async () => {
    if (bulletins.length === 0) setLoading(true)
    try {
      const list = await getPublishedHealthBulletins(60)
      setBulletins(Array.isArray(list) ? list : [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFeed()
  }, [isOnline])

  const filtered = useMemo(
    () => filterBulletins(bulletins, { type: activeType, province, search }),
    [bulletins, activeType, province, search]
  )

  const urgentAlerts = useMemo(
    () =>
      filtered.filter(
        (b) =>
          b.post_type === 'outbreak_announcement' &&
          (b.severity === 'emergency' || b.severity === 'urgent')
      ),
    [filtered]
  )

  const handlePublished = (created) => {
    if (created && created.status === 'published') {
      setBulletins((prev) => [created, ...prev.filter((item) => item.id !== created.id)])
    }
    setShowComposer(false)
  }

  const resetFilters = () => {
    setActiveType('all')
    setProvince('All Provinces')
    setSearch('')
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            <span>Public Health Bulletins · Zambia</span>
          </div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Outbreak Alerts &amp; Health Articles
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-prose">
            Verified outbreak notices and clinical guidance published by health offices, hospitals, and partner NGOs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {canPublishBulletins && (
            <button
              type="button"
              aria-expanded={showComposer}
              onClick={() => setShowComposer((prev) => !prev)}
              className="btn-primary !min-h-[44px] text-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{showComposer ? 'Hide Publisher' : 'Publish Alert or Article'}</span>
            </button>
          )}
          {canAccessPredictor && (
            <Link to="/institutional/publish" className="btn-secondary !min-h-[44px] text-xs">
              <span>Institutional Console</span>
            </Link>
          )}
          {!user && (
            <Link to="/login/individual" className="btn-secondary !min-h-[44px] text-xs">
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </header>

      {canPublishBulletins && showComposer && (
        <section aria-label="Publish outbreak announcement or article" className="pb-2">
          <InstitutionBulletinComposer onPublished={handlePublished} />
        </section>
      )}

      {/* Priority urgent outbreak callout */}
      {urgentAlerts.length > 0 && (
        <section
          aria-label="Priority outbreak announcements"
          className="rounded-xl bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] p-4 sm:p-5 space-y-2.5"
        >
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--danger)] font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Active Priority Outbreak Advisories ({urgentAlerts.length})</span>
          </div>
          <div className="divide-y divide-[rgba(var(--danger-rgb),0.18)]">
            {urgentAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-0.5 text-xs">
                  <div className="font-semibold text-[var(--text)] text-sm">{alert.title}</div>
                  <div className="text-[var(--text-muted)]">
                    {alert.province}
                    {alert.district ? ` (${alert.district})` : ''} · {alert.organization_name}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedBulletin(alert)}
                  className="btn-secondary !min-h-[44px] !py-1.5 text-xs shrink-0 self-start sm:self-auto"
                >
                  <span>Read Advisory</span>
                  <ChevronRight className="w-4 h-4 text-[var(--danger)]" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Accessible Filter & Search Controls */}
      <section
        aria-label="Filter bulletins"
        className="health-card p-4 sm:p-5 bg-[var(--surface)] space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Update categories"
            className="grid grid-cols-3 sm:inline-flex gap-1 p-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] w-full sm:w-auto"
          >
            {FILTER_TABS.map((tab) => {
              const selected = activeType === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveType(tab.id)}
                  className={`min-h-[44px] px-2 sm:px-3.5 rounded-md text-[11px] sm:text-xs font-medium text-center transition-colors ${
                    selected
                      ? 'bg-[#1F3D2B] text-[#EDE6DB] dark:bg-[var(--accent)] dark:text-[#132319] shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className="grid sm:grid-cols-2 gap-3 lg:w-[460px]">
            <div>
              <label htmlFor="bulletin-province-filter" className="sr-only">
                Filter by province
              </label>
              <select
                id="bulletin-province-filter"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="field-input !min-h-[44px] text-xs"
              >
                {ZAMBIA_PROVINCE_OPTIONS.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <label htmlFor="bulletin-search" className="sr-only">
                Search announcements and articles
              </label>
              <Search
                className="w-4 h-4 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="bulletin-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search disease, topic, clinic…"
                className="field-input !min-h-[44px] !pl-9 text-xs"
              />
            </div>
          </div>
        </div>

        <div aria-live="polite" className="text-xs font-mono text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            {loading
              ? ''
              : `Showing ${filtered.length} ${filtered.length === 1 ? 'update' : 'updates'}${
                  province !== 'All Provinces' ? ` in ${province}` : ''
                }`}
          </span>
          {(activeType !== 'all' || province !== 'All Provinces' || search.trim()) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-sans font-medium text-[var(--accent-text)] hover:underline min-h-[36px]"
            >
              Reset filters
            </button>
          )}
        </div>
      </section>

      {/* Main Bulletins List */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading outbreak alerts and health articles"
          className="health-card p-14 flex items-center justify-center"
        >
          <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-text)]" aria-hidden="true" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="health-card p-8 sm:p-12 text-center space-y-3 bg-[var(--surface)]">
          <BookOpen className="w-8 h-8 mx-auto text-[var(--text-subtle)]" aria-hidden="true" />
          <h2 className="font-display font-normal text-xl text-[var(--text)]">
            {bulletins.length === 0
              ? 'No health announcements or articles published yet'
              : 'No matching updates found'}
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
            {bulletins.length === 0
              ? 'Verified health institutions, district health offices, and partner hospitals can post outbreak announcements and public health articles here for individuals.'
              : 'Try clearing your search terms or switching back to All Provinces.'}
          </p>
          {bulletins.length > 0 && (
            <button type="button" onClick={resetFilters} className="btn-secondary !min-h-[44px] text-xs">
              Show all updates
            </button>
          )}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const sev = SEVERITY_META[item.severity] || SEVERITY_META.info
            const isOutbreak = item.post_type === 'outbreak_announcement'
            return (
              <article
                key={item.id}
                className="health-card p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[var(--surface)]"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className={`inline-flex items-center gap-1.5 font-mono uppercase text-[11px] font-semibold ${sev.toneClass}`}>
                      {isOutbreak ? (
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{isOutbreak ? sev.label : 'Health Article'}</span>
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : ''}
                    </span>
                  </div>

                  <h2 className="font-display font-normal text-xl text-[var(--text)] leading-snug">
                    {item.title}
                  </h2>

                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {item.summary}
                  </p>

                  {item.action_guidance && (
                    <div className="p-3 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]">
                      <span className="font-mono uppercase text-[10px] text-[var(--accent-text)] block mb-0.5">
                        Recommended Action
                      </span>
                      <span>{item.action_guidance}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text-subtle)] space-y-1">
                    <div className="flex items-center gap-1.5 text-[var(--text-muted)] font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                      <span>{item.organization_name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {item.province || 'All Provinces'}
                        {item.district ? ` · ${item.district}` : ''} · {item.category}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedBulletin(item)}
                    className="btn-secondary !min-h-[44px] text-xs shrink-0"
                  >
                    <span>{isOutbreak ? 'Read alert details' : 'Read full article'}</span>
                    <ChevronRight className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Accessible Full Reader Dialog */}
      {selectedBulletin && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulletin-reader-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBulletin(null)
          }}
        >
          <div
            ref={readerDialogRef}
            tabIndex={-1}
            className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 sm:p-8 space-y-5 outline-none"
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase">
                  <span
                    className={
                      (SEVERITY_META[selectedBulletin.severity] || SEVERITY_META.info).toneClass
                    }
                  >
                    {selectedBulletin.post_type === 'outbreak_announcement'
                      ? (SEVERITY_META[selectedBulletin.severity] || SEVERITY_META.info).label
                      : 'Health Article'}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-subtle)]">·</span>
                  <span className="text-[var(--text-muted)]">{selectedBulletin.category}</span>
                </div>
                <h2
                  id="bulletin-reader-title"
                  className="font-display font-normal text-2xl sm:text-3xl text-[var(--text)]"
                >
                  {selectedBulletin.title}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Issued by <strong>{selectedBulletin.organization_name}</strong> ·{' '}
                  {selectedBulletin.province || 'All Provinces'}
                  {selectedBulletin.district ? ` (${selectedBulletin.district})` : ''} ·{' '}
                  {selectedBulletin.created_at
                    ? new Date(selectedBulletin.created_at).toLocaleDateString()
                    : ''}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBulletin(null)}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] shrink-0"
                aria-label="Close bulletin reader"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selectedBulletin.action_guidance && (
              <div className="p-4 rounded-xl bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.28)] space-y-1 text-xs">
                <span className="font-mono uppercase tracking-wider text-[var(--accent-text)] font-semibold block">
                  Recommended Public Action
                </span>
                <p className="text-sm text-[var(--text)] leading-relaxed">
                  {selectedBulletin.action_guidance}
                </p>
              </div>
            )}

            <div className="space-y-3 text-sm text-[var(--text)] leading-relaxed whitespace-pre-wrap">
              {selectedBulletin.body}
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/hospitals"
                onClick={() => setSelectedBulletin(null)}
                className="text-xs font-medium text-[var(--accent-text)] hover:underline"
              >
                Find nearest clinic or hospital →
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="btn-secondary !min-h-[44px] text-xs"
                >
                  <Printer className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBulletin(null)}
                  className="btn-primary !min-h-[44px] text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
