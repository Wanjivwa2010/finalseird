import React from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  Compass,
  History,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sliders,
  Globe,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { isPredictiveSubdomainHost } from '../lib/predictivePortal.js'

const SUB_ITEMS = [
  { to: '/institutional', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/institutional/simulate', label: 'SEIRD Simulator', icon: Activity },
  { to: '/institutional/map', label: 'Spatial Map', icon: Compass },
  { to: '/institutional/history', label: 'Run Archive', icon: History },
  { to: '/admin', label: 'Admin Console', icon: Sliders },
]

export function PredictiveSubNav() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()
  const onSubdomain = isPredictiveSubdomainHost()

  if (!user || !isAdmin) return null

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  return (
    <header className="nav-shell">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 min-h-[52px] py-1.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
          <Link
            to="/institutional"
            className="flex items-center gap-2 shrink-0 pr-3 border-r border-[var(--border)] min-h-[40px]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect width="24" height="24" rx="6" fill="#0B1310" />
              <path
                d="M4 15l4.5-4.5 3.5 3.5 5-6 3 3"
                stroke="#10B981"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-sm tracking-tight text-[var(--text)] whitespace-nowrap">
                Sentinel Institutional
              </span>
              <span className="text-[10px] font-mono text-[var(--accent)] uppercase hidden sm:inline">
                Admin
              </span>
              {onSubdomain && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-subtle)]">
                  <Globe className="w-3 h-3" />
                  Isolated
                </span>
              )}
            </div>
          </Link>

          <nav aria-label="Institutional navigation" className="flex items-center gap-1">
            {SUB_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)] px-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{profile?.username || user.email?.split('@')[0]} · Admin</span>
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-lg text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
          <Link
            to="/?portal=main"
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] px-2 min-h-[36px] inline-flex items-center whitespace-nowrap border-l border-[var(--border)] pl-3"
          >
            Standard Portal
          </Link>
        </div>
      </div>
    </header>
  )
}
