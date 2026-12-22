import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert, Stethoscope, Building2, Leaf, Activity } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { PageLoader } from './PageLoader.jsx'

function Loading() {
  return <PageLoader label="Verifying session…" />
}

export function RequireAuth({ children }) {
  const { loading, user, requiresEmailVerification } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user || requiresEmailVerification) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

export function RequirePredictiveRole({ children }) {
  const { loading, user, requiresEmailVerification, canAccessPredictor, isPredictivePending, roleLabel } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user || requiresEmailVerification) return <Navigate to="/login/institution" state={{ from: location }} replace />

  if (!canAccessPredictor) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="health-card p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.2)] text-[var(--warning)] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-[var(--text-subtle)]">
                {isPredictivePending ? 'Pending Verification' : 'Institutional Access Required'} · Account tier: {roleLabel}
              </span>
              <h1 className="font-display font-normal text-2xl text-[var(--text)]">
                {isPredictivePending
                  ? 'Institutional approval pending'
                  : 'Approved NGO or health-office account required'}
              </h1>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                {isPredictivePending
                  ? 'Your Health Official, NGO, or Researcher account is awaiting administrator verification. Once approved, you can run outbreak forecasts, compare scenarios, and export district PDF briefs here.'
                  : 'The Institutional Forecast Dashboard is reserved for verified health officials, NGOs, and researchers. Request a pilot walkthrough to onboard your organization.'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap gap-2.5">
            {!isPredictivePending && (
              <Link to="/pilot" className="btn-primary text-xs">
                <span>Request NGO / Health Office pilot</span>
              </Link>
            )}
            <Link to="/institutions" className="btn-secondary text-xs">
              <span>Model overview &amp; screenshots</span>
            </Link>
            <Link to="/doctor" className="btn-secondary text-xs">
              <Stethoscope className="w-4 h-4 text-[var(--accent)]" />
              <span>AI Doctor</span>
            </Link>
            <Link to="/services" className="btn-secondary text-xs">
              <Activity className="w-4 h-4 text-[var(--accent)]" />
              <span>Health Services</span>
            </Link>
            <Link to="/hospitals" className="btn-secondary text-xs">
              <Building2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Hospitals</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children
}

export function RequireAdmin({ children }) {
  const { loading, user, requiresEmailVerification, isAdmin, roleLabel } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user || requiresEmailVerification) return <Navigate to="/login" state={{ from: location }} replace />

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="health-card p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-[var(--danger)] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-[var(--text-subtle)]">
                Access Denied · Account tier: {roleLabel}
              </span>
              <h1 className="font-display font-normal text-2xl text-[var(--text)]">
                Admin-level authentication required
              </h1>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                The Institutional Forecast Dashboard, outbreak modeling tools, and administrative
                consoles are strictly isolated from the standard user portal and require
                administrator-level privileges.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap gap-2.5">
            <Link to="/doctor" className="btn-primary text-xs">
              <Stethoscope className="w-4 h-4" />
              <span>AI Doctor</span>
            </Link>
            <Link to="/services" className="btn-secondary text-xs">
              <Activity className="w-4 h-4 text-[var(--accent)]" />
              <span>Health Services</span>
            </Link>
            <Link to="/hospitals" className="btn-secondary text-xs">
              <Building2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Hospitals</span>
            </Link>
            <Link to="/remedies" className="btn-secondary text-xs">
              <Leaf className="w-4 h-4 text-[var(--accent)]" />
              <span>Natural Remedies</span>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return children
}
