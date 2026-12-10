import React, { useState, useEffect, useRef, useMemo } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { PWAInstallButton } from './PWAInstallButton.jsx'
import { Search, User, LogOut, Menu, X, Globe, ShieldCheck, ArrowRight, Check } from 'lucide-react'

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
  const [langOpen, setLangOpen] = useState(false)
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
    setLangOpen(false)
    setAccountOpen(false)
  }, [location.pathname])

  // Close popovers on outside click or Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        setLangOpen(false)
        setAccountOpen(false)
        setMobileOpen(false)
      }
    }
    const onClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setSearchOpen(false)
        setLangOpen(false)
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

  // Concise 5-link single-row navigation
  const navItems = useMemo(() => {
    return [
      ['/doctor', 'Doctor'],
      ['/services', 'Services'],
      ['/hospitals', 'Hospitals'],
      ['/remedies', 'Remedies'],
      ['/profile', 'Profile'],
    ]
  }, [])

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
      <nav
        aria-label="Primary navigation"
        className="max-w-[1160px] mx-auto px-4 sm:px-6 h-14 landscape-compact-header flex items-center justify-between gap-8"
      >
        <NavLink
          to="/"
          className="font-display font-bold text-base tracking-tight text-[var(--text)] hover:opacity-75 transition-opacity whitespace-nowrap shrink-0"
          aria-label="Sentinel Home"
        >
          Sentinel
        </NavLink>

        <div className="hidden md:flex items-center gap-7">
          {navItems.map(([to, label]) => (
            <NavLink key={to} to={to} className="nav-link">
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev)
              setLangOpen(false)
              setAccountOpen(false)
              setMobileOpen(false)
            }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded-lg"
            aria-label="Search Sentinel"
            aria-expanded={searchOpen}
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setLangOpen((prev) => !prev)
                setSearchOpen(false)
                setAccountOpen(false)
                setMobileOpen(false)
              }}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors rounded-lg ${
                lang !== 'en' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
              aria-label="Select language"
              aria-expanded={langOpen}
              title="Language"
            >
              <Globe className="w-[17px] h-[17px]" strokeWidth={1.75} />
            </button>

            <AnimatePresence>
              {langOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute right-0 mt-2 w-48 rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-popover)] p-1.5 z-50"
                  role="menu"
                  aria-label="Languages"
                >
                  {languages.map((l) => {
                    const active = lang === l.code
                    return (
                      <button
                        key={l.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        onClick={() => {
                          setLang(l.code)
                          setLangOpen(false)
                        }}
                        className={`w-full flex items-center justify-between px-3 min-h-[38px] rounded-lg text-xs transition-colors text-left ${
                          active
                            ? 'bg-[var(--surface-muted)] font-semibold text-[var(--text)]'
                            : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        <span>{l.native}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                      </button>
                    )
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((prev) => !prev)
                setSearchOpen(false)
                setLangOpen(false)
                setMobileOpen(false)
              }}
              className={`min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors rounded-lg ${
                user ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
              aria-label="Account and settings"
              aria-expanded={accountOpen}
            >
              <User className="w-[17px] h-[17px]" strokeWidth={1.75} />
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
                        <Link
                          to="/profile?tab=account"
                          className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                        >
                          <span>Account Security &amp; Opt Out</span>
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
              setLangOpen(false)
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
            {[...navItems, ['/media', 'Media'], [user ? '/support' : '/about', 'Support']].map(([to, label]) => (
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
