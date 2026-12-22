import React, { useState, useEffect, useRef, useMemo } from 'react'
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { useTheme } from '../lib/theme.jsx'
import { PWAInstallButton } from './PWAInstallButton.jsx'
import { SentinelLogo } from './SentinelLogo.jsx'
import { Search, User, LogOut, Menu, X, Globe, ShieldCheck, ArrowRight, Check, Sun, Moon, Monitor, QrCode } from 'lucide-react'

const BASE_QUICK_SEARCH_ITEMS = [
  { label: 'Outbreak Alerts & Health Articles', to: '/bulletins', keywords: 'outbreak announcement health article alert cholera malaria ministry clinic' },
  { label: 'Clinic Visit QR Card (Auto Online / Offline)', to: '/visit-card', keywords: 'qr code visit card clinic summary emergency allergies offline scan' },
  { label: 'AI Doctor & Local Chatbot', to: '/doctor', keywords: 'doctor symptom chat fever cough malaria' },
  { label: 'Health Services (Triage, Vitals, First Aid)', to: '/services', keywords: 'triage bmi bp meds ors maternal first aid' },
  { label: 'Patient & Family Medical Profile', to: '/profile', keywords: 'profile medical history family under-5 vaccine vault' },
  { label: 'Zambian Hospitals & Clinics Directory', to: '/hospitals', keywords: 'hospital clinic pharmacy verify staff callback map' },
  { label: 'Natural Remedies Safety Checker', to: '/remedies', keywords: 'remedies herbs ginger moringa interactions' },
  { label: 'Public Health Media & IEC Gallery', to: '/media', keywords: 'media posters bemba nyanja tonga outreach' },
  { label: 'Institutions & Predictive SEIRD Model', to: '/institutions', keywords: 'institutions predictive model seird outbreak forecasting screenshots pilot access' },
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
    canPublishBulletins,
    roleLabel,
    signOut,
    signInWithGoogle,
  } = useAuth()
  const { lang, setLang, t, languages } = useLanguage()
  const { mode, resolvedTheme, setMode, cycleMode } = useTheme()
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

  // Concise single-row navigation
  const navItems = useMemo(() => {
    return [
      ['/doctor', t('nav_doctor')],
      ['/services', t('nav_services')],
      ['/hospitals', t('nav_hospitals')],
      ['/remedies', t('nav_remedies')],
      ['/bulletins', 'Alerts'],
      ['/institutions', 'Institutions'],
      ['/profile', t('nav_profile')],
    ]
  }, [t])

  const searchItems = useMemo(() => {
    const list = [...BASE_QUICK_SEARCH_ITEMS]
    if (canPublishBulletins) {
      list.push({
        label: 'Publish Outbreak Alerts & Articles',
        to: canAccessPredictor ? '/institutional/publish' : '/bulletins',
        keywords: 'publish outbreak announcement article bulletin',
      })
    }
    if (isAdmin) {
      list.push(
        { label: 'Institutional Forecast Dashboard', to: '/institutional', keywords: 'institutional forecast predict dashboard outbreak map simulate' },
        { label: 'Admin Console (Staff & Institutional Queue)', to: '/admin', keywords: 'admin verify staff facility approval pilot' }
      )
    }
    const q = searchQuery.trim().toLowerCase()
    if (!q) return list.slice(0, 6)
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    )
  }, [isAdmin, canPublishBulletins, canAccessPredictor, searchQuery])

  const isLandingHero = location.pathname === '/'

  return (
    <header
      ref={headerRef}
      className={`nav-shell ${isLandingHero ? 'fixed inset-x-0 top-0' : ''}`}
      data-scrolled={scrolled ? 'true' : 'false'}
      data-overlay={isLandingHero ? 'true' : 'false'}
    >
      <nav
        aria-label="Primary navigation"
        className="max-w-[1440px] mx-auto px-3 sm:px-8 lg:px-12 xl:px-16 h-14 landscape-compact-header flex items-center justify-between gap-2 sm:gap-4 lg:gap-6"
      >
        <NavLink
          to="/"
          className="inline-flex items-center gap-1.5 sm:gap-2.5 font-display text-sm sm:text-base tracking-[0.08em] sm:tracking-[0.14em] uppercase text-[var(--text)] hover:text-[var(--accent-text)] transition-colors whitespace-nowrap shrink-0"
          aria-label="Sentinel Home"
        >
          <SentinelLogo size={18} className="sm:w-5 sm:h-5" />
          <span>Sentinel</span>
        </NavLink>

        <div className="hidden lg:flex items-center gap-4 xl:gap-6">
          {navItems.map(([to, label]) => (
            <NavLink key={to} to={to} className="nav-link">
              {label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-0 sm:gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev)
              setLangOpen(false)
              setAccountOpen(false)
              setMobileOpen(false)
            }}
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded-lg"
            aria-label="Search Sentinel"
            aria-expanded={searchOpen}
          >
            <Search className="w-[17px] h-[17px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={cycleMode}
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded-lg"
            aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-[17px] h-[17px]" strokeWidth={1.75} />
            ) : (
              <Moon className="w-[17px] h-[17px]" strokeWidth={1.75} />
            )}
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
              className={`min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors rounded-lg ${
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
              className={`min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors rounded-lg ${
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
                        </div>
                        <div className="text-xs text-[var(--text-muted)] truncate">{user.email}</div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                            {roleLabel}{isSubscribed ? ' · Pro' : ''}
                          </span>
                          {isVerifiedStaff && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--accent-text)]">
                              <ShieldCheck className="w-3 h-3" /> Verified Staff
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="space-y-0.5 text-sm">
                        <Link
                          to="/visit-card"
                          className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)] font-medium"
                        >
                          <span className="inline-flex items-center gap-2">
                            <QrCode className="w-3.5 h-3.5 text-[var(--accent)]" />
                            <span>Clinic Visit QR Card</span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        </Link>
                        <Link
                          to="/bulletins"
                          className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                        >
                          <span>Outbreak Alerts &amp; Articles</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                        </Link>
                        {canPublishBulletins && (
                          <Link
                            to={canAccessPredictor ? '/institutional/publish' : '/bulletins'}
                            className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--accent-text)] font-medium"
                          >
                            <span>Publish Alerts &amp; Articles</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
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
                        {(canAccessPredictor || isAdmin) && (
                          <Link
                            to="/institutional"
                            className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--surface-muted)] text-[var(--text)]"
                          >
                            <span>Institutional Dashboard</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                          </Link>
                        )}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center justify-between px-2.5 min-h-[40px] rounded-lg hover:bg-[var(--accent-soft)] text-[var(--accent-hover)] font-medium"
                          >
                            <span>Admin Console</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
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
                        <Link to="/login/institution" className="btn-secondary text-xs font-semibold !bg-[#1F3D2B] !text-[#EDE6DB] !border-[#1F3D2B] hover:!bg-[var(--accent)] hover:!border-[var(--accent)] dark:!bg-[var(--accent)] dark:!border-[var(--accent)] dark:hover:!bg-[var(--accent-hover)]">
                          Institution Login
                        </Link>
                      </div>
                      <div className="pt-1 flex items-center justify-between text-xs">
                        <Link to="/signup" className="text-[var(--accent)] font-medium hover:underline">
                          Create account →
                        </Link>
                        <Link to="/institutions" className="text-[var(--text-muted)] hover:text-[var(--text)] hover:underline">
                          Model overview
                        </Link>
                      </div>
                      <Link
                        to="/visit-card"
                        className="mt-1 flex items-center justify-between px-2.5 min-h-[40px] rounded-lg bg-[var(--bg)] border border-[var(--border)] hover:bg-[var(--surface-muted)] text-xs font-medium text-[var(--text)]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <QrCode className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>Clinic Visit QR Card</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                      </Link>
                    </div>
                  )}

                  <div className="pt-2 border-t border-[var(--border)] space-y-1.5">
                    <span className="text-[11px] font-medium text-[var(--text-subtle)] block px-0.5">
                      Appearance
                    </span>
                    <div
                      role="radiogroup"
                      aria-label="Theme mode"
                      className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]"
                    >
                      {[
                        { id: 'system', label: 'System', Icon: Monitor },
                        { id: 'light', label: 'Light', Icon: Sun },
                        { id: 'dark', label: 'Dark', Icon: Moon },
                      ].map(({ id, label, Icon }) => {
                        const active = mode === id
                        return (
                          <button
                            key={id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setMode(id)}
                            className={`flex items-center justify-center gap-1 min-h-[30px] rounded-md text-[11px] font-medium transition-colors ${
                              active
                                ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs border border-[var(--border)]'
                                : 'text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent'
                            }`}
                          >
                            <Icon className="w-3 h-3" strokeWidth={1.75} />
                            <span>{label}</span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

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
            className="lg:hidden min-w-[40px] sm:min-w-[44px] min-h-[40px] sm:min-h-[44px] flex items-center justify-center text-[var(--text)] rounded-lg hover:bg-[var(--surface-muted)]"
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
            className="lg:hidden bg-[var(--surface)] border-t border-[var(--border)] px-5 pb-5 pt-2 flex flex-col gap-0.5 max-h-[75dvh] overflow-y-auto shadow-lg"
          >
            {[...navItems, ['/visit-card', 'Clinic Visit QR Card'], ['/media', t('nav_media')], [user ? '/support' : '/about', t('nav_support')]].map(([to, label]) => (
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
