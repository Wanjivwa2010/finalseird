import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronUp, ArrowRight } from 'lucide-react'

const READINESS_BULLETINS = [
  {
    id: 'waterborne',
    province: 'Lusaka & Urban Districts',
    topic: 'Waterborne & ORS Readiness',
    level: 'Advisory',
    summary:
      'Keep WHO Oral Rehydration Salts (ORS) and clean drinking water ready at home. Treat acute watery diarrhea with frequent ORS sips and visit the nearest clinic early if vomiting persists.',
    actionLabel: 'Open ORS Calculator',
    to: '/services',
  },
  {
    id: 'malaria',
    province: 'Luapula, Northern, Eastern & Copperbelt',
    topic: 'Seasonal Malaria Vigilance',
    level: 'Seasonal',
    summary:
      'Seek a malaria rapid diagnostic test (RDT) within 24 hours for fever, chills, or headache. Sleep under insecticide-treated nets and complete prescribed ACT courses.',
    actionLabel: 'Check Symptoms',
    to: '/doctor',
  },
  {
    id: 'epi',
    province: 'All 10 Provinces',
    topic: 'Under-5 Immunization & Clinic Access',
    level: 'Routine',
    summary:
      'Keep children on schedule for BCG, Pentavalent, Polio, and Measles-Rubella clinics. Check nearby verified hospitals with GPS sorting before travelling.',
    actionLabel: 'Find Nearest Clinic',
    to: '/hospitals',
  },
]

export function PublicReadinessStrip() {
  const [expanded, setExpanded] = useState(false)

  return (
    <section
      className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16"
      aria-label="District public health readiness"
    >
      <div className="border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-full py-5 flex flex-wrap items-center justify-between gap-4 text-left group transition-colors"
        >
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 min-w-0">
            <span className="text-xs font-medium tracking-[0.1em] uppercase text-[var(--accent-text)] whitespace-nowrap shrink-0">
              District Readiness
            </span>
            <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--text)] transition-colors truncate">
              Seasonal malaria testing, ORS hydration readiness, and Under-5 immunization reminders
            </span>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.06em] uppercase text-[var(--text)] group-hover:text-[var(--accent-text)] shrink-0 transition-colors">
            <span>{expanded ? 'Hide' : '3 Advisories'}</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        </button>

        {expanded && (
          <div className="pb-8 pt-2 grid md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] border-t border-[var(--border)]">
            {READINESS_BULLETINS.map((item, idx) => (
              <div
                key={item.id}
                className={`pt-6 flex flex-col justify-between gap-4 ${idx > 0 ? 'md:pl-8' : ''}`}
              >
                <div className="space-y-2">
                  <p className="text-xs font-mono text-[var(--text-subtle)]">
                    {item.province} · {item.level}
                  </p>
                  <h3 className="font-display text-lg font-normal text-[var(--text)]">
                    {item.topic}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    {item.summary}
                  </p>
                </div>
                <Link
                  to={item.to}
                  className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--accent-text)] hover:underline inline-flex items-center gap-1.5"
                >
                  <span>{item.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
