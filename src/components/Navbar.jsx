import React, { useState, useEffect, useRef, useMemo } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { PWAInstallButton } from './PWAInstallButton.jsx'
import { Search, User, LogOut, Menu, X, Globe, ShieldCheck, ArrowRight } from 'lucide-react'

const BASE_QUICK_SEARCH_ITEMS = [
  { label: 'AI Doctor & Local Chatbot', to: '/doctor', keywords: 'doctor symptom chat fever cough malaria' },
  { label: 'Health Services (Triage, Vitals, First Aid)', to: '/services', keywords: 'triage bmi bp meds ors maternal first aid' },
  { label: 'Patient & Family Medical Profile', to: '/profile', keywords: 'profile medical history family under-5 vaccine vault' },
  { label: 'Zambian Hospitals & Clinics Directory', to: '/hospitals', keywords: 'hospital clinic pharmacy verify staff callback map' },
  { label: 'Natural Remedies Safety Checker', to: '/remedies', keywords: 'remedies herbs ginger moringa interactions' },
  { label: 'Public Health Media & IEC Gallery', to: '/media', keywords: 'media posters bemba nyanja tonga outreach' },
  { label: 'Membership & Plans', to: '/subscribe', keywords: 'subscribe pro voucher membership' },
  { label: 'About & Support', to: '/about', keywords: 'about support help contact' },
  { label: 'Terms of Service', to: '/terms', keywords: 'terms legal privacy disclaimer policy' },
]

export default function Navbar() {
  const {
    user,
    profile,
    isSubscribed,
    isAdmin,
    isVerifiedStaff,
    canAccessPredictor,
    roleLabel,
    signOut,
    signInWithGoogle,
  } = useAuth()
  const { lang, setLang, languages } = useLanguage()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const headerRef = useRef(null)
  const searchInputRef = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false)
    setSearchOpen(false)
    setAccountOpen(false)
  }, [location.pathname])

  // Close popovers on outside click or Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setAccountOpen(false)
        setMobileOpen(false)
      }
    }
    const onClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchOpen(false)
        setAccountOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onClickOutside)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onClickOutside)
    }
  }, [])

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [searchOpen])

  const handleSignOut = async () => {
    await signOut()
    setAccountOpen(false)
    setMobileOpen(false)
    navigate('/login')
  }

  // Clean, concise Apple-style single-row consumer E-Health menu
  const navItems = useMemo(() => {
    return [
      ['/doctor', 'Doctor'],
      ['/services', 'Services'],
      ['/profile', 'Profile'],
      ['/hospitals', 'Hospitals'],
      ['/remedies', 'Remedies'],
      ['/media', 'Media'],
      [user ? '/support' : '/about', 'Support'],
    ]
  }, [user])

  const searchItems = useMemo(() => {
    const list = [...BASE_QUICK_SEARCH_ITEMS]
    if (isAdmin) {
      list.push(
        { label: 'Institutional SEIRD Dashboard', to: '/institutional', keywords: 'institutional seird predict dashboard outbreak map simulate' },
        { label: 'Admin Console (Staff & Institutional Queue)', to: '/admin', keywords: 'admin verify staff facility approval' }
      )
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list.slice(0, 6)
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    )
  }, [isAdmin, searchQuery])

  return (
    <header ref={headerRef} className="nav-shell" data-scrolled={scrolled ? 'true' : 'false'}>
      {/* Single centered bar matching minimal Apple navigation */}
      <nav
        aria-label="Primary navigation"
        className="max-w-[1040px] mx-auto px-4 h-12 landscape-compact-header flex items-center justify-between md:justify-center md:gap-7"
      >
        <NavLink
          to="/"
          className="flex items-center gap-2 shrink-0 min-h-[44px] min-w-[44px] justify-center text-[var(--text)] hover:opacity-80 transition-opacity"
          aria-label="Sentinel Home"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect width="24" height="24" rx="6" fill="#0F1714" />
            <circle cx="12" cy="12" r="6.5" stroke="#FFFFFF" strokeWidth="1.6" />
            <circle cx="12" cy="12" r="2" fill="#10B981" />
            <path
              d="M12 3.5v2.4M12 18.1v2.4M3.5 12h2.4M18.1 12h2.4"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <span className="md:hidden font-display font-semibold text-sm tracking-tight">Sentinel</span>
        </NavLink>

        {/* Centered single-row text links on desktop/tablet */}
        <div className="hidden md:flex items-center gap-6 lg:gap-7">
          {navItems.map(([to, label]) => (
            <NavLink key={to} to={to} className="nav-link">
              {label}
            </NavLink>
          ))}
        </div>

        {/* Utility icons on right (Search + Account) */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev)
              setAccountOpen(false)
              setMobileOpen(false)
            }}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded-lg"
            aria-label="Search Sentinel"
            aria-expanded={searchOpen}
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((prev) => !prev)
                setSearchOpen(false)
                setMobileOpen(false)
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded-lg relative"
              aria-label="Account and settings"
              aria-expanded={accountOpen}
            >
              <User className="w-[17px] h-[17px]" strokeWidth={1.75} />
              {user && (
                <span
                  aria-hidden="true"
                  className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--surface)]"
                />
              )}
            </button>

            <AnimatePresence>
              {accountOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 mt-2 w-72 rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-popover)] p-4 space-y-3 z-50"
                >
                  {user ? (
                    <>
                      <div className="pb-3 border-b border-[var(--border)] space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold text-sm text-[var(--text)] truncate">
                            {profile?.username || user.email?.split('@')[0]}
                          </span>
                          {isSubscribed && (
                            <span className="status-badge status-badge--accent">Pro</span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                            {roleLabel}
                          </span>
                          {isVerifiedStaff && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--accent)]">
                              <ShieldCheck className="w-3 h-3" /> Verified Staff
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5 text-sm">
                        <Link
                          to="/profile"
                          className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                        >
                          <span>Patient &amp; Family Profile</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        </Link>
                        <Link
                          to="/subscribe"
                          className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                        >
                          <span>Membership</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        </Link>
                        {isAdmin && (
                          <>
                            <Link
                              to="/institutional"
                              className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                            >
                              <span>Institutional Dashboard</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                            </Link>
                            <Link
                              to="/admin"
                              className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--accent-soft)] text-[var(--accent-hover)] font-medium"
                            >
                              <span>Admin Console</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2 pb-3 border-b border-[var(--border)]">
                      <p className="text-xs text-[var(--text-muted)]">
                        Sign in to your account.
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <Link to="/login/individual" className="btn-secondary text-xs">
                          Individual Login
                        </Link>
                        <Link to="/login/institution" className="btn-secondary text-xs font-semibold !bg-neutral-900 !text-white hover:!bg-neutral-800">
                          Institution Login
                        </Link>
                      </div>
                      <div className="pt-1">
                        <Link to="/signup" className="text-xs text-[var(--accent)] font-medium hover:underline block text-center">
                          Create a new account →
                        </Link>
                      </div>
                    </div>
                  )}

                  <div className="pt-1 space-y-2">
                    <label className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)] px-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="w-3.5 h-3.5" /> Language
                      </span>
                      <select
                        value={lang}
                        onChange={(e) => setLang(e.target.value)}
                        aria-label="Select language"
                        className="min-h-[36px] px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] outline-none"
                      >
                        {languages.map((l) => (
                          <option key={l.code} value={l.code}>
                            {l.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <PWAInstallButton compact />
                    {user && (
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="w-full flex items-center gap-2 px-2.5 min-h-[40px] rounded-lg text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign out</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            type="button"
            className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--text)] rounded-lg hover:bg-[var(--surface-muted)]"
            onClick={() => {
              setMobileOpen((o) => !o)
              setSearchOpen(false)
              setAccountOpen(false)
            }}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* Apple-style Minimal Spotlight Search Drawer */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[var(--surface)] border-t border-[var(--border)] shadow-lg"
          >
            <div className="max-w-[680px] mx-auto px-4 py-5 space-y-3">
              <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2">
                <Search className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Sentinel pages, clinics, remedies, or profile…"
                  className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none min-h-[36px]"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-subtle)] hover:text-[var(--text)]"
                  aria-label="Close search"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[var(--text-subtle)] px-1">
                  Quick Links
                </div>
                {searchItems.map((item) => (
                  <button
                    key={item.to}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false)
                      setSearchQuery('')
                      navigate(item.to)
                    }}
                    className="w-full flex items-center justify-between px-2.5 min-h-[40px] rounded-lg text-sm text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors text-left"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                  </button>
                ))}
                {searchItems.length === 0 && (
                  <p className="text-xs text-[var(--text-muted)] px-2 py-2">
                    No matching Sentinel sections found.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden bg-[var(--surface)] border-t border-[var(--border)] px-5 pb-5 pt-2 flex flex-col gap-0.5 max-h-[75dvh] overflow-y-auto shadow-lg"
          >
            {navItems.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                className="nav-link w-full justify-start text-sm"
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </NavLink>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
