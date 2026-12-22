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
  Sun,
  Moon,
  Megaphone,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useTheme } from '../lib/theme.jsx'
import { isPredictiveSubdomainHost } from '../lib/predictivePortal.js'
import { SentinelLogo } from './SentinelLogo.jsx'

const BASE_SUB_ITEMS = [
  { to: '/institutional', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/institutional/simulate', label: 'Outbreak Simulator', icon: Activity },
  { to: '/institutional/map', label: 'Spatial Map', icon: Compass },
  { to: '/institutional/history', label: 'Run Archive', icon: History },
  { to: '/institutional/publish', label: 'Publish Alerts', icon: Megaphone },
]

export function PredictiveSubNav() {
  const { user, profile, isAdmin, canAccessPredictor, signOut } = useAuth()
  const { resolvedTheme, cycleMode } = useTheme()
  const navigate = useNavigate()
  const onSubdomain = isPredictiveSubdomainHost()

  if (!user || !canAccessPredictor) return null

  const subItems = isAdmin
    ? [...BASE_SUB_ITEMS, { to: '/admin', label: 'Admin Console', icon: Sliders }]
    : BASE_SUB_ITEMS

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
            <SentinelLogo size={20} className="text-[var(--text)]" />
            <div className="flex items-center gap-2">
              <span className="font-display font-normal text-sm tracking-[0.04em] uppercase text-[var(--text)] whitespace-nowrap">
                Sentinel Institutional
              </span>
              {isAdmin && (
                <span className="text-[11px] font-mono text-[var(--accent-text)] uppercase hidden sm:inline">
                  Admin
                </span>
              )}
              {onSubdomain && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-subtle)]">
                  <Globe className="w-3 h-3" />
                  Isolated
                </span>
              )}
            </div>
          </Link>

          <nav aria-label="Institutional navigation" className="flex items-center gap-1">
            {subItems.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-sm text-xs font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'border-[#C9A227] text-[var(--text)]'
                      : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden lg:inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)] px-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
            <span>
              {profile?.username || user.email?.split('@')[0]} · {isAdmin ? 'Admin' : 'Verified Institution'}
            </span>
          </span>
          <button
            type="button"
            onClick={cycleMode}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-sm text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors"
            aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-2.5 min-h-[40px] rounded-sm text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
          <Link
            to="/?portal=main"
            className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] px-2 min-h-[40px] inline-flex items-center whitespace-nowrap border-l border-[var(--border)] pl-3"
          >
            Standard Portal
          </Link>
        </div>
      </div>
    </header>
  )
}
