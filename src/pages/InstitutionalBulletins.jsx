import React from 'react'
import { Link } from 'react-router-dom'
import { Megaphone, ArrowRight } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { InstitutionBulletinComposer } from '../components/InstitutionBulletinComposer.jsx'

export default function InstitutionalBulletins() {
  const { user, profile } = useAuth()

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border)]">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--accent-text)]">
            <Megaphone className="w-4 h-4" aria-hidden="true" />
            <span>Institutional Public Communications</span>
          </div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Outbreak Announcements &amp; Health Articles
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-prose">
            Publish verified outbreak advisories and preventive guidance articles from{' '}
            <span className="font-medium text-[var(--text)]">
              {profile?.organization || user?.email}
            </span>{' '}
            directly to Sentinel individual accounts.
          </p>
        </div>

        <Link to="/bulletins" className="btn-secondary !min-h-[44px] text-xs shrink-0">
          <span>Preview Public Feed</span>
          <ArrowRight className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
        </Link>
      </div>

      <InstitutionBulletinComposer />
    </div>
  )
}
