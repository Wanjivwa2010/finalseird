import React from 'react'
import { Link } from 'react-router-dom'
import { UserX } from 'lucide-react'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-[var(--surface)] border-t border-[var(--border)] text-[var(--text-muted)] font-body mt-auto">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[var(--border)]">
          <div className="md:col-span-6 space-y-2.5">
            <span className="font-display font-bold text-base text-[var(--text)] tracking-tight block">
              Sentinel
            </span>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-md">
              Personal E-Health care, local clinical guidance, and 2,843 Zambian hospitals—built
              to work cleanly both online and offline.
            </p>
            <p className="text-xs font-mono text-[var(--text-subtle)]">
              English · Bemba · Nyanja · Tonga · Lozi
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h4 className="text-xs font-semibold text-[var(--text)]">E-Health</h4>
            <ul className="space-y-1 text-sm">
              <li>
                <Link to="/doctor" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Clinical Chatbot
                </Link>
              </li>
              <li>
                <Link to="/services" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Triage &amp; Vitals
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Hospitals Directory
                </Link>
              </li>
              <li>
                <Link to="/remedies" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Natural Remedies
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h4 className="text-xs font-semibold text-[var(--text)]">Organization</h4>
            <ul className="space-y-1 text-sm">
              <li>
                <Link to="/media" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Public Health Media
                </Link>
              </li>
              <li>
                <Link to="/subscribe" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Membership Plans
                </Link>
              </li>
              <li>
                <Link to="/support" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  Support Desk
                </Link>
              </li>
              <li>
                <Link to="/about" className="inline-flex items-center min-h-[34px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
                  About Sentinel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--text-subtle)]">
          <p className="tabular-nums">© {currentYear} Siwale Wanjivwa. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/login/staff" className="hover:text-[var(--text)] transition-colors">
              Staff Login
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/signup/staff" className="hover:text-[var(--text)] transition-colors">
              Staff Registration
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms" className="hover:text-[var(--text)] transition-colors">
              Terms of Service
            </Link>
            <Link
              to="/profile?tab=account#opt-out-section"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-lg bg-[var(--danger-soft)] hover:bg-red-100 text-[var(--danger)] border border-red-200 font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <UserX className="w-3.5 h-3.5" />
              <span>Opt out &amp; delete account</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
