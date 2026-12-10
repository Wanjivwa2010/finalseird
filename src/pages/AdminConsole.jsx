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
} from '../lib/firestoreDb.js'
import { db, collection, getDocs, updateDoc, doc } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { KeyRound, Clock, Plus, Users, CheckCircle, ShieldCheck, Building2 } from 'lucide-react'

function Section({ title, icon: Icon, children }) {
  return (
    <section className="mb-10">
      <div className="flex items-center gap-2 mb-3">
        {Icon && <Icon className="w-4 h-4 text-emerald-700" />}
        <h2 className="font-display font-bold text-lg text-neutral-950">{title}</h2>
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
  const [note, setNote] = useState('')
  const [durationDays, setDurationDays] = useState(365)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const loadAll = async () => {
    try {
      setError('')
      const [allKeys, allThreads, allProfiles, allVerifications, allStaffApps] = await Promise.all([
        getProductKeys(),
        getSupportThreads(null, true),
        getAllProfiles(),
        getAllFacilityVerificationRequests(),
        getAllStaffApplications(),
      ])
      setKeys(allKeys)
      setThreads(allThreads)
      setProfiles(allProfiles)
      setFacilityRequests(allVerifications)
      setStaffApplications(allStaffApps)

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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-950">
            Admin &amp; verification console
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Approve facility verification requests, verify staff accounts, manage roles, license keys, and support tickets.
          </p>
        </div>
        <Link to="/institutional" className="btn-primary text-xs shrink-0">
          Open Institutional Dashboard
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700" role="alert">
          {error}
        </div>
      )}

      <Section title="Facility verification approval queue" icon={Building2}>
        {facilityRequests === null ? (
          <p className="text-xs font-mono text-neutral-600">Loading facility requests…</p>
        ) : facilityRequests.length === 0 ? (
          <p className="text-xs text-neutral-600">No facility verification requests submitted yet.</p>
        ) : (
          <div className="field-card divide-y divide-neutral-200 overflow-x-auto">
            {facilityRequests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-neutral-950 text-sm">{req.facility_name}</span>
                    <span className="text-neutral-500">· {req.province} Province</span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[11px] uppercase ${
                        req.status === 'approved'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : req.status === 'rejected'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <div className="text-neutral-600">
                    Submitted by <strong>{req.staff_name}</strong> ({req.staff_role}
                    {req.organization ? ` · ${req.organization}` : ''}
                    {req.credential_id ? ` · ID: ${req.credential_id}` : ''})
                  </div>
                  <div className="font-mono text-[11px] text-neutral-600 tabular-nums">
                    Hours: {req.hours} · Phone: {req.phone || '—'} · Beds: {req.beds || '—'} · 24/7 Emergency:{' '}
                    {req.emergency24h ? 'Yes' : 'No'}
                  </div>
                  {req.notes && <div className="text-neutral-500">Note: {req.notes}</div>}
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
                      className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs !text-red-700"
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
          <p className="text-xs font-mono text-neutral-600">Loading staff application forms…</p>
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
              return <p className="text-xs text-neutral-600">No clinical staff application forms submitted yet.</p>
            }
            return (
              <div className="field-card divide-y divide-neutral-200 overflow-x-auto">
                {combined.map((app, idx) => (
                  <div key={app.id || app.applicant_uid || idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-neutral-950 text-sm">{app.full_name}</span>
                        <span className="text-neutral-500 font-mono">({app.email || app.applicant_uid})</span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase border ${
                            app.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : app.status === 'rejected'
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {app.status || 'pending'}
                        </span>
                      </div>
                      <div className="text-neutral-700">
                        Facility: <strong>{app.hospital_name || 'Not provided'}</strong>
                        {app.department ? ` · Dept: ${app.department}` : ''}
                        {app.district ? ` · ${app.district}` : ''}
                        {app.province ? ` · ${app.province} Province` : ''}
                      </div>
                      <div className="font-mono text-[11px] text-neutral-700">
                        Cadre: <strong>{app.cadre || 'Clinical Staff'}</strong>
                        {' · '}
                        Medical License: <strong className="text-emerald-800">{app.medical_license || 'Not specified'}</strong>
                        {app.work_phone ? ` · Tel: ${app.work_phone}` : ''}
                        {app.created_at ? ` · Submitted: ${new Date(app.created_at).toLocaleDateString()}` : ''}
                      </div>
                      {app.verification_notes && (
                        <div className="text-neutral-500 italic text-[11px]">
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
                          className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs !text-red-700"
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
          <p className="text-xs font-mono text-neutral-600">Loading user profiles…</p>
        ) : (
          <div className="field-card divide-y divide-neutral-200 overflow-x-auto">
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
                    <span className="font-semibold text-neutral-950">{p.username}</span>
                    <span className="text-neutral-500 font-mono ml-2">({p.email || p.id})</span>
                    {p.organization && (
                      <span className="text-neutral-600 ml-2">· {p.organization}</span>
                    )}
                    {p.credential_id && (
                      <span className="text-neutral-500 font-mono ml-2">· {p.credential_id}</span>
                    )}
                    {requestsPredictor && !institutionalVerified && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[10px]">
                        Pending predictor approval
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={p.role || 'individual'}
                      onChange={(e) => changeUserRole(p.id, e.target.value)}
                      aria-label={`Role for ${p.username}`}
                      className="text-[11px] font-mono px-2 py-1 rounded border border-neutral-300 bg-white text-neutral-900"
                    >
                      <option value="individual">Individual (E-Health only)</option>
                      <option value="clinical_staff">Clinical Staff</option>
                      <option value="health_official">Health official (SEIRD)</option>
                      <option value="ngo">NGO (SEIRD)</option>
                      <option value="researcher">Researcher (SEIRD)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => toggleInstitutionalVerified(p.id, Boolean(p.institutional_verified))}
                      disabled={Boolean(p.is_admin)}
                      className={`inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                        institutionalVerified
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50/70 text-amber-900 border-amber-300 hover:bg-amber-100'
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
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span>{staffVerified ? 'Staff verified' : 'Verify staff'}</span>
                    </button>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                        isSub
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}
                    >
                      {isSub ? 'Subscribed' : 'Free'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleAdminRole(p.id, p.is_admin)}
                      className={`text-[11px] font-mono px-2.5 py-1 rounded border transition-colors ${
                        p.is_admin
                          ? 'bg-neutral-900 text-neutral-50 border-neutral-900'
                          : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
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
          <p className="text-xs font-mono text-neutral-600">Loading keys…</p>
        ) : (
          <div className="field-card divide-y divide-neutral-200 overflow-x-auto">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono font-semibold text-neutral-950 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200 tabular-nums">
                    {k.code}
                  </span>
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded font-medium uppercase ${
                      k.is_used
                        ? 'bg-neutral-100 text-neutral-600'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    {k.is_used ? 'Used' : 'Unused'}
                  </span>
                </div>
                <span className="text-neutral-600 font-mono tabular-nums">{k.duration_days} days</span>
                <span className="text-neutral-500 truncate max-w-xs">{k.note}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {payments && payments.length > 0 && (
        <Section title="Payment records" icon={CheckCircle}>
          <div className="field-card divide-y divide-neutral-200 overflow-x-auto">
            {payments.map((pay) => (
              <div
                key={pay.id}
                className="flex items-center justify-between gap-4 p-3 text-xs min-w-[500px]"
              >
                <div>
                  <span className="font-semibold text-neutral-950">{pay.user_email || pay.userEmail || 'User'}</span>
                  <span className="text-neutral-500 font-mono tabular-nums ml-2">
                    {pay.reference || pay.id} · {pay.amount || (pay.amount_zmw ? `ZMW ${pay.amount_zmw}` : '')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono uppercase text-[11px] px-2 py-0.5 rounded bg-neutral-100 text-neutral-700">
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
          <p className="text-xs font-mono text-neutral-600">Loading tickets…</p>
        ) : threads.length === 0 ? (
          <p className="text-xs text-neutral-600">No support tickets.</p>
        ) : (
          <div className="field-card divide-y divide-neutral-200">
            {threads.map((t) => (
              <Link
                key={t.id}
                to={`/support/${t.id}`}
                className="flex items-center justify-between p-3.5 text-xs hover:bg-neutral-50 transition-colors"
              >
                <div>
                  <span className="font-semibold text-neutral-950">{t.subject}</span>
                  <span className="text-neutral-500 ml-2">
                    by {t.user_email || 'User'} · {t.category}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded ${
                    t.status === 'open'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium'
                      : 'bg-neutral-100 text-neutral-600'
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
