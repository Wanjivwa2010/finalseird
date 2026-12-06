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

function evidenceBadgeStyle(level) {
  if (level.startsWith('Strong')) {
    return 'bg-emerald-50 text-emerald-800 border-emerald-200'
  }
  if (level.startsWith('Moderate')) {
    return 'bg-neutral-100 text-neutral-800 border-neutral-200'
  }
  if (level.startsWith('Caution')) {
    return 'bg-red-50 text-red-800 border-red-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

export default function NaturalRemedies() {
  const navigate = useNavigate()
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
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-950">
            Natural remedies & safety checker
          </h1>
          <p className="text-sm text-neutral-600 mt-1 max-w-prose">
            Look up evidence ratings, safe preparation methods, contraindications, and potential
            interactions with prescription medications before using herbal or home remedies.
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
              placeholder="Search remedy or symptom (e.g. ginger, cough, nausea, diarrhea, blood pressure)…"
              className="field-input text-sm !pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="field-input text-sm md:w-64"
          >
            <option value="All">All categories ({NATURAL_REMEDIES.length})</option>
            {REMEDY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="pt-3 border-t border-neutral-200 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-900 flex items-center gap-1.5">
              <Pill className="w-3.5 h-3.5 text-emerald-700" />
              <span>Screen against your current medications:</span>
            </span>
            {selectedMeds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedMeds([])}
                className="text-xs text-neutral-500 hover:text-neutral-900 underline"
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
                  className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                    active
                      ? 'bg-emerald-700 text-white border-emerald-700 font-medium'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-neutral-300'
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
            <div className="field-card p-8 text-center text-sm text-neutral-600">
              No natural remedies match your search. Try searching by condition such as nausea,
              cough, dehydration, or joint stiffness.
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
                      ? 'border-emerald-700 ring-1 ring-emerald-700'
                      : 'hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-base text-neutral-950">
                        {r.name}
                      </h2>
                      <p className="text-xs italic text-neutral-500">{r.botanicalName}</p>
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
                    <span className="text-neutral-600">{r.category}</span>
                    {flagged.length > 0 && (
                      <span className="font-mono text-[11px] bg-red-50 text-red-700 border border-red-200 px-2 py-0.5 rounded">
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
              <div className="pb-4 border-b border-neutral-200 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Leaf className="w-4 h-4 text-emerald-700" />
                    <span className="text-xs font-mono text-neutral-500">
                      {activeRemedy.category}
                    </span>
                  </div>
                  <h2 className="font-display font-bold text-2xl text-neutral-950 mt-1">
                    {activeRemedy.name}
                  </h2>
                  <p className="text-xs italic text-neutral-600">{activeRemedy.botanicalName}</p>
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
                      ? 'bg-red-50 border-red-200 text-red-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  {activeInteractions.length > 0 ? (
                    <>
                      <div className="font-semibold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-700" />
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
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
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
                  <h3 className="text-xs font-mono uppercase tracking-wide text-neutral-500 mb-1.5">
                    Supported uses
                  </h3>
                  <ul className="space-y-1 text-neutral-800 text-xs sm:text-sm list-disc pl-4">
                    {activeRemedy.supportedConditions.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wide text-neutral-500 mb-1.5">
                    Key active compounds
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-800">
                    {activeRemedy.activeCompounds}
                  </p>
                </div>
              </div>

              <div className="bg-neutral-50 border border-neutral-200 rounded-md p-4 space-y-1.5">
                <h3 className="text-xs font-mono uppercase tracking-wide text-neutral-600">
                  Safe preparation & usage
                </h3>
                <p className="text-sm text-neutral-900 leading-relaxed max-w-prose">
                  {activeRemedy.preparation}
                </p>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-mono uppercase tracking-wide text-neutral-500">
                  Safety warnings & contraindications
                </h3>
                <p className="text-sm text-neutral-800 leading-relaxed max-w-prose">
                  {activeRemedy.safetyWarnings}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {activeRemedy.contraindications.map((c) => (
                    <span
                      key={c}
                      className="text-xs bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1 rounded"
                    >
                      Avoid / caution: {c}
                    </span>
                  ))}
                </div>
              </div>

              {activeRemedy.drugInteractions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-mono uppercase tracking-wide text-neutral-500">
                    Known drug interactions
                  </h3>
                  <div className="border border-neutral-200 rounded-md divide-y divide-neutral-200 text-xs">
                    {activeRemedy.drugInteractions.map((d) => (
                      <div key={d.medication} className="p-3 flex items-start justify-between gap-3">
                        <div>
                          <span className="font-semibold text-neutral-950">{d.medication}</span>
                          <p className="text-neutral-600 mt-0.5">{d.detail}</p>
                        </div>
                        <span
                          className={`font-mono px-2 py-0.5 rounded shrink-0 ${
                            d.severity === 'High'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : d.severity === 'Moderate'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          {d.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-neutral-500 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5" />
                  <span>Informational reference only; never delay urgent clinical care.</span>
                </span>
                <button
                  type="button"
                  onClick={() => askDoctorAboutRemedy(activeRemedy)}
                  className="btn-primary text-xs min-h-[40px]"
                >
                  <Stethoscope className="w-4 h-4" />
                  <span>Ask AI Doctor about {activeRemedy.name}</span>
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
