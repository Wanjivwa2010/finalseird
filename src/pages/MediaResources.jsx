import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PublicHealthGallery } from '../components/PublicHealthGallery.jsx'
import { useLanguage } from '../lib/i18n.jsx'

export default function MediaResources() {
  const { t } = useLanguage()
  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('media_back_home')}</span>
        </Link>
        <Link
          to="/bulletins"
          className="text-xs font-medium text-[var(--accent-text)] hover:underline"
        >
          Institutional Outbreak Alerts &amp; Articles →
        </Link>
      </div>
      <PublicHealthGallery showSources={true} />
    </div>
  )
}
