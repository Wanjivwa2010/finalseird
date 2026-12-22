import React, { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Leaf,
  AlertTriangle,
  ShieldCheck,
  Pill,
  Stethoscope,
  Info,
} from 'lucide-react'
import {
  NATURAL_REMEDIES,
  REMEDY_CATEGORIES,
  COMMON_MEDICATIONS,
  checkRemedyInteractions,
} from '../lib/naturalRemedies.js'
import { useLanguage } from '../lib/i18n.jsx'

function evidenceBadgeStyle(level) {
  if (level.startsWith('Strong')) {
    return 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border-[rgba(var(--accent-rgb),0.28)]'
  }
  if (level.startsWith('Moderate')) {
    return 'bg-[var(--surface-muted)] text-[var(--text)] border-[var(--border)]'
  }
  if (level.startsWith('Caution')) {
    return 'bg-[var(--danger-soft)] text-[var(--danger)] border-[rgba(var(--danger-rgb),0.28)]'
  }
  return 'bg-[var(--warning-soft)] text-[var(--warning)] border-[rgba(var(--warning-rgb),0.28)]'
}

export default function NaturalRemedies() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [selectedMeds, setSelectedMeds] = useState([])
  const [selectedRemedyId, setSelectedRemedyId] = useState(NATURAL_REMEDIES[0].id)

  const toggleMedication = (med) => {
    setSelectedMeds((prev) =>
      prev.includes(med) ? prev.filter((m) => m !== med) : [...prev, med]
    )
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return NATURAL_REMEDIES.filter((r) => {
      if (category !== 'All' && r.category !== category) return false
      if (!q) return true
      return (
        r.name.toLowerCase().includes(q) ||
        r.botanicalName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.supportedConditions.some((c) => c.toLowerCase().includes(q)) ||
        r.activeCompounds.toLowerCase().includes(q)
      )
    })
  }, [query, category])

  const activeRemedy = useMemo(
    () => filtered.find((r) => r.id === selectedRemedyId) || filtered[0] || null,
    [filtered, selectedRemedyId]
  )

  const activeInteractions = useMemo(
    () => checkRemedyInteractions(activeRemedy, selectedMeds),
    [activeRemedy, selectedMeds]
  )

  const askDoctorAboutRemedy = (remedy) => {
    const medList = selectedMeds.length ? selectedMeds.join(', ') : 'none listed'
    navigate('/doctor', {
      state: {
        specialty: 'herbal_safety',
        prefillPrompt: `Please review safety, dosing, and interactions for ${remedy.name} (${remedy.botanicalName}). My current medications: ${medList}.`,
      },
    })
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            {t('remedies_title')}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            {t('remedies_subtitle')}
          </p>
        </div>
      </div>

      <div className="field-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('remedies_search_ph')}
              className="field-input text-sm !pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="field-input text-sm md:w-64"
          >
            <option value="All">{t('remedies_all_categories')} ({NATURAL_REMEDIES.length})</option>
            {REMEDY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-3 border-t border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[var(--text)] flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-[var(--accent-text)]" />
              <span>{t('remedies_screen_meds')}</span>
            </span>
            {selectedMeds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedMeds([])}
                className="text-xs text-[var(--text-subtle)] hover:text-[var(--text)] underline"
              >
                Clear ({selectedMeds.length})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {COMMON_MEDICATIONS.map((med) => {
              const active = selectedMeds.includes(med)
              return (
                <button
                  key={med}
                  type="button"
                  onClick={() => toggleMedication(med)}
                  className={`text-xs min-h-[36px] px-3 py-1.5 rounded-sm border transition-colors ${
                    active
                      ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227] font-medium'
                      : 'bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  {med}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="md:col-span-5 space-y-2.5 max-h-[52dvh] md:max-h-[680px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="field-card p-8 text-center text-sm text-[var(--text-muted)]">
              {t('remedies_empty')}
            </div>
          ) : (
            filtered.map((r) => {
              const flagged = checkRemedyInteractions(r, selectedMeds)
              const isSelected = activeRemedy?.id === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRemedyId(r.id)}
                  className={`w-full text-left field-card p-4 transition-colors space-y-2 ${
                    isSelected
                      ? 'border-[#C9A227] ring-1 ring-[#C9A227]'
                      : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-normal text-base text-[var(--text)]">
                        {r.name}
                      </h2>
                      <p className="text-xs italic text-[var(--text-subtle)]">{r.botanicalName}</p>
                    </div>
                    <span
                      className={`text-[11px] font-mono px-2 py-0.5 rounded border shrink-0 ${evidenceBadgeStyle(
                        r.evidenceLevel
                      )}`}
                    >
                      {r.evidenceLevel.split(' ')[0]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--text-muted)]">{r.category}</span>
                    {flagged.length > 0 && (
                      <span className="font-mono text-[11px] bg-[var(--danger-soft)] text-[var(--danger)] border border-[rgba(var(--danger-rgb),0.28)] px-2 py-0.5 rounded">
                        {flagged.length} interaction{flagged.length > 1 ? 's' : ''} flagged
                      </span>
                    )}
                  </div>
                </button>
              )
            })
          )}
        </div>

        <div className="md:col-span-7">
          <AnimatePresence mode="wait">
            {activeRemedy && (
              <motion.div
                key={activeRemedy.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="field-card p-5 sm:p-6 space-y-5"
              >
              <div className="pb-4 border-b border-[var(--border)] flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-[var(--accent-text)]" />
                    <span className="text-xs font-mono text-[var(--text-subtle)]">
                      {activeRemedy.category}
                    </span>
                  </div>
                  <h2 className="font-display font-normal text-2xl text-[var(--text)] mt-1">
                    {activeRemedy.name}
                  </h2>
                  <p className="text-xs italic text-[var(--text-muted)]">{activeRemedy.botanicalName}</p>
                </div>

                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded border ${evidenceBadgeStyle(
                    activeRemedy.evidenceLevel
                  )}`}
                >
                  {activeRemedy.evidenceLevel}
                </span>
              </div>

              {selectedMeds.length > 0 && (
                <div
                  className={`p-4 rounded-md border text-xs space-y-2 ${
                    activeInteractions.length > 0
                      ? 'bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.28)] text-[var(--danger)]'
                      : 'bg-[var(--accent-soft)] border-[rgba(var(--accent-rgb),0.28)] text-[var(--accent-hover)] dark:text-[#34D399]'
                  }`}
                >
                  {activeInteractions.length > 0 ? (
                    <>
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[var(--danger)]" />
                        <span>Interaction alert with your selected medications</span>
                      </div>
                      <ul className="space-y-1.5 pl-5 list-disc">
                        {activeInteractions.map((inter) => (
                          <li key={inter.medication}>
                            <strong>
                              {inter.medication} ({inter.severity} risk):
                            </strong>{' '}
                            {inter.detail}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
                      <span>
                        No listed interactions found between {activeRemedy.name} and your{' '}
                        {selectedMeds.length} selected medication(s). Still confirm with a
                        pharmacist or clinician.
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wide text-[var(--text-subtle)] mb-1.5">
                    {t('remedies_supported_uses')}
                  </h3>
                  <ul className="space-y-1 text-[var(--text)] text-xs sm:text-sm list-disc pl-4">
                    {activeRemedy.supportedConditions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wide text-[var(--text-subtle)] mb-1.5">
                    {t('remedies_active_compounds')}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text)]">
                    {activeRemedy.activeCompounds}
                  </p>
                </div>
              </div>

              <div className="bg-[var(--surface-muted)] border border-[var(--border)] rounded-md p-4 space-y-1.5">
                <h3 className="text-xs font-mono uppercase tracking-wide text-[var(--text-muted)]">
                  {t('remedies_safe_prep')}
                </h3>
                <p className="text-sm text-[var(--text)] leading-relaxed max-w-prose">
                  {activeRemedy.preparation}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wide text-[var(--text-subtle)]">
                  {t('remedies_safety_warnings')}
                </h3>
                <p className="text-sm text-[var(--text)] leading-relaxed max-w-prose">
                  {activeRemedy.safetyWarnings}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeRemedy.contraindications.map((c) => (
                    <span
                      key={c}
                      className="text-xs bg-[var(--warning-soft)] text-[var(--warning)] border border-[rgba(var(--warning-rgb),0.28)] px-2.5 py-1 rounded"
                    >
                      Avoid / caution: {c}
                    </span>
                  ))}
                </div>
              </div>

              {activeRemedy.drugInteractions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-mono uppercase tracking-wide text-[var(--text-subtle)]">
                    {t('remedies_drug_interactions')}
                  </h3>
                  <div className="border border-[var(--border)] rounded-md divide-y divide-[var(--border)] text-xs">
                    {activeRemedy.drugInteractions.map((d) => (
                      <div key={d.medication} className="p-3 flex items-start justify-between gap-3">
                        <div>
                          <span className="font-semibold text-[var(--text)]">{d.medication}</span>
                          <p className="text-[var(--text-muted)] mt-0.5">{d.detail}</p>
                        </div>
                        <span
                          className={`font-mono px-2 py-0.5 rounded shrink-0 ${
                            d.severity === 'High'
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[rgba(var(--danger-rgb),0.28)]'
                              : d.severity === 'Moderate'
                              ? 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[rgba(var(--warning-rgb),0.28)]'
                              : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                          }`}
                        >
                          {d.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[var(--text-subtle)] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  <span>{t('remedies_disclaimer')}</span>
                </span>
                <button
                  type="button"
                  onClick={() => askDoctorAboutRemedy(activeRemedy)}
                  className="btn-primary text-xs min-h-[40px]"
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>{t('remedies_ask_doctor')} {activeRemedy.name}</span>
                </button>
              </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
