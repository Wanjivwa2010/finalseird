import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  ShieldCheck,
  Building2,
  FileBadge,
  Phone,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  User,
  LogOut,
  Hospital,
  Stethoscope,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { HOSPITAL_PROVINCES } from '../lib/hospitalsDirectory.js'
import { updateProfileAdmin, submitStaffApplication } from '../lib/firestoreDb.js'
import { assertNoScriptInjection, validatePasswordStrength } from '../lib/security.js'
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter.jsx'

const CADRE_OPTIONS = [
  'Medical Officer / Physician (MBChB / MBBS)',
  'Clinical Officer (General / Specialist)',
  'Registered Nurse / Midwife (RN / RM)',
  'Pharmacist / Pharmacy Technologist',
  'Biomedical / Laboratory Technologist',
  'Medical Superintendent / Hospital Administrator',
  'District Health Director / MoH Officer',
  'Public Health Practitioner / Surveillance Officer',
]

const DEPARTMENT_OPTIONS = [
  'Outpatient Department (OPD)',
  'Emergency & Trauma / Acute Care',
  'Inpatient / General Medical Ward',
  'Maternal & Child Health (MCH) / Antenatal',
  'Pediatrics / Neonatal Unit',
  'Surgery & Operating Theatres',
  'Pharmacy / Dispensary',
  'Laboratory & Diagnostic Services',
  'Hospital Administration & Records',
]

export default function StaffSignup() {
  const { user, profile, isVerifiedStaff, isAdmin, signUpWithEmail, signOut, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Form fields
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [hospitalName, setHospitalName] = useState('')
  const [cadre, setCadre] = useState(CADRE_OPTIONS[0])
  const [department, setDepartment] = useState(DEPARTMENT_OPTIONS[0])
  const [medicalLicense, setMedicalLicense] = useState('')
  const [province, setProvince] = useState('Lusaka')
  const [district, setDistrict] = useState('')
  const [workPhone, setWorkPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [termsAgreed, setTermsAgreed] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [submittedSuccess, setSubmittedSuccess] = useState(false)
  const [submittedData, setSubmittedData] = useState(null)

  // Check if authenticated user already has a pending or verified staff account
  const isAlreadyPendingStaff =
    user && profile?.role === 'clinical_staff' && !profile?.staff_verified && !isAdmin
  const isAlreadyVerified = isVerifiedStaff && !submittedSuccess

  // Handle new user submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      assertNoScriptInjection({
        fullName,
        email,
        hospitalName,
        district,
        medicalLicense,
        workPhone,
        notes,
      })
    } catch (secErr) {
      setError(secErr.message)
      return
    }

    if (!user) {
      const strength = validatePasswordStrength(password, email)
      if (!strength.valid) {
        setError(strength.errors[0] || 'Password must be at least 10 characters with uppercase, lowercase, number, and symbol.')
        return
      }

      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-enter your password.')
        return
      }
    }

    if (!hospitalName.trim()) {
      setError('Please provide your affiliated hospital, clinic, or health facility name.')
      return
    }

    if (!medicalLicense.trim()) {
      setError('Please enter your Medical License or Council Registration number (e.g., HPCZ or GNC ID).')
      return
    }

    if (!workPhone.trim()) {
      setError('Please provide an official work or mobile contact number for verification.')
      return
    }

    if (!termsAgreed) {
      setError('You must confirm that you are an authorized healthcare worker and accept the terms.')
      return
    }

    setLoading(true)

    const staffData = {
      role: 'clinical_staff',
      organization: hospitalName.trim(),
      credential_id: medicalLicense.trim(),
      medical_license: medicalLicense.trim(),
      cadre,
      department,
      province,
      district: district.trim(),
      work_phone: workPhone.trim(),
      verification_notes: notes.trim(),
      staff_verified: false,
      status: 'pending',
      staff_approval_status: 'pending',
    }

    // If unauthenticated: create new account with pending status + formal staff application record
    if (!user) {
      const { data: createdUser, error: signErr } = await signUpWithEmail(
        email,
        password,
        fullName.trim(),
        staffData
      )

      if (signErr) {
        setLoading(false)
        setError(signErr.message || 'Registration failed. Please check your details.')
        return
      }

      try {
        await submitStaffApplication(createdUser.uid, {
          full_name: fullName.trim(),
          email: email.trim(),
          hospital_name: hospitalName.trim(),
          cadre,
          department,
          province,
          district: district.trim(),
          medical_license: medicalLicense.trim(),
          work_phone: workPhone.trim(),
          verification_notes: notes.trim(),
        })
      } catch (appErr) {
        setLoading(false)
        setError(appErr.message || 'Account created, but saving the application form failed.')
        return
      }

      setLoading(false)
      setSubmittedData({
        name: fullName.trim(),
        email,
        hospital: hospitalName.trim(),
        cadre,
        license: medicalLicense.trim(),
        province,
      })
      setSubmittedSuccess(true)
      return
    }

    // If authenticated user is applying to upgrade current account to clinical staff
    try {
      await updateProfileAdmin(user.uid, {
        username: fullName.trim() || profile?.username || user.email || 'Clinical Staff',
        ...staffData,
      })
      await submitStaffApplication(user.uid, {
        full_name: fullName.trim() || profile?.username || user.email || 'Clinical Staff',
        email: user.email || profile?.email || 'staff@sentinel.local',
        hospital_name: hospitalName.trim(),
        cadre,
        department,
        province,
        district: district.trim(),
        medical_license: medicalLicense.trim(),
        work_phone: workPhone.trim(),
        verification_notes: notes.trim(),
      })
      await refreshProfile()
      setLoading(false)
      setSubmittedData({
        name: fullName.trim() || profile?.username,
        email: user.email,
        hospital: hospitalName.trim(),
        cadre,
        license: medicalLicense.trim(),
        province,
      })
      setSubmittedSuccess(true)
    } catch (err) {
      setLoading(false)
      setError(err.message || 'Unable to submit staff verification application.')
    }
  }

  // Render Submitted / Success State
  if (submittedSuccess || isAlreadyPendingStaff) {
    const displayData = submittedData || {
      name: profile?.username || 'Staff Member',
      email: profile?.email || user?.email,
      hospital: profile?.organization || 'Hospital/Clinic',
      cadre: profile?.cadre || profile?.role || 'Clinical Staff',
      license: profile?.medical_license || profile?.credential_id || 'Submitted',
      province: profile?.province || 'Zambia',
    }

    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="health-card p-6 sm:p-8 space-y-6 border-[rgba(var(--warning-rgb),0.28)] bg-[var(--warning-soft)]">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-md bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="status-badge status-badge--warning">
                Status: Pending Administrator Approval
              </span>
              <h1 className="font-display font-normal text-2xl text-[var(--text)] mt-1">
                Clinical Staff Registration Received
              </h1>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 leading-relaxed">
                Thank you for registering. Your hospital affiliation and medical council license have
                been submitted to the Sentinel Administrator (<strong>wanjivwasiwale@gmail.com</strong>).
              </p>
            </div>
          </div>

          <div className="p-4 rounded bg-[var(--surface)] border border-[var(--border)] space-y-3 text-xs">
            <h2 className="font-display font-normal text-sm text-[var(--text)] border-b border-[var(--border)] pb-2">
              Registration Summary
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Full Name</span>
                <span className="font-semibold text-[var(--text)]">{displayData.name}</span>
              </div>
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Email</span>
                <span className="font-semibold text-[var(--text)]">{displayData.email}</span>
              </div>
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Affiliated Facility</span>
                <span className="font-semibold text-[var(--text)]">{displayData.hospital}</span>
              </div>
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Province</span>
                <span className="font-semibold text-[var(--text)]">{displayData.province} Province</span>
              </div>
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Cadre / Title</span>
                <span className="font-semibold text-[var(--text)]">{displayData.cadre}</span>
              </div>
              <div>
                <span className="text-[var(--text-subtle)] font-mono text-[11px] block">Medical License / Council ID</span>
                <span className="font-semibold text-[var(--text)] font-mono">{displayData.license}</span>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded bg-[var(--surface-muted)] border border-[var(--border)] text-xs text-[var(--text-muted)] space-y-1">
            <p className="font-semibold text-[var(--text)]">What happens next?</p>
            <p className="leading-relaxed">
              Once the administrator verifies your credentials, your account status will be set to
              verified. You will then have access to submit facility directory updates and respond to
              clinic callback requests.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/hospitals" className="btn-primary text-xs">
              <Building2 className="w-4 h-4" />
              <span>Browse Zambian Hospital Directory</span>
            </Link>
            <Link to="/doctor" className="btn-secondary text-xs">
              <Stethoscope className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Explore AI Doctor</span>
            </Link>
            {user && (
              <button
                type="button"
                onClick={() => signOut()}
                className="btn-secondary text-xs !text-[var(--text-muted)] hover:!text-[var(--text)] ml-auto"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Render Already Verified State
  if (isAlreadyVerified) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="health-card p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-md bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="status-badge status-badge--accent">Verified Clinical Staff</span>
            <h1 className="font-display font-normal text-2xl text-[var(--text)] mt-2">
              You are already a verified staff member
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2">
              Signed in as <strong>{profile?.email || user?.email}</strong>. You already possess verified
              facility staff permissions to edit facility records and respond to patient callbacks.
            </p>
          </div>
          <div className="pt-4 flex justify-center gap-3">
            <Link to="/hospitals" className="btn-primary text-xs">
              <Building2 className="w-4 h-4" />
              <span>Open Facilities Directory</span>
            </Link>
            <button
              type="button"
              onClick={() => signOut()}
              className="btn-secondary text-xs"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.28)] text-[var(--accent-hover)] dark:text-[#34D399] text-xs font-mono">
          <Hospital className="w-3.5 h-3.5" />
          <span>Clinical Healthcare Personnel</span>
        </div>
        <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)]">
          Clinical Staff Registration
        </h1>
        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Register with your Zambian healthcare facility credentials and medical council license.
          Submissions are verified by the Sentinel administrator before publishing updates.
        </p>
      </div>

      {user && (
        <div className="p-4 rounded bg-[var(--surface-muted)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <User className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
            <span>
              Signed in as <strong>{user.email}</strong>. Submitting will apply for staff verification on this account.
            </span>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] underline shrink-0"
          >
            Sign out to create new account
          </button>
        </div>
      )}

      {/* Main Registration Card */}
      <div className="health-card p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-[var(--border)]">
          <div className="w-10 h-10 rounded bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
            <FileBadge className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-normal text-lg text-[var(--text)]">
              Hospital Affiliation &amp; Medical License
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              All credentials are encrypted and reviewed by administrator prior to approval.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] rounded text-xs text-[var(--danger)] flex items-start gap-2.5" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Personal & Account Details */}
          <div className="space-y-4">
            <h3 className="font-display font-semibold text-sm text-[var(--text)] flex items-center gap-2">
              <User className="w-4 h-4 text-[var(--accent)]" />
              <span>1. Healthcare Professional Details</span>
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label" htmlFor="full-name">
                  Full Name (with professional title)
                </label>
                <input
                  id="full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Dr. Mwamba Banda / Sr. Grace Phiri"
                  className="field-input text-xs"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="work-email">
                  Professional / Work Email
                </label>
                <input
                  id="work-email"
                  type="email"
                  required
                  disabled={Boolean(user)}
                  value={user ? user.email : email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. mwamba.banda@uth.gov.zm"
                  className="field-input text-xs"
                />
              </div>

              {!user && (
                <>
                  <div>
                    <label className="field-label" htmlFor="staff-password">
                      Create Password (10+ characters, mixed case, number &amp; symbol)
                    </label>
                    <input
                      id="staff-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="field-input text-xs"
                    />
                    <PasswordStrengthMeter password={password} email={email} />
                  </div>

                  <div>
                    <label className="field-label" htmlFor="confirm-password">
                      Confirm Password
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="field-input text-xs"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Section 2: Hospital & Facility Affiliation */}
          <div className="space-y-4 pt-4 border-t border-[var(--border)]">
            <h3 className="font-display font-semibold text-sm text-[var(--text)] flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--accent)]" />
              <span>2. Facility &amp; Practice Information</span>
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="hospital-name">
                  Hospital / Clinic / Health Centre Name
                </label>
                <input
                  id="hospital-name"
                  type="text"
                  required
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="e.g. University Teaching Hospital (UTH) / Ndola Teaching Hospital"
                  className="field-input text-xs"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="cadre-select">
                  Clinical Cadre / Professional Role
                </label>
                <select
                  id="cadre-select"
                  value={cadre}
                  onChange={(e) => setCadre(e.target.value)}
                  className="field-input text-xs"
                >
                  {CADRE_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="dept-select">
                  Department / Ward / Specialty
                </label>
                <select
                  id="dept-select"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="field-input text-xs"
                >
                  {DEPARTMENT_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="province-select">
                  Province
                </label>
                <select
                  id="province-select"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="field-input text-xs"
                >
                  {HOSPITAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p} Province
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="district-input">
                  District / Town
                </label>
                <input
                  id="district-input"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Lusaka, Kitwe, Livingstone, Kasama"
                  className="field-input text-xs"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Professional License & Council Credentials */}
          <div className="space-y-4 pt-4 border-t border-[var(--border)]">
            <h3 className="font-display font-semibold text-sm text-[var(--text)] flex items-center gap-2">
              <FileBadge className="w-4 h-4 text-[var(--accent)]" />
              <span>3. Medical Council Registration &amp; Contact</span>
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="field-label" htmlFor="license-number">
                  Medical License / Council Registration ID
                </label>
                <input
                  id="license-number"
                  type="text"
                  required
                  value={medicalLicense}
                  onChange={(e) => setMedicalLicense(e.target.value)}
                  placeholder="e.g. HPCZ-MD-2024-0492 or GNC-RN-18934"
                  className="field-input text-xs font-mono"
                />
                <p className="text-[11px] text-[var(--text-subtle)] mt-1">
                  Health Professions Council of Zambia (HPCZ), General Nursing Council (GNC), or PMRA number.
                </p>
              </div>

              <div>
                <label className="field-label" htmlFor="work-phone">
                  Official Phone / Department Extension
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="work-phone"
                    type="tel"
                    required
                    value={workPhone}
                    onChange={(e) => setWorkPhone(e.target.value)}
                    placeholder="+260 97X XXX XXX / Ext 204"
                    className="field-input text-xs !pl-9"
                  />
                </div>
                <p className="text-[11px] text-[var(--text-subtle)] mt-1">
                  Used by the administrator to verify hospital phone extension.
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="field-label" htmlFor="verification-notes">
                  Additional Verification Notes (optional)
                </label>
                <textarea
                  id="verification-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. In-charge of OPD triaging and night emergency coverage at Lusaka Level 1 Hospital."
                  className="field-input text-xs"
                />
              </div>
            </div>
          </div>

          {/* Ethics & Terms confirmation */}
          <div className="pt-2">
            <label className="flex items-start gap-2.5 text-xs text-[var(--text)] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={termsAgreed}
                onChange={(e) => setTermsAgreed(e.target.checked)}
                className="accent-[#C9A227] mt-0.5"
              />
              <span className="leading-relaxed">
                I hereby certify that I am a practicing healthcare professional registered in Zambia,
                and understand that my account requires administrator review before facility updating
                and callback tools are activated.
              </span>
            </label>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-xs"
            >
              <span>{loading ? 'Submitting Registration…' : 'Submit Clinical Staff Registration'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Footer navigation info */}
      <div className="text-center text-xs text-[var(--text-muted)] space-y-2">
        <p>
          Already have an approved staff account?{' '}
          <Link to="/login/staff" className="text-[var(--accent)] font-semibold hover:underline">
            Clinic Staff Login
          </Link>
        </p>
        <p>
          Patient or family looking for E-Health care?{' '}
          <Link to="/login/individual" className="text-[var(--accent)] hover:underline">
            Individual Patient Login
          </Link>
        </p>
      </div>
    </div>
  )
}
