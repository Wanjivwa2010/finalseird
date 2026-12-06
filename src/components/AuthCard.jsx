import React from 'react'

export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="font-display text-2xl font-bold tracking-tight text-neutral-950 mb-1">
        {title}
      </h1>
      {subtitle && <p className="text-sm text-neutral-600 mb-6">{subtitle}</p>}
      <div className="field-card p-6">{children}</div>
    </div>
  )
}
