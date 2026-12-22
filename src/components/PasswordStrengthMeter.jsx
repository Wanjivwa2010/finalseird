import React from 'react'
import { Check, X } from 'lucide-react'
import { validatePasswordStrength } from '../lib/security.js'

const SCORE_COLORS = [
  'bg-[var(--border)]',
  'bg-red-600',
  'bg-amber-600',
  'bg-amber-500',
  'bg-[#C9A227]',
  'bg-[#1F3D2B] dark:bg-[#C9A227]',
]

export function PasswordStrengthMeter({ password, email = '' }) {
  if (!password) return null
  const { score, label, checks } = validatePasswordStrength(password, email)

  const rules = [
    { ok: checks.length, text: '10+ chars' },
    { ok: checks.upper, text: 'Uppercase' },
    { ok: checks.lower, text: 'Lowercase' },
    { ok: checks.number, text: 'Number' },
    { ok: checks.symbol, text: 'Special (!@#$)' },
    { ok: checks.notCommon, text: 'Not common/email' },
  ]

  return (
    <div className="mt-2 p-2.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] space-y-2 text-[11px]">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[var(--text-muted)]">Password strength</span>
        <span className="font-mono font-semibold text-[var(--text)]">{label}</span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              score >= step ? SCORE_COLORS[score] : 'bg-[var(--border)]'
            }`}
          />
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 pt-0.5">
        {rules.map((r) => (
          <div
            key={r.text}
            className={`flex items-center gap-1 ${
              r.ok ? 'text-[var(--accent-text)] font-medium' : 'text-[var(--text-subtle)]'
            }`}
          >
            {r.ok ? <Check className="w-3 h-3 shrink-0" /> : <X className="w-3 h-3 shrink-0" />}
            <span>{r.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
