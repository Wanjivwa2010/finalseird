import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import {
  Printer,
  Download,
  ShieldCheck,
  PhoneCall,
  QrCode,
  Maximize2,
  X,
  Copy,
  Check,
  ExternalLink,
  FileText,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { getUserHealthRecords } from '../lib/firestoreDb.js'
import { EPI_UNDER5_SCHEDULE } from '../lib/offlineStores.js'
import { exportVisitSummaryPdf } from '../lib/pdfExport.js'
import { useOnlineStatus } from '../hooks/usePWAInstall.js'
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap.js'
import {
  buildCompactVisitCardPayload,
  resolveQrPayload,
} from '../lib/visitCardQr.js'

export function ClinicVisitSummaryCard({
  familyMembers = [],
  activeMemberId = 'self',
  onSelectMember,
  vaultCount = 0,
  overrideVitals = null,
  overrideMeds = null,
  overrideTriage = null,
}) {
  const { user, profile } = useAuth()
  const isOnline = useOnlineStatus()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(Boolean(user?.uid))
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [showTranscript, setShowTranscript] = useState(false)
  const [copied, setCopied] = useState(false)

  const modalContainerRef = useRef(null)
  useDialogFocusTrap(qrModalOpen, modalContainerRef, () => setQrModalOpen(false))

  const member = useMemo(
    () =>
      familyMembers.find((m) => m.id === activeMemberId) ||
      familyMembers[0] || {
        id: 'self',
        name: profile?.username || user?.email?.split('@')[0] || 'Patient',
        relation: 'Self',
        ageGroup: 'Adult (18–64)',
        bloodGroup: 'Unknown',
        allergies: 'None recorded',
        under5Vaccines: [],
        growthLogs: [],
      },
    [familyMembers, activeMemberId, profile?.username, user?.email]
  )

  useEffect(() => {
    let active = true
    if (!user?.uid) {
      setRecords([])
      setLoading(false)
      return () => {
        active = false
      }
    }
    setLoading(true)
    getUserHealthRecords(user.uid)
      .then((rows) => {
        if (active) setRecords(Array.isArray(rows) ? rows : [])
      })
      .catch(() => {
        if (active) setRecords([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.uid])

  const vitals = useMemo(() => {
    if (Array.isArray(overrideVitals)) return overrideVitals
    return records.filter(
      (r) =>
        r.record_type === 'vital' ||
        r.record_type === 'vitals' ||
        r.record_type === 'bp' ||
        r.record_type === 'bmi'
    )
  }, [records, overrideVitals])

  const triage = useMemo(() => {
    if (Array.isArray(overrideTriage)) return overrideTriage
    return records.filter((r) => r.record_type === 'triage')
  }, [records, overrideTriage])

  const meds = useMemo(() => {
    if (Array.isArray(overrideMeds)) return overrideMeds
    return records.filter(
      (r) =>
        r.record_type === 'medication' ||
        r.record_type === 'meds' ||
        r.record_type === 'prescription'
    )
  }, [records, overrideMeds])

  const compactPayload = useMemo(
    () =>
      buildCompactVisitCardPayload({
        member,
        vitals,
        meds,
        triage,
        vaultCount,
        epiTotal: EPI_UNDER5_SCHEDULE.length,
      }),
    [member, vitals, meds, triage, vaultCount]
  )

  const resolvedQr = useMemo(
    () =>
      resolveQrPayload({
        payload: compactPayload,
        isOnline,
        modePreference: 'auto',
        origin: typeof window !== 'undefined' ? window.location.origin : '',
      }),
    [compactPayload, isOnline]
  )

  useEffect(() => {
    let active = true
    QRCode.toDataURL(resolvedQr.qrValue, {
      errorCorrectionLevel: 'M',
      margin: 3,
      width: 280,
      color: {
        dark: '#1F3D2B',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url)
      })
      .catch(() => {
        if (active) setQrDataUrl('')
      })
    return () => {
      active = false
    }
  }, [resolvedQr.qrValue])

  const handleDownloadPdf = () => {
    exportVisitSummaryPdf({
      member,
      vitals,
      triage,
      meds,
      vaultCount,
      qrDataUrl: qrDataUrl || null,
      qrMode: resolvedQr.effectiveMode,
    })
  }

  const handlePrint = () => {
    window.print()
  }

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(resolvedQr.plainText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setShowTranscript(true)
    }
  }

  const completedVaccines = (member.under5Vaccines || []).length
  const isUrlMode = resolvedQr.effectiveMode === 'url'

  return (
    <div className="space-y-5">
      {/* Controls bar (hidden during print) */}
      <div className="no-print health-card !p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {familyMembers.length > 1 && (
            <>
              <span className="text-xs font-semibold text-[var(--text-muted)]">Card for:</span>
              {familyMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMember?.(m.id)}
                  aria-pressed={member.id === m.id}
                  className={`min-h-[44px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    member.id === m.id
                      ? 'bg-[#1F3D2B] text-[#EDE6DB] border-[#1F3D2B] dark:bg-[var(--accent)] dark:text-[#132319] dark:border-[var(--accent)]'
                      : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </>
          )}
          {familyMembers.length <= 1 && (
            <span className="text-xs font-semibold text-[var(--text)]">
              {member.name} · Clinic Visit Card
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            className="btn-secondary !min-h-[44px] text-xs"
          >
            <Maximize2 className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>Enlarge QR</span>
          </button>
          <Link
            to={resolvedQr.webPath}
            className="btn-secondary !min-h-[44px] text-xs"
          >
            <ExternalLink className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>Open Webpage</span>
          </Link>
          <button
            type="button"
            onClick={handleCopyText}
            className="btn-secondary !min-h-[44px] text-xs"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
                <span>Copy Text</span>
              </>
            )}
          </button>
          <button
            type="button"
            aria-expanded={showTranscript}
            aria-controls="qr-accessible-transcript"
            onClick={() => setShowTranscript((prev) => !prev)}
            className="btn-secondary !min-h-[44px] text-xs"
          >
            <FileText className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{showTranscript ? 'Hide Text' : 'Text View'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="btn-secondary !min-h-[44px] text-xs"
          >
            <Printer className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>Print</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="btn-primary !min-h-[44px] text-xs"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      <div aria-live="polite" className="sr-only">
        {copied ? 'Clinic visit summary copied as plain text.' : ''}
      </div>

      {showTranscript && (
        <section
          id="qr-accessible-transcript"
          aria-label="Plain-text summary transcript"
          className="no-print health-card p-5 space-y-2 bg-[var(--surface)]"
        >
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] block">
            Accessible Plain-Text Summary
          </span>
          <pre className="p-3.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs font-mono text-[var(--text)] whitespace-pre-wrap break-words leading-relaxed">
            {resolvedQr.plainText}
          </pre>
        </section>
      )}

      {/* Printable summary card with SINGLE unified auto-switching QR code */}
      <article className="printable-summary-card health-card p-6 sm:p-8 space-y-6 bg-[var(--surface)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-[var(--border)]">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--accent-text)]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Sentinel Health · Clinic-Visit Summary Card</span>
            </div>
            <h2 className="font-display font-normal text-2xl sm:text-3xl text-[var(--text)]">
              {member.name}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {member.relation || 'Self'} · {member.ageGroup || 'Adult (18–64)'} · Prepared{' '}
              {new Date().toLocaleDateString()}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setQrModalOpen(true)}
            data-qr-mode={resolvedQr.effectiveMode}
            className="w-32 h-32 sm:w-36 sm:h-36 rounded-xl bg-white border-2 border-[var(--border)] hover:border-[var(--accent)] p-1.5 flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)] self-start sm:self-auto"
            aria-label={`Clinic visit QR code for ${member.name}. Tap to enlarge for scanning.`}
          >
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`Clinic visit QR code for ${member.name} (${
                  isUrlMode ? 'webpage link' : 'offline text'
                })`}
                className="w-full h-full object-contain rounded"
              />
            ) : (
              <QrCode className="w-10 h-10 text-[var(--text-subtle)]" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Key clinical vitals strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Blood Group</span>
            <span className="font-display font-normal text-base text-[var(--text)]">
              {member.bloodGroup || 'Unknown'}
            </span>
          </div>
          <div className="p-3 rounded bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.24)]">
            <span className="text-[11px] font-mono text-[var(--danger)] block">Allergies</span>
            <span className="font-semibold text-[var(--danger)]">
              {member.allergies || 'None recorded'}
            </span>
          </div>
          <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Under-5 EPI</span>
            <span className="font-display font-normal text-base text-[var(--accent-text)] tabular-nums">
              {completedVaccines} / {EPI_UNDER5_SCHEDULE.length}
            </span>
          </div>
          <div className="p-3 rounded bg-[var(--bg)] border border-[var(--border)]">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Vault Scans</span>
            <span className="font-display font-normal text-base text-[var(--text)] tabular-nums">
              {vaultCount}
            </span>
          </div>
        </div>

        {loading ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading recent health records…</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-5 text-xs">
            <section className="space-y-2">
              <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                Recent Vital Signs &amp; Blood Pressure
              </h3>
              {vitals.length === 0 ? (
                <p className="text-[var(--text-subtle)]">No blood pressure or BMI readings logged yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {vitals.slice(0, 5).map((v, idx) => (
                    <li key={v.id || idx} className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-[var(--text)]">{v.title}</strong>
                        {v.summary ? <span className="text-[var(--text-muted)]"> — {v.summary}</span> : null}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-subtle)] shrink-0">
                        {v.created_at ? new Date(v.created_at).toLocaleDateString() : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-2">
              <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                Active Medications &amp; Prescriptions
              </h3>
              {meds.length === 0 ? (
                <p className="text-[var(--text-subtle)]">No medications listed in account history.</p>
              ) : (
                <ul className="space-y-1.5">
                  {meds.slice(0, 6).map((m, idx) => (
                    <li key={m.id || idx}>
                      <strong className="text-[var(--text)]">{m.title}</strong>
                      {m.summary ? <span className="text-[var(--text-muted)]"> — {m.summary}</span> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="md:col-span-2 space-y-2">
              <h3 className="font-display font-normal text-sm text-[var(--text)] pb-1.5 border-b border-[var(--border)]">
                Recent Symptom Triage Checks
              </h3>
              {triage.length === 0 ? (
                <p className="text-[var(--text-subtle)]">No symptom triage checks recorded yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {triage.slice(0, 4).map((tr, idx) => (
                    <li key={tr.id || idx} className="flex items-start justify-between gap-2">
                      <div>
                        <strong className="text-[var(--text)]">{tr.title}</strong>
                        {tr.summary ? <span className="text-[var(--text-muted)]"> — {tr.summary}</span> : null}
                      </div>
                      <span className="font-mono text-[11px] text-[var(--text-subtle)] shrink-0">
                        {tr.created_at ? new Date(tr.created_at).toLocaleDateString() : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-subtle)]">
          <span>
            Bring this card (or scan QR) together with your paper Under-5 card or clinic book.
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[var(--danger)] font-semibold">
            <PhoneCall className="w-3 h-3" aria-hidden="true" /> Zambia Emergency: 991 / 992 / 112
          </span>
        </div>
      </article>

      {/* Accessible Full-Screen Enlarged QR Modal */}
      {qrModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setQrModalOpen(false)
          }}
        >
          <div
            ref={modalContainerRef}
            tabIndex={-1}
            className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4 outline-none"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="qr-modal-title" className="font-display font-normal text-xl text-[var(--text)]">
                  {member.name}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {member.relation || 'Self'} · {member.ageGroup || 'Adult (18–64)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                className="min-w-[44px] min-h-[44px] rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]"
                aria-label="Close enlarged QR view"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-white rounded-xl p-4 flex items-center justify-center border border-[var(--border)]">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Enlarged clinic visit QR code for ${member.name}`}
                  className="w-64 h-64 sm:w-72 sm:h-72 object-contain"
                />
              ) : (
                <div className="w-64 h-64 flex items-center justify-center text-[var(--text-subtle)]">
                  <QrCode className="w-12 h-12" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-[var(--bg)] border border-[var(--border)]">
                <span className="text-[10px] font-mono text-[var(--text-subtle)] block">Blood Group</span>
                <strong className="text-[var(--text)]">{member.bloodGroup || 'Unknown'}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.24)]">
                <span className="text-[10px] font-mono text-[var(--danger)] block">Allergies</span>
                <strong className="text-[var(--danger)]">{member.allergies || 'None recorded'}</strong>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCopyText}
                className="btn-primary w-full !min-h-[44px] text-xs justify-center"
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                <span>{copied ? 'Summary Copied' : 'Copy Plain-Text Summary'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
