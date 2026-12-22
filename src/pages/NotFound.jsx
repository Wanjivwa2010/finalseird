import React from 'react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto px-4 py-24 text-center">
      <h1 className="font-display text-3xl font-bold text-[var(--text)] mb-2">Page not found</h1>
      <p className="text-[var(--text-muted)] text-sm mb-6">That page does not exist.</p>
      <Link to="/" className="btn-primary text-xs">
        Go home
      </Link>
    </div>
  )
}
