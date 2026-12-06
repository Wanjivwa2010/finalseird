import React from 'react'
import { Link } from 'react-router-dom'

export default function Footer() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-[var(--surface)] border-t border-[var(--border)] text-[var(--text-muted)] font-body mt-auto">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-[var(--border)]">
          <div className="md:col-span-2 space-y-3">
            <span className="font-display font-bold text-lg text-[var(--text)] tracking-tight block">
              Sentinel
            </span>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
              Integrated E-Health care for individuals and families alongside role-restricted SEIRD
              outbreak intelligence for public health teams, NGOs, and researchers across Zambia.
            </p>
            <p className="text-xs font-mono text-[var(--text-subtle)]">
              Offline-ready PWA · 2,843 Zambian clinics cached · English, Bemba, Nyanja, Tonga &amp; Lozi
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-[var(--text)]">E-Health services</h4>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/doctor" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  AI Doctor &amp; Local Chatbot
                </Link>
              </li>
              <li>
                <Link to="/services" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Family Vault, Triage &amp; Vitals
                </Link>
              </li>
              <li>
                <Link to="/profile" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Secure Patient Profile
                </Link>
              </li>
              <li>
                <Link to="/hospitals" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Hospitals &amp; Partner Directory
                </Link>
              </li>
              <li>
                <Link to="/remedies" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Natural Remedies Safety
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold text-[var(--text)]">Account &amp; resources</h4>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link to="/subscribe" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Membership &amp; Plans
                </Link>
              </li>
              <li>
                <Link to="/support" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Support Desk
                </Link>
              </li>
              <li>
                <Link to="/about" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  About Sentinel
                </Link>
              </li>
              <li>
                <Link to="/media" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Public Health Media &amp; IEC Sources
                </Link>
              </li>
              <li>
                <Link to="/signup/staff" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Register as Staff
                </Link>
              </li>
              <li>
                <Link to="/terms" className="inline-flex items-center min-h-[36px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[var(--text-subtle)]">
          <p className="tabular-nums">© {currentYear} Siwale Wanjivwa. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/login/staff" className="hover:text-[var(--text)] transition-colors text-[var(--accent)] font-medium">
              Clinic Staff Login
            </Link>
            <span>·</span>
            <Link to="/signup/staff" className="hover:text-[var(--text)] transition-colors text-[var(--accent)] font-medium">
              Register as Staff
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:text-[var(--text)] transition-colors">
              Terms of Service
            </Link>
            <span>·</span>
            <span>Educational health guidance &amp; institutional outbreak intelligence</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
