import React, { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ShieldCheck,
  Printer,
  Copy,
  Check,
  PhoneCall,
  AlertTriangle,
  FileText,
  QrCode,
  ArrowLeft,
  UserPlus,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import {
  EPI_UNDER5_SCHEDULE,
  getFamilyProfiles,
  getVaultItems,
} from '../lib/offlineStores.js'
import { sanitizePlainText } from '../lib/security.js'
import {
  decodeVisitCardFromUrl,
  formatVisitCardPlainText,
} from '../lib/visitCardQr.js'
import { useOnlineStatus } from '../hooks/usePWAInstall.js'
import { ClinicVisitSummaryCard } from '../components/ClinicVisitSummaryCard.jsx'

const GUEST_CARD_STORAGE_KEY = 'sentinel_guest_visit_card_v1'

function loadGuestCard() {
  try {
    const raw = localStorage.getItem(GUEST_CARD_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') return parsed
  } catch {
    // ignore storage errors
  }
  return null
}

function saveGuestCard(data) {
  try {
    localStorage.setItem(GUEST_CARD_STORAGE_KEY, JSON.stringify(data))
  } catch {
    // ignore storage errors
  }
}

export default function VisitCardViewer() {
  const location = useLocation()
  const { user } = useAuth()
  const isOnline = useOnlineStatus()

  const decoded = useMemo(
    () => decodeVisitCardFromUrl({ hash: location.hash, search: location.search }),
    [location.hash, location.search]
  )

  const [manualViewMode, setManualViewMode] = useState(null) // null = auto ('card' online, 'text' offline)
  const viewMode = manualViewMode ?? (isOnline ? 'card' : 'text')
  const [copied, setCopied] = useState(false)

  // Signed-in family profiles (when opened directly at /visit-card without #d= payload)
  const [familyMembers, setFamilyMembers] = useState(() =>
    user?.uid ? getFamilyProfiles(user.uid) : []
  )
  const [activeMemberId, setActiveMemberId] = useState('self')
  const [vaultCount, setVaultCount] = useState(0)

  useEffect(() => {
    if (!user?.uid) {
      setFamilyMembers([])
      setVaultCount(0)
      return
    }
    const members = getFamilyProfiles(user.uid)
    setFamilyMembers(members)
    setActiveMemberId(members[0]?.id || 'self')
    setVaultCount(getVaultItems(user.uid).length)
  }, [user?.uid])

  // Guest quick-card state (when not signed in and opening /visit-card directly)
  const initialGuest = useMemo(() => loadGuestCard(), [])
  const [guestName, setGuestName] = useState(initialGuest?.name || 'Patient')
  const [guestRelation, setGuestRelation] = useState(initialGuest?.relation || 'Self')
  const [guestAgeGroup, setGuestAgeGroup] = useState(initialGuest?.ageGroup || 'Adult (18–64)')
  const [guestBlood, setGuestBlood] = useState(initialGuest?.bloodGroup || 'Unknown')
  const [guestAllergies, setGuestAllergies] = useState(initialGuest?.allergies || 'None recorded')
  const [guestVitalText, setGuestVitalText] = useState(initialGuest?.vitalText || '')
  const [guestMedsText, setGuestMedsText] = useState(initialGuest?.medsText || '')

  useEffect(() => {
    if (user?.uid || decoded.status !== 'empty') return
    saveGuestCard({
      name: guestName,
      relation: guestRelation,
      ageGroup: guestAgeGroup,
      bloodGroup: guestBlood,
      allergies: guestAllergies,
      vitalText: guestVitalText,
      medsText: guestMedsText,
    })
  }, [
    user?.uid,
    decoded.status,
    guestName,
    guestRelation,
    guestAgeGroup,
    guestBlood,
    guestAllergies,
    guestVitalText,
    guestMedsText,
  ])

  const guestMembers = useMemo(
    () => [
      {
        id: 'guest',
        name: sanitizePlainText(guestName || 'Patient', 64) || 'Patient',
        relation: sanitizePlainText(guestRelation || 'Self', 32) || 'Self',
        ageGroup: sanitizePlainText(guestAgeGroup || 'Adult (18–64)', 40) || 'Adult (18–64)',
        bloodGroup: sanitizePlainText(guestBlood || 'Unknown', 16) || 'Unknown',
        allergies: sanitizePlainText(guestAllergies || 'None recorded', 140) || 'None recorded',
        under5Vaccines: [],
      },
    ],
    [guestName, guestRelation, guestAgeGroup, guestBlood, guestAllergies]
  )

  const guestVitals = useMemo(() => {
    const clean = sanitizePlainText(guestVitalText, 96)
    return clean ? [{ id: 'gv1', title: 'Latest Reading', summary: clean }] : []
  }, [guestVitalText])

  const guestMeds = useMemo(() => {
    const clean = sanitizePlainText(guestMedsText, 120)
    if (!clean) return []
    return clean
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 5)
      .map((medName, idx) => ({ id: `gm-${idx}`, title: medName, summary: 'Listed by patient' }))
  }, [guestMedsText])

  const plainTextForDecoded = useMemo(
    () => (decoded.data ? formatVisitCardPlainText(decoded.data) : ''),
    [decoded.data]
  )

  const handleCopyDecoded = async () => {
    if (!plainTextForDecoded) return
    try {
      await navigator.clipboard.writeText(plainTextForDecoded)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setManualViewMode('text')
    }
  }

  // Case 1: Malformed QR link
  if (decoded.status === 'invalid') {
    return (
      <div className="max-w-[760px] mx-auto px-4 sm:px-6 py-12 space-y-5">
        <div className="health-card p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5 text-[var(--danger)]">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <h1 className="font-display font-normal text-2xl text-[var(--text)]">
              Unable to open Clinic Visit Card
            </h1>
          </div>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            {decoded.error || 'This clinic visit QR link is incomplete or invalid.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/visit-card" className="btn-primary text-xs">
              <QrCode className="w-4 h-4" />
              <span>Create or view a Visit Card</span>
            </Link>
            <Link to="/" className="btn-secondary text-xs">
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Sentinel Home</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Case 2: Scanned / Shared online webpage (/visit-card#d=...)
  if (decoded.status === 'ok' && decoded.data) {
    const card = decoded.data
    return (
      <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-text)]">
              Sentinel Clinic Intake · Verified Link
            </span>
            <h1 className="font-display font-normal text-2xl sm:text-3xl text-[var(--text)]">
              Patient Clinic Summary
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="radiogroup"
              aria-label="Summary display format"
              className="inline-flex p-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]"
            >
              <button
                type="button"
                role="radio"
                aria-checked={viewMode === 'card'}
                onClick={() => setManualViewMode('card')}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium transition-colors ${
                  viewMode === 'card'
                    ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent'
                }`}
              >
                Summary Card
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={viewMode === 'text'}
                onClick={() => setManualViewMode('text')}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium transition-colors ${
                  viewMode === 'text'
                    ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent'
                }`}
              >
                Plain Text
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyDecoded}
              className="btn-secondary !min-h-[40px] text-xs"
            >
              {copied ? <Check className="w-4 h-4 text-[var(--accent)]" /> : <Copy className="w-4 h-4 text-[var(--accent)]" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary !min-h-[40px] text-xs"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div aria-live="polite" className="sr-only">
          {copied ? 'Summary copied to clipboard.' : ''}
        </div>

        {viewMode === 'text' ? (
          <section className="health-card p-6 space-y-3 bg-[var(--surface)]">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
              <FileText className="w-4 h-4" />
              <span>Plain-Text Clinical Summary</span>
            </div>
            <pre className="p-4 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs sm:text-sm font-mono text-[var(--text)] whitespace-pre-wrap break-words leading-relaxed">
              {plainTextForDecoded}
            </pre>
          </section>
        ) : (
          <article className="printable-summary-card health-card p-6 sm:p-8 space-y-6 bg-[var(--surface)]">
            <div className="pb-5 border-b border-[var(--border)] space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--accent)]">
                <ShieldCheck className="w-4 h-4" />
                <span>Sentinel Health · Clinic-Visit Summary</span>
              </div>
              <h2 className="font-display font-normal text-2xl sm:text-3xl text-[var(--text)]">
                {card.n}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {card.r} · {card.a} · Prepared {card.dt}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Blood Group</span>
                <span className="font-display font-normal text-base text-[var(--text)]">
                  {card.b}
                </span>
              </div>
              <div className="p-3 rounded bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.24)]">
                <span className="text-[11px] font-mono text-[var(--danger)] block">Allergies</span>
                <span className="font-semibold text-[var(--danger)]">
                  {card.al}
                </span>
              </div>
              <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Under-5 EPI</span>
                <span className="font-display font-normal text-base text-[var(--accent-text)] tabular-nums">
                  {card.vc} / {card.vt || EPI_UNDER5_SCHEDULE.length}
                </span>
              </div>
              <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Vault Docs</span>
                <span className="font-display font-normal text-base text-[var(--text)] tabular-nums">
                  {card.qx}
                </span>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5 text-xs">
              <section className="space-y-2">
                <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                  Recent Vital Signs
                </h3>
                {card.vi.length === 0 ? (
                  <p className="text-[var(--text-subtle)]">No vital readings included.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {card.vi.map((v, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2">
                        <div>
                          <strong className="text-[var(--text)]">{v.t}</strong>
                          {v.s ? <span className="text-[var(--text-muted)]"> — {v.s}</span> : null}
                        </div>
                        {v.d ? (
                          <span className="font-mono text-[11px] text-[var(--text-subtle)] shrink-0">
                            {v.d}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                  Active Medications &amp; Prescriptions
                </h3>
                {card.md.length === 0 ? (
                  <p className="text-[var(--text-subtle)]">No medications listed.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {card.md.map((m, idx) => (
                      <li key={idx}>
                        <strong className="text-[var(--text)]">{m.t}</strong>
                        {m.s ? <span className="text-[var(--text-muted)]"> — {m.s}</span> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="md:col-span-2 space-y-2">
                <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                  Recent Symptom Triage Checks
                </h3>
                {card.tr.length === 0 ? (
                  <p className="text-[var(--text-subtle)]">No recent symptom triage entries included.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {card.tr.map((tr, idx) => (
                      <li key={idx} className="flex items-start justify-between gap-2">
                        <div>
                          <strong className="text-[var(--text)]">{tr.t}</strong>
                          {tr.s ? <span className="text-[var(--text-muted)]"> — {tr.s}</span> : null}
                        </div>
                        {tr.d ? (
                          <span className="font-mono text-[11px] text-[var(--text-subtle)] shrink-0">
                            {tr.d}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-subtle)]">
              <span>
                Patient-shared clinic summary · Data travels privately inside the link fragment.
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[var(--danger)] font-semibold">
                <PhoneCall className="w-3 h-3" /> Zambia Emergency: 991 / 992 / 112
              </span>
            </div>
          </article>
        )}

        <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[var(--text-muted)]">
          <Link to="/visit-card" className="text-[var(--accent-text)] font-medium hover:underline">
            Prepare your own Clinic Visit QR Card →
          </Link>
          <Link to="/hospitals" className="hover:text-[var(--text)] hover:underline">
            Find Zambian hospitals &amp; clinics
          </Link>
        </div>
      </div>
    )
  }

  // Case 3: Direct 1-tap access (/visit-card) — generates active QR card immediately
  return (
    <div className="max-w-[1120px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Clinic Visit QR Card
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            Show or print this clinic summary card for rapid intake and emergency triage.
          </p>
        </div>
        {user ? (
          <Link to="/profile?tab=summary" className="btn-secondary !min-h-[40px] text-xs">
            <span>Manage family &amp; vault in Profile</span>
          </Link>
        ) : (
          <Link to="/login" className="btn-secondary !min-h-[40px] text-xs">
            <UserPlus className="w-4 h-4 text-[var(--accent)]" />
            <span>Sign in to sync saved records</span>
          </Link>
        )}
      </div>

      {!user && (
        <section
          aria-label="Quick local card details"
          className="no-print health-card p-5 space-y-4 bg-[var(--surface)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-normal text-base text-[var(--text)]">
              Quick Card Details (Saved locally on this device)
            </h2>
            <span className="text-xs font-mono text-[var(--text-subtle)]">
              No account needed for emergency intake
            </span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="field-label" htmlFor="guest-card-name">Full name</label>
              <input
                id="guest-card-name"
                className="field-input text-xs"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Chanda Mulenga"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="guest-card-blood">Blood group</label>
              <select
                id="guest-card-blood"
                className="field-input text-xs"
                value={guestBlood}
                onChange={(e) => setGuestBlood(e.target.value)}
              >
                <option>Unknown</option>
                <option>O+</option>
                <option>O-</option>
                <option>A+</option>
                <option>A-</option>
                <option>B+</option>
                <option>B-</option>
                <option>AB+</option>
                <option>AB-</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="guest-card-age">Age group</label>
              <select
                id="guest-card-age"
                className="field-input text-xs"
                value={guestAgeGroup}
                onChange={(e) => setGuestAgeGroup(e.target.value)}
              >
                <option>Adult (18–64)</option>
                <option>Infant / Toddler (0–4 yrs)</option>
                <option>Child (5–12 yrs)</option>
                <option>Adolescent (13–17 yrs)</option>
                <option>Older adult (65+)</option>
                <option>Pregnant / Postpartum</option>
              </select>
            </div>
            <div>
              <label className="field-label" htmlFor="guest-card-allergies">Allergies / conditions</label>
              <input
                id="guest-card-allergies"
                className="field-input text-xs"
                value={guestAllergies}
                onChange={(e) => setGuestAllergies(e.target.value)}
                placeholder="e.g. Penicillin, Asthma"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="guest-card-meds">Current medications (comma-separated)</label>
              <input
                id="guest-card-meds"
                className="field-input text-xs"
                value={guestMedsText}
                onChange={(e) => setGuestMedsText(e.target.value)}
                placeholder="e.g. Coartem, Paracetamol"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="guest-card-vitals">Latest blood pressure / note (optional)</label>
              <input
                id="guest-card-vitals"
                className="field-input text-xs"
                value={guestVitalText}
                onChange={(e) => setGuestVitalText(e.target.value)}
                placeholder="e.g. BP 118/76 · Temp 37.2 C"
              />
            </div>
          </div>
        </section>
      )}

      <ClinicVisitSummaryCard
        familyMembers={user ? familyMembers : guestMembers}
        activeMemberId={user ? activeMemberId : 'guest'}
        onSelectMember={user ? setActiveMemberId : undefined}
        vaultCount={user ? vaultCount : 0}
        overrideVitals={user ? null : guestVitals}
        overrideMeds={user ? null : guestMeds}
        overrideTriage={user ? null : []}
      />
    </div>
  )
}
