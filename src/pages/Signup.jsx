import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth, PREDICTIVE_ROLES } from '../lib/AuthContext.jsx'
import { submitStaffApplication } from '../lib/firestoreDb.js'
import { assertNoScriptInjection, validatePasswordStrength } from '../lib/security.js'
import AuthCard from '../components/AuthCard.jsx'
import { PasswordStrengthMeter } from '../components/PasswordStrengthMeter.jsx'

const ROLE_OPTIONS = [
  {
    id: 'individual',
    title: 'Individual (E-Health)',
    desc: 'Free access to AI Doctor, vitals & triage, hospitals directory, and natural remedies checker.',
  },
  {
    id: 'health_official',
    title: 'Health official',
    desc: 'Full E-Health plus adaptive predictive outbreak modeling & spatial density tools.',
  },
  {
    id: 'ngo',
    title: 'NGO / Relief team',
    desc: 'Full E-Health plus adaptive outbreak forecasts for community field planning.',
  },
  {
    id: 'researcher',
    title: 'Researcher / Epidemiologist',
    desc: 'Full E-Health plus the adaptive outbreak simulation engine, solvers, and historical run logs.',
  },
  {
    id: 'clinical_staff',
    title: 'Clinical Staff / Hospital Personnel',
    desc: 'For hospital, clinic, and pharmacy personnel to update facility info and respond to clinic callbacks. Requires admin approval.',
  },
]

export default function Signup() {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('individual')
  const [organization, setOrganization] = useState('')
  const [credentialId, setCredentialId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { signUpWithEmail, signInWithGoogle } = useAuth()
  const navigate = useNavigate()

  const needsOrgDetails = PREDICTIVE_ROLES.includes(role) || role === 'clinical_staff'

  const routeAfterAuth = (prof) => {
    const isAdminUser = Boolean(prof?.is_admin)
    navigate(isAdminUser ? '/institutional' : '/doctor')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      assertNoScriptInjection({ username, email, organization, credentialId })
    } catch (secErr) {
      setError(secErr.message)
      return
    }
    const strength = validatePasswordStrength(password, email)
    if (!strength.valid) {
      setError(strength.errors[0] || 'Please choose a stronger password (10+ characters with upper, lower, number, and symbol).')
      return
    }
    if (needsOrgDetails && !organization.trim()) {
      setError('Please provide your health department, NGO, or research institution name.')
      return
    }
    setLoading(true)
    const { data: createdUser, profile: createdProfile, error: signErr } = await signUpWithEmail(
      email,
      password,
      username,
      {
        role,
        organization,
        credential_id: credentialId,
      }
    )
    if (signErr) {
      setLoading(false)
      setError(signErr.message)
      return
    }
    if (role === 'clinical_staff' && createdUser?.uid) {
      try {
        await submitStaffApplication(createdUser.uid, {
          full_name: username.trim() || email.split('@')[0],
          email: email.trim(),
          hospital_name: organization.trim(),
          cadre: 'Clinical Staff',
          department: '',
          province: '',
          district: '',
          medical_license: credentialId.trim() || 'Pending credential',
          work_phone: '',
          verification_notes: 'Submitted via general signup form.',
        })
      } catch {
        // profile still has role clinical_staff as fallback
      }
    }
    setLoading(false)
    if (createdUser?.emailVerified) {
      routeAfterAuth(createdProfile)
    }
  }

  const handleGoogleSignIn = async () => {
    setError('')
    if (needsOrgDetails && !organization.trim()) {
      setError('Enter your institution or NGO name below before continuing with Google.')
      return
    }
    setLoading(true)
    const { profile: createdProfile, error: gErr } = await signInWithGoogle({
      role,
      organization,
      credential_id: credentialId,
    })
    setLoading(false)
    if (gErr) {
      setError(gErr.message)
      return
    }
    routeAfterAuth(createdProfile)
  }

  return (
    <AuthCard
      title="Create account"
      subtitle="Choose an Individual E-Health account or register as a Health Official, NGO, or Researcher."
    >
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="field-label">Account type</label>
          <div className="grid grid-cols-1 gap-2">
            {ROLE_OPTIONS.map((opt) => (
              <label
                key={opt.id}
                className={`p-2.5 rounded-md border text-xs cursor-pointer transition-colors block ${
                  role === opt.id
                    ? 'border-[#C9A227] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="account-role"
                    value={opt.id}
                    checked={role === opt.id}
                    onChange={() => setRole(opt.id)}
                    className="accent-[#C9A227]"
                  />
                  <span className="font-semibold text-[var(--text)]">{opt.title}</span>
                </div>
                <p className="text-[var(--text-muted)] mt-1 pl-5">{opt.desc}</p>
              </label>
            ))}
          </div>
        </div>

        {needsOrgDetails && (
          <div className="space-y-3 p-3 bg-[var(--surface-muted)] border border-[var(--border)] rounded-md">
            <div>
              <label className="field-label" htmlFor="org-name">
                Organization / Institution
              </label>
              <input
                id="org-name"
                type="text"
                required
                className="field-input text-xs"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Ministry of Health, Red Cross, University Research Unit"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="cred-id">
                Credential / Staff ID (optional)
              </label>
              <input
                id="cred-id"
                type="text"
                className="field-input text-xs font-mono"
                value={credentialId}
                onChange={(e) => setCredentialId(e.target.value)}
                placeholder="e.g. MOH-2025-884"
              />
              <p className="text-[11px] text-[var(--text-subtle)] mt-1">
                New institutional accounts start with E-Health access only. Access to Sentinel Predict and facility staff verification require administrator review and approval.
              </p>
            </div>
            {role === 'clinical_staff' && (
              <div className="p-2.5 rounded bg-[var(--warning-soft)] border border-[rgba(var(--warning-rgb),0.28)] text-xs text-[var(--warning)] flex items-center justify-between gap-2">
                <span>Want to submit full medical council license and hospital credentials?</span>
                <Link to="/signup/staff" className="font-semibold text-[var(--accent-hover)] dark:text-[#34D399] hover:underline shrink-0">
                  Open Staff Form →
                </Link>
              </div>
            )}
          </div>
        )}

        {role === 'individual' && (
          <>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="btn-secondary w-full"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.4l3.7 2.9C6.5 7.4 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.7c-.2-.7-.4-1.5-.4-2.7 0-1.1.2-1.9.4-2.7L1.9 6.4C.7 8.8 0 10.8 0 12s.7 3.2 1.9 5.6l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.8-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.3L1.9 16c1.8 3.8 5.6 7 10.1 7z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center justify-center my-3">
              <div className="border-t border-[var(--border)] w-full" />
              <span className="bg-[var(--surface)] px-3 text-xs font-mono text-[var(--text-subtle)] absolute">
                or with email
              </span>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="field-label" htmlFor="username">
              Name
            </label>
            <input
              id="username"
              type="text"
              required
              className="field-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Chanda Mwamba"
            />
          </div>
          <div>
            <label className="field-label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="10+ chars, upper, lower, number, symbol"
            />
            <PasswordStrengthMeter password={password} email={email} />
          </div>
          {error && (
            <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-2.5 rounded-md border border-[rgba(var(--danger-rgb),0.28)]" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
          <p className="text-[11px] text-[var(--text-subtle)] text-center">
            By creating an account, you agree to the{' '}
            <Link to="/terms" className="text-[var(--accent-text)] font-medium hover:underline">
              Sentinel Terms of Service
            </Link>
            .
          </p>
        </form>
      </div>

      <p className="text-sm text-[var(--text-muted)] mt-5 text-center">
        Already registered?{' '}
        <Link to="/login" className="text-[var(--accent-text)] font-medium hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  )
}
