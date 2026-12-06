import React from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert, Stethoscope, Building2, Leaf, Activity } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'

function Loading() {
  return (
    <div className="min-h-[50vh] flex items-center justify-center text-neutral-600 font-mono text-sm">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin" />
        <span>Verifying session…</span>
      </div>
    </div>
  )
}

export function RequireAuth({ children }) {
  const { loading, user } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

export function RequirePredictiveRole({ children }) {
  return <RequireAdmin>{children}</RequireAdmin>
}

export function RequireAdmin({ children }) {
  const { loading, user, isAdmin, roleLabel } = useAuth()
  const location = useLocation()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16">
        <div className="health-card p-8 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-[var(--danger)] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <span className="text-xs font-mono text-[var(--text-subtle)]">
                Access Denied · Account tier: {roleLabel}
              </span>
              <h1 className="font-display font-bold text-2xl text-[var(--text)]">
                Admin-level authentication required
              </h1>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                The Institutional SEIRD Dashboard, outbreak modeling tools, and administrative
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
