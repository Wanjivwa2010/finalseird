import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PublicHealthGallery } from '../components/PublicHealthGallery.jsx'

export default function MediaResources() {
  return (
    <div className="py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-950 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to home</span>
        </Link>
      </div>
      <PublicHealthGallery showSources={true} />
    </div>
  )
}
