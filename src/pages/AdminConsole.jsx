import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getProductKeys,
  createProductKey,
  getSupportThreads,
  getAllProfiles,
  updateProfileAdmin,
  getAllFacilityVerificationRequests,
  reviewFacilityVerificationRequest,
  getAllStaffApplications,
  reviewStaffApplication,
  getAllPilotRequests,
  updatePilotRequestStatus,
} from '../lib/firestoreDb.js'
import { db, collection, getDocs, updateDoc, doc } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { KeyRound, Clock, Plus, Users, CheckCircle, ShieldCheck, Building2, ClipboardList } from 'lucide-react'

function Section({ title, icon: Icon, children }) {
  return (
    <section className="mb-10">
      <div className="flex items-center gap-2 mb-3">
        {Icon && <Icon className="w-4 h-4 text-[var(--accent-text)]" />}
        <h2 className="font-display font-normal text-lg text-[var(--text)]">{title}</h2>
      </div>
      {children}
    </section>
  )
}

function generateKeyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const seg = (len) =>
    Array.from({ length: len }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('')
  return `SENT-${seg(4)}-${seg(4)}-${seg(4)}`
}

export default function AdminConsole() {
  const { user } = useAuth()
  const [keys, setKeys] = useState(null)
  const [payments, setPayments] = useState(null)
  const [threads, setThreads] = useState(null)
  const [profiles, setProfiles] = useState(null)
  const [facilityRequests, setFacilityRequests] = useState(null)
  const [staffApplications, setStaffApplications] = useState(null)
  const [pilotRequests, setPilotRequests] = useState(null)
  const [note, setNote] = useState('')
  const [durationDays, setDurationDays] = useState(365)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const loadAll = async () => {
    try {
      setError('')
      const [allKeys, allThreads, allProfiles, allVerifications, allStaffApps, allPilots] = await Promise.all([
        getProductKeys(),
        getSupportThreads(null, true),
        getAllProfiles(),
        getAllFacilityVerificationRequests(),
        getAllStaffApplications(),
        getAllPilotRequests(),
      ])
      setKeys(allKeys)
      setThreads(allThreads)
      setProfiles(allProfiles)
      setFacilityRequests(allVerifications)
      setStaffApplications(allStaffApps)
      setPilotRequests(allPilots)

      const paySnap = await getDocs(collection(db, 'mock_payments'))
      setPayments(paySnap.docs.map((d) => ({ id: d.id, ...d.data() })))
    } catch (err) {
      console.error('Admin load error:', err)
      setError(err.message || 'Failed to load admin data')
    }
  }

  useEffect(() => {
    loadAll()
  }, [])

  const handleCreateKey = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const code = generateKeyCode()
      await createProductKey({
        code,
        price_zmw: 550,
        duration_days: durationDays,
        note: note || 'Admin generated license key',
      })
      setNote('')
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to generate key')
    } finally {
      setCreating(false)
    }
  }

  const confirmPayment = async (paymentId) => {
    try {
      await updateDoc(doc(db, 'mock_payments', paymentId), {
        status: 'confirmed',
        confirmed_at: new Date().toISOString(),
      })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleAdminRole = async (userId, currentRole) => {
    try {
      await updateProfileAdmin(userId, { is_admin: !currentRole })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleStaffVerified = async (userId, currentVerified) => {
    try {
      await updateProfileAdmin(userId, { staff_verified: !currentVerified })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const toggleInstitutionalVerified = async (userId, currentVerified) => {
    try {
      await updateProfileAdmin(userId, { institutional_verified: !currentVerified })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const changeUserRole = async (userId, nextRole) => {
    try {
      await updateProfileAdmin(userId, { role: nextRole })
      await loadAll()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleReviewFacility = async (requestId, decision) => {
    if (!user?.uid) return
    try {
      setError('')
      await reviewFacilityVerificationRequest(requestId, user.uid, decision)
      await loadAll()
    } catch (err) {
      setError(err.message || 'Unable to update verification status')
    }
  }

  const handleReviewClinicalStaff = async (applicationId, applicantUid, approve) => {
    if (!user?.uid) return
    try {
      setError('')
      await reviewStaffApplication(
        applicationId,
        applicantUid,
        user.uid,
        approve ? 'approved' : 'rejected'
      )
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to review clinical staff application')
    }
  }

  const handleUpdatePilotStatus = async (requestId, status) => {
    if (!user?.uid) return
    try {
      setError('')
      await updatePilotRequestStatus(requestId, user.uid, status)
      await loadAll()
    } catch (err) {
      setError(err.message || 'Failed to update pilot request status')
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Admin &amp; verification console
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Approve facility verification requests, verify staff accounts, manage roles, license keys, and support tickets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to="/institutional/publish" className="btn-secondary !min-h-[44px] text-xs">
            Publish Alerts &amp; Articles
          </Link>
          <Link to="/institutional" className="btn-primary !min-h-[44px] text-xs">
            Open Institutional Dashboard
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-3 bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] rounded-md text-xs text-[var(--danger)]" role="alert">
          {error}
        </div>
      )}

      <Section title="NGO &amp; health-office pilot requests" icon={ClipboardList}>
        {pilotRequests === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading pilot requests…</p>
        ) : pilotRequests.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No pilot requests submitted yet.</p>
        ) : (
          <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
            {pilotRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--text)] text-sm">{req.organization_name}</span>
                    <span className="text-[var(--text-subtle)] font-mono text-[11px]">
                      · {(req.organization_type || 'ngo').replace(/_/g, ' ')}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase border ${
                        req.status === 'approved'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border-[rgba(var(--accent-rgb),0.28)]'
                          : req.status === 'contacted'
                          ? 'bg-sky-50 text-sky-800 border-sky-200'
                          : req.status === 'archived'
                          ? 'bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border)]'
                          : 'bg-[var(--warning-soft)] text-[var(--warning)] border-[rgba(var(--warning-rgb),0.28)]'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <div className="text-[var(--text-muted)]">
                    Contact: <strong>{req.contact_name}</strong> ({req.work_email})
                    {req.phone ? ` · ${req.phone}` : ''}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {req.province || 'National'}
                    {req.district ? ` · ${req.district}` : ''}
                    {req.timeline ? ` · Timeline: ${req.timeline}` : ''}
                    {req.created_at ? ` · ${new Date(req.created_at).toLocaleDateString()}` : ''}
                  </div>
                  {Array.isArray(req.focus_areas) && req.focus_areas.length > 0 && (
                    <div className="text-[var(--text-muted)]">
                      Focus: {req.focus_areas.join(', ')}
                    </div>
                  )}
                  {req.message && (
                    <div className="text-[var(--text-subtle)] italic">&quot;{req.message}&quot;</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {['pending', 'contacted', 'approved', 'archived'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={req.status === st}
                      onClick={() => handleUpdatePilotStatus(req.id, st)}
                      className={`!min-h-[34px] px-2.5 py-1 rounded border font-mono text-[11px] capitalize transition-colors ${
                        req.status === st
                          ? 'bg-[#1F3D2B] text-white border-[#1F3D2B] dark:bg-[var(--accent)] dark:border-[var(--accent)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Facility verification approval queue" icon={Building2}>
        {facilityRequests === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading facility requests…</p>
        ) : facilityRequests.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No facility verification requests submitted yet.</p>
        ) : (
          <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
            {facilityRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--text)] text-sm">{req.facility_name}</span>
                    <span className="text-[var(--text-subtle)]">· {req.province} Province</span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[11px] uppercase ${
                        req.status === 'approved'
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)]'
                          : req.status === 'rejected'
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[rgba(var(--danger-rgb),0.28)]'
                          : 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[rgba(var(--warning-rgb),0.28)]'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <div className="text-[var(--text-muted)]">
                    Submitted by <strong>{req.staff_name}</strong> ({req.staff_role}
                    {req.organization ? ` · ${req.organization}` : ''}
                    {req.credential_id ? ` · ID: ${req.credential_id}` : ''})
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    Hours: {req.hours} · Phone: {req.phone || '—'} · Beds: {req.beds || '—'} · 24/7 Emergency:{' '}
                    {req.emergency24h ? 'Yes' : 'No'}
                  </div>
                  {req.notes && <div className="text-[var(--text-subtle)]">Note: {req.notes}</div>}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {req.status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleReviewFacility(req.id, 'approved')}
                      className="btn-primary !min-h-[38px] !py-1.5 !px-3 text-xs"
                    >
                      Approve
                    </button>
                  )}
                  {req.status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => handleReviewFacility(req.id, 'rejected')}
                      className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs !text-[var(--danger)]"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Section title="Clinical staff application forms" icon={ShieldCheck}>
        {staffApplications === null || profiles === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading staff application forms…</p>
        ) : (
          (() => {
            const apps = Array.isArray(staffApplications) ? staffApplications : []
            const appUids = new Set(apps.map((a) => a.applicant_uid).filter(Boolean))
            const legacyPendingProfiles = profiles
              .filter((p) => p.role === 'clinical_staff' && !p.staff_verified && !p.is_admin && !appUids.has(p.id))
              .map((p) => ({
                id: null,
                applicant_uid: p.id,
                full_name: p.username || 'Clinical Staff Applicant',
                email: p.email || p.id,
                hospital_name: p.organization || 'Not provided',
                cadre: p.cadre || 'Clinical Staff',
                department: p.department || '',
                province: p.province || '',
                district: p.district || '',
                medical_license: p.medical_license || p.credential_id || 'Not specified',
                work_phone: p.work_phone || '',
                verification_notes: p.verification_notes || '',
                status: 'pending',
                created_at: p.created_at || '',
              }))
            const combined = [...apps, ...legacyPendingProfiles]
            if (combined.length === 0) {
              return <p className="text-xs text-[var(--text-muted)]">No clinical staff application forms submitted yet.</p>
            }
            return (
              <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
                {combined.map((app, idx) => (
                  <div key={app.id || app.applicant_uid || idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[var(--text)] text-sm">{app.full_name}</span>
                        <span className="text-[var(--text-subtle)] font-mono">({app.email || app.applicant_uid})</span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase border ${
                            app.status === 'approved'
                              ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border-[rgba(var(--accent-rgb),0.28)]'
                              : app.status === 'rejected'
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)] border-[rgba(var(--danger-rgb),0.28)]'
                              : 'bg-[var(--warning-soft)] text-[var(--warning)] border-[rgba(var(--warning-rgb),0.28)]'
                          }`}
                        >
                          {app.status || 'pending'}
                        </span>
                      </div>
                      <div className="text-[var(--text-muted)]">
                        Facility: <strong>{app.hospital_name || 'Not provided'}</strong>
                        {app.department ? ` · Dept: ${app.department}` : ''}
                        {app.district ? ` · ${app.district}` : ''}
                        {app.province ? ` · ${app.province} Province` : ''}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">
                        Cadre: <strong>{app.cadre || 'Clinical Staff'}</strong>
                        {' · '}
                        Medical License: <strong className="text-[var(--accent-hover)] dark:text-[#34D399]">{app.medical_license || 'Not specified'}</strong>
                        {app.work_phone ? ` · Tel: ${app.work_phone}` : ''}
                        {app.created_at ? ` · Submitted: ${new Date(app.created_at).toLocaleDateString()}` : ''}
                      </div>
                      {app.verification_notes && (
                        <div className="text-[var(--text-subtle)] italic text-[11px]">
                          Note: &quot;{app.verification_notes}&quot;
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {app.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={() => handleReviewClinicalStaff(app.id, app.applicant_uid, true)}
                          className="btn-primary !min-h-[38px] !py-1.5 !px-3 text-xs"
                        >
                          Approve Staff
                        </button>
                      )}
                      {app.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={() => handleReviewClinicalStaff(app.id, app.applicant_uid, false)}
                          className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs !text-[var(--danger)]"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          })()
        )}
      </Section>

      <Section title="Registered users, roles &amp; verified staff" icon={Users}>
        {profiles === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading user profiles…</p>
        ) : (
          <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
            {profiles.map((p) => {
              const isSub =
                p.subscription_expiry && new Date(p.subscription_expiry) > new Date()
              const staffVerified = Boolean(p.staff_verified || p.is_admin)
              const institutionalVerified = Boolean(p.institutional_verified || p.is_admin)
              const requestsPredictor = ['health_official', 'ngo', 'researcher'].includes(p.role)
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-4 p-3 text-xs min-w-[820px]"
                >
                  <div>
                    <span className="font-semibold text-[var(--text)]">{p.username}</span>
                    <span className="text-[var(--text-subtle)] font-mono ml-2">({p.email || p.id})</span>
                    {p.organization && (
                      <span className="text-[var(--text-muted)] ml-2">· {p.organization}</span>
                    )}
                    {p.credential_id && (
                      <span className="text-[var(--text-subtle)] font-mono ml-2">· {p.credential_id}</span>
                    )}
                    {requestsPredictor && !institutionalVerified && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-[var(--warning-soft)] text-[var(--warning)] border border-[rgba(var(--warning-rgb),0.28)] font-mono text-[10px]">
                        Pending predictor approval
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={p.role || 'individual'}
                      onChange={(e) => changeUserRole(p.id, e.target.value)}
                      aria-label={`Role for ${p.username}`}
                      className="text-[11px] font-mono px-2 py-1 rounded border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text)]"
                    >
                      <option value="individual">Individual (E-Health only)</option>
                      <option value="clinical_staff">Clinical Staff</option>
                      <option value="health_official">Health official (Forecast)</option>
                      <option value="ngo">NGO (Forecast)</option>
                      <option value="researcher">Researcher (Forecast)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => toggleInstitutionalVerified(p.id, Boolean(p.institutional_verified))}
                      disabled={Boolean(p.is_admin)}
                      className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                        institutionalVerified
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border-[rgba(var(--accent-rgb),0.28)]'
                          : 'bg-[var(--warning-soft)] text-[var(--warning)] border-[rgba(var(--warning-rgb),0.36)] hover:bg-[rgba(var(--warning-rgb),0.22)]'
                      }`}
                    >
                      <span>{institutionalVerified ? 'Predictor approved' : 'Approve predictor'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStaffVerified(p.id, Boolean(p.staff_verified))}
                      disabled={Boolean(p.is_admin)}
                      className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                        staffVerified
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border-[rgba(var(--accent-rgb),0.28)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>{staffVerified ? 'Staff verified' : 'Verify staff'}</span>
                    </button>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        isSub
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)]'
                          : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                      }`}
                    >
                      {isSub ? 'Subscribed' : 'Free'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleAdminRole(p.id, p.is_admin)}
                      className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                        p.is_admin
                          ? 'bg-[#1F3D2B] text-neutral-50 border-[#1F3D2B] dark:bg-[var(--accent)] dark:border-[var(--accent)]'
                          : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                      }`}
                    >
                      {p.is_admin ? 'Revoke admin' : 'Make admin'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section title="Product license keys" icon={KeyRound}>
        <form onSubmit={handleCreateKey} className="flex flex-wrap items-center gap-3 mb-4">
          <input
            className="field-input flex-1 min-w-[240px] text-sm"
            placeholder="Recipient note (e.g. Ministry Health District Office)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <select
            value={durationDays}
            onChange={(e) => setDurationDays(Number(e.target.value))}
            className="field-input w-40 text-sm"
          >
            <option value={30}>30 days trial</option>
            <option value={90}>90 days term</option>
            <option value={365}>365 days (1 year)</option>
            <option value={730}>730 days (2 years)</option>
          </select>
          <button
            type="submit"
            disabled={creating}
            className="btn-primary text-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Creating…' : 'Generate key'}</span>
          </button>
        </form>

        {keys === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading keys…</p>
        ) : (
          <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-[var(--text)] bg-[var(--surface-muted)] px-2 py-0.5 rounded border border-[var(--border)] tabular-nums">
                    {k.code}
                  </span>
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded font-medium uppercase ${
                      k.is_used
                        ? 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                        : 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)]'
                    }`}
                  >
                    {k.is_used ? 'Used' : 'Unused'}
                  </span>
                </div>
                <span className="text-[var(--text-muted)] font-mono tabular-nums">{k.duration_days} days</span>
                <span className="text-[var(--text-subtle)] truncate max-w-xs">{k.note}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {payments && payments.length > 0 && (
        <Section title="Payment records" icon={CheckCircle}>
          <div className="field-card divide-y divide-[var(--border)] overflow-x-auto">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
              >
                <div>
                  <span className="font-semibold text-[var(--text)]">{pay.user_email || pay.userEmail || 'User'}</span>
                  <span className="text-[var(--text-subtle)] font-mono tabular-nums ml-2">
                    {pay.reference || pay.id} · {pay.amount || (pay.amount_zmw ? `ZMW ${pay.amount_zmw}` : '')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono uppercase text-[11px] px-2 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--text-muted)]">
                    {pay.status || 'pending'}
                  </span>
                  {pay.status !== 'confirmed' && pay.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => confirmPayment(pay.id)}
                      className="btn-secondary text-xs py-1 px-2.5"
                    >
                      Confirm
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="All support tickets" icon={Clock}>
        {threads === null ? (
          <p className="text-xs font-mono text-[var(--text-muted)]">Loading tickets…</p>
        ) : threads.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">No support tickets.</p>
        ) : (
          <div className="field-card divide-y divide-[var(--border)]">
            {threads.map((t) => (
              <Link
                key={t.id}
                to={`/support/${t.id}`}
                className="flex items-center justify-between p-3.5 text-xs hover:bg-[var(--surface-muted)] transition-colors"
              >
                <div>
                  <span className="font-semibold text-[var(--text)]">{t.subject}</span>
                  <span className="text-[var(--text-subtle)] ml-2">
                    by {t.user_email || 'User'} · {t.category}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded ${
                    t.status === 'open'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)] font-medium'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                  }`}
                >
                  {t.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Section>
    </div>
  )
}
