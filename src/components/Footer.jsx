import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../lib/i18n.jsx'
import { SentinelLogo } from './SentinelLogo.jsx'

export default function Footer() {
  const currentYear = new Date().getFullYear()
  const { t } = useLanguage()

  return (
    <footer className="bg-[var(--bg)] border-t border-[var(--border)] text-[var(--text-muted)] font-body mt-auto">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-[var(--border)]">
          <div className="md:col-span-6 space-y-3">
            <span className="inline-flex items-center gap-2.5 font-display text-lg tracking-[0.14em] uppercase text-[var(--text)]">
              <SentinelLogo size={22} />
              <span>Sentinel</span>
            </span>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-md">
              {t('footer_tagline')}
            </p>
            <p className="text-xs font-mono text-[var(--text-subtle)]">
              English · Bemba · Nyanja · Tonga · Lozi
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text)]">
              {t('footer_ehealth')}
            </h4>
            <ul className="space-y-1 text-sm">
              <li>
                <Link to="/doctor" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_doctor')}
                </Link>
              </li>
              <li>
                <Link to="/services" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_services')}
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_hospitals')}
                </Link>
              </li>
              <li>
                <Link to="/remedies" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_remedies')}
                </Link>
              </li>
              <li>
                <Link to="/bulletins" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  Outbreak Alerts &amp; Articles
                </Link>
              </li>
              <li>
                <Link to="/visit-card" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  Clinic Visit QR Card
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-[11px] font-medium tracking-[0.1em] uppercase text-[var(--text)]">
              {t('footer_org')}
            </h4>
            <ul className="space-y-1 text-sm">
              <li>
                <Link to="/institutions" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  Institutions &amp; Model
                </Link>
              </li>
              <li>
                <Link to="/pilot" className="inline-flex items-center min-h-[34px] text-[var(--accent-text)] font-medium hover:underline transition-colors">
                  {t('footer_pilot')}
                </Link>
              </li>
              <li>
                <Link to="/media" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_media')}
                </Link>
              </li>
              <li>
                <Link to="/subscribe" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  Membership Plans
                </Link>
              </li>
              <li>
                <Link to="/support" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  {t('nav_support')}
                </Link>
              </li>
              <li>
                <Link to="/about" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--accent-text)] transition-colors">
                  About Sentinel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] tracking-[0.06em] uppercase text-[var(--text-subtle)]">
          <p className="tabular-nums">© {currentYear} Siwale Wanjivwa</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/login/staff" className="hover:text-[var(--text)] transition-colors">
              Staff Login
            </Link>
            <Link to="/signup/staff" className="hover:text-[var(--text)] transition-colors">
              Staff Registration
            </Link>
            <Link to="/terms" className="hover:text-[var(--text)] transition-colors">
              Terms
            </Link>
            <Link
              to="/profile?tab=account#opt-out-section"
              className="text-[var(--danger)] hover:underline transition-colors whitespace-nowrap shrink-0"
            >
              {t('footer_optout')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
