import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import AuthCard from '../components/AuthCard.jsx'
import { User, Building2, ShieldCheck, ArrowRight, Lock, CheckCircle2 } from 'lucide-react'

export default function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const { signInWithEmail, signInWithGoogle, sendVerificationEmail } = useAuth()

  const isIndividualRoute = location.pathname === '/login/individual'
  const isStaffRoute = location.pathname === '/login/staff'
  const isInstitutionRoute = location.pathname === '/login/institution'
  const isLandingSelector = !isIndividualRoute && !isStaffRoute && !isInstitutionRoute

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const requestedPath = location.state?.from?.pathname

  const resolveDestination = (prof, portalType) => {
    const isAdminUser = Boolean(prof?.is_admin)
    if (requestedPath) {
      if (
        !isAdminUser &&
        ['/institutional', '/predict', '/simulate', '/history', '/map', '/admin'].some((p) =>
          requestedPath.startsWith(p)
        )
      ) {
        return '/doctor'
      }
      return requestedPath
    }
    if (portalType === 'institution') return '/institutional'
    if (portalType === 'staff') return '/hospitals'
    return isAdminUser ? '/institutional' : '/doctor'
  }

  const handleSubmit = async (e, portalType) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { data: fbUser, profile: loggedProfile, error: signErr } = await signInWithEmail(email, password)
    setLoading(false)
    if (signErr) {
      setError(signErr.message)
      return
    }

    if (portalType === 'institution' && !loggedProfile?.is_admin && loggedProfile?.role === 'individual') {
      setError('Institutional dashboard access requires an approved health official, researcher, or admin account.')
      return
    }

    if (portalType === 'staff' && !loggedProfile?.staff_verified && !loggedProfile?.is_admin) {
      setError('Clinic staff login requires a verified staff account.')
      return
    }

    if (!fbUser?.emailVerified) {
      await sendVerificationEmail()
      return
    }

    navigate(resolveDestination(loggedProfile, portalType), { replace: true })
  }

  const handleGoogleSignIn = async (portalType) => {
    setError('')
    setLoading(true)
    const { profile: loggedProfile, error: gErr } = await signInWithGoogle()
    setLoading(false)
    if (gErr) {
      setError(gErr.message)
      return
    }

    if (portalType === 'institution' && !loggedProfile?.is_admin) {
      setError('Institutional dashboard access requires verified administrator credentials.')
      return
    }

    navigate(resolveDestination(loggedProfile, portalType), { replace: true })
  }

  // Split-screen landing selector with 2 primary cards + staff link next to terms at bottom
  if (isLandingSelector) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)]">
            Select your authentication portal
          </h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            Choose between the Individual E-Health patient portal or the secure Institutional Forecast dashboard.
          </p>
        </div>

        {/* 2 Primary Distinct Cards */}
        <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
          {/* Card 1: Individual Patient Login */}
          <div className="health-card p-8 flex flex-col justify-between hover:border-[var(--accent)] transition-all">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-md bg-[var(--accent)] text-white flex items-center justify-center shadow-md">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-normal text-xl text-[var(--text)]">
                  Individual Patient Login
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                  For patients and families accessing AI Doctor symptom triage, family health records, and Zambian clinic directories.
                </p>
              </div>
              <div className="space-y-2 pt-2 text-xs text-[var(--text)] font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>AI Doctor &amp; local chat</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>Private family health vault</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>Zambian clinic &amp; remedies directory</span>
                </div>
              </div>
            </div>
            <div className="pt-8">
              <Link
                to="/login/individual"
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <span>Sign in as Individual</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Card 2: Institutional Forecast Login */}
          <div className="health-card p-8 flex flex-col justify-between hover:border-[var(--accent)] transition-all bg-[var(--surface-muted)]">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-md bg-[#1F3D2B] dark:bg-[var(--accent)] text-white flex items-center justify-center shadow-md">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display font-normal text-xl text-[var(--text)]">
                  Institutional Forecast Login
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
                  For Ministry of Health officials, NGOs, and researchers accessing adaptive outbreak forecasts and district mapping.
                </p>
              </div>
              <div className="space-y-2 pt-2 text-xs text-[var(--text)] font-medium">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--text)] shrink-0" />
                  <span>Protected adaptive outbreak modeling</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--text)] shrink-0" />
                  <span>District comparison &amp; SitRep PDF</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--text)] shrink-0" />
                  <span>Isolated institutional reporting</span>
                </div>
              </div>
            </div>
            <div className="pt-8 space-y-2.5">
              <Link
                to="/login/institution"
                className="btn-secondary w-full flex items-center justify-center gap-2 !bg-[#1F3D2B] !border-[#1F3D2B] !text-white hover:!bg-[#3D3D3A] dark:!bg-[var(--accent)] dark:!border-[var(--accent)] dark:hover:!bg-[var(--accent-hover)]"
              >
                <span>Sign in to Institutional Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/pilot"
                className="block text-center text-xs font-medium text-[var(--accent)] hover:underline"
              >
                New NGO or health office? Request a pilot →
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom footer with Staff login link next to terms */}
        <div className="pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <span>
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-[var(--accent)] font-medium hover:underline">
              Create an account
            </Link>
          </span>
          <div className="flex items-center gap-3">
            <Link to="/login/staff" className="text-[var(--text)] font-medium hover:underline inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Clinic Staff Login</span>
            </Link>
            <span>·</span>
            <Link to="/signup/staff" className="text-[var(--accent)] font-medium hover:underline">
              Register as Staff
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:underline">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Dedicated single authentication form
  const portalTitle = isIndividualRoute
    ? 'Individual Patient Login'
    : isStaffRoute
    ? 'Clinic Staff Login'
    : 'Institutional Forecast Portal Login'
  const portalSubtitle = isIndividualRoute
    ? 'Access your personal health profile and AI Doctor consultations.'
    : isStaffRoute
    ? 'Access facility verification tools and staff management.'
    : 'Access secure adaptive outbreak forecasting and district reports.'
  const portalType = isIndividualRoute ? 'individual' : isStaffRoute ? 'staff' : 'institution'

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <AuthCard title={portalTitle} subtitle={portalSubtitle}>
        <div className="space-y-4">
          {portalType === 'institution' && (
            <div className="p-3 bg-[var(--surface-muted)] border border-[var(--border)] rounded flex items-start gap-2.5 text-xs text-[var(--text-muted)]">
              <Lock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <span>
                <strong>Institutional Notice:</strong> Restricted to health officials, researchers, and administrators. Admin console access (`/admin`) remains strictly restricted to super administrators.
              </span>
            </div>
          )}

          {portalType === 'staff' && (
            <div className="p-3 bg-[var(--warning-soft)] border border-[rgba(var(--warning-rgb),0.28)] rounded space-y-1.5 text-xs text-[var(--warning)]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Staff Portal:</strong> For verified hospital, clinic, and pharmacy personnel.
                </span>
              </div>
              <div className="pl-6.5 text-[11px] text-[var(--warning)]">
                New clinical staff member?{' '}
                <Link to="/signup/staff" className="font-semibold text-[var(--accent-hover)] dark:text-[#34D399] hover:underline">
                  Register hospital credentials &amp; license →
                </Link>
              </div>
            </div>
          )}

          {/* Continue with Google button specifically for Individual Login */}
          {portalType === 'individual' && (
            <>
              <button
                type="button"
                onClick={() => handleGoogleSignIn(portalType)}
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

              <div className="relative flex items-center justify-center my-4">
                <div className="border-t border-[var(--border)] w-full" />
                <span className="bg-[var(--surface)] px-3 text-xs font-mono text-[var(--text-subtle)] absolute">
                  or with email
                </span>
              </div>
            </>
          )}

          <form onSubmit={(e) => handleSubmit(e, portalType)} className="space-y-4">
            <div>
              <label className="field-label" htmlFor="email">
                Email address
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
                autoComplete="current-password"
                className="field-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {error && (
              <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-3 rounded border border-[rgba(var(--danger-rgb),0.25)]" role="alert">
                {error}
              </p>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in…' : portalTitle}
            </button>
          </form>
        </div>

        <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
          <Link to="/login" className="text-[var(--text-muted)] hover:text-[var(--text)]">
            ← Back to portal selection
          </Link>
          <div className="flex gap-2">
            {!isIndividualRoute && (
              <Link to="/login/individual" className="text-[var(--accent)] hover:underline">
                Individual
              </Link>
            )}
            {!isStaffRoute && (
              <Link to="/login/staff" className="text-[var(--accent)] hover:underline">
                Staff
              </Link>
            )}
            {!isInstitutionRoute && (
              <Link to="/login/institution" className="text-[var(--accent)] hover:underline">
                Institution
              </Link>
            )}
          </div>
        </div>
      </AuthCard>
    </div>
  )
}
