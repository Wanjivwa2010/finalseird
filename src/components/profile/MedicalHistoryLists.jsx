import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'

export function MedicalHistoryLists({ patient, persistOfflineAndSync }) {
  const [algSub, setAlgSub] = useState('')
  const [algSev, setAlgSev] = useState('Moderate')
  const [algReact, setAlgReact] = useState('')

  const [condName, setCondName] = useState('')
  const [condYear, setCondYear] = useState('')
  const [condStatus, setCondStatus] = useState('Monitoring')

  const [histEvent, setHistEvent] = useState('')
  const [histYear, setHistYear] = useState('')
  const [histFacility, setHistFacility] = useState('')

  const [medName, setMedName] = useState('')
  const [medDose, setMedDose] = useState('')
  const [medFreq, setMedFreq] = useState('Once daily')

  const addAllergy = async () => {
    if (!algSub.trim()) return
    const next = {
      ...patient,
      allergies: [
        ...patient.allergies,
        { id: `alg-${Date.now()}`, substance: algSub.trim(), severity: algSev, reaction: algReact.trim() },
      ],
    }
    setAlgSub('')
    setAlgReact('')
    await persistOfflineAndSync(next)
  }

  const removeAllergy = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      allergies: patient.allergies.filter((a) => a.id !== id),
    })
  }

  const addCondition = async () => {
    if (!condName.trim()) return
    const next = {
      ...patient,
      chronicConditions: [
        ...patient.chronicConditions,
        { id: `cond-${Date.now()}`, name: condName.trim(), diagnosedYear: condYear.trim(), status: condStatus },
      ],
    }
    setCondName('')
    setCondYear('')
    await persistOfflineAndSync(next)
  }

  const removeCondition = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      chronicConditions: patient.chronicConditions.filter((c) => c.id !== id),
    })
  }

  const addPastEvent = async () => {
    if (!histEvent.trim()) return
    const next = {
      ...patient,
      pastHistory: [
        ...patient.pastHistory,
        { id: `hist-${Date.now()}`, event: histEvent.trim(), year: histYear.trim(), facility: histFacility.trim() },
      ],
    }
    setHistEvent('')
    setHistYear('')
    setHistFacility('')
    await persistOfflineAndSync(next)
  }

  const removePastEvent = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      pastHistory: patient.pastHistory.filter((h) => h.id !== id),
    })
  }

  const addMedication = async () => {
    if (!medName.trim()) return
    const next = {
      ...patient,
      medications: [
        ...patient.medications,
        { id: `med-${Date.now()}`, name: medName.trim(), dosage: medDose.trim(), frequency: medFreq.trim() },
      ],
    }
    setMedName('')
    setMedDose('')
    await persistOfflineAndSync(next)
  }

  const removeMedication = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      medications: patient.medications.filter((m) => m.id !== id),
    })
  }

  return (
    <div className="lg:col-span-7 space-y-5">
      {/* Allergies & Adverse Reactions */}
      <section className="health-card p-5 space-y-3">
        <h3 className="font-display font-bold text-base text-[var(--text)]">
          Allergies &amp; adverse reactions ({patient.allergies.length})
        </h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <input
            className="field-input sm:col-span-2"
            placeholder="Allergen (e.g. Penicillin, Peanuts)"
            value={algSub}
            onChange={(e) => setAlgSub(e.target.value)}
          />
          <select className="field-input" value={algSev} onChange={(e) => setAlgSev(e.target.value)}>
            <option>Mild</option>
            <option>Moderate</option>
            <option>Severe</option>
          </select>
          <button type="button" onClick={addAllergy} className="btn-secondary text-xs">
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>Add</span>
          </button>
        </div>
        <input
          className="field-input text-xs"
          placeholder="Reaction details (optional, e.g. Rash or swelling)"
          value={algReact}
          onChange={(e) => setAlgReact(e.target.value)}
        />
        {patient.allergies.length > 0 && (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
            {patient.allergies.map((a) => (
              <div key={a.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[var(--text)]">{a.substance}</span>
                  {a.reaction && <span className="text-[var(--text-muted)]"> · {a.reaction}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`status-badge ${a.severity === 'Severe' ? 'status-badge--danger' : ''}`}>
                    {a.severity}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeAllergy(a.id)}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                    aria-label="Remove allergy"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Chronic Conditions */}
      <section className="health-card p-5 space-y-3">
        <h3 className="font-display font-bold text-base text-[var(--text)]">
          Chronic conditions ({patient.chronicConditions.length})
        </h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <input
            className="field-input sm:col-span-2"
            placeholder="Condition (e.g. Hypertension, Asthma)"
            value={condName}
            onChange={(e) => setCondName(e.target.value)}
          />
          <input
            className="field-input font-mono"
            placeholder="Year (e.g. 2021)"
            maxLength={10}
            value={condYear}
            onChange={(e) => setCondYear(e.target.value)}
          />
          <button type="button" onClick={addCondition} className="btn-secondary text-xs">
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>Add</span>
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-[var(--text-muted)]">Status:</span>
          <select
            className="field-input !w-auto text-xs"
            value={condStatus}
            onChange={(e) => setCondStatus(e.target.value)}
          >
            <option>Controlled</option>
            <option>Monitoring</option>
            <option>Active</option>
          </select>
        </div>
        {patient.chronicConditions.length > 0 && (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
            {patient.chronicConditions.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[var(--text)]">{c.name}</span>
                  {c.diagnosedYear && (
                    <span className="font-mono text-[var(--text-subtle)]"> · Diagnosed {c.diagnosedYear}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="status-badge status-badge--accent">{c.status}</span>
                  <button
                    type="button"
                    onClick={() => removeCondition(c.id)}
                    className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                    aria-label="Remove condition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Past Surgeries & Hospitalizations */}
      <section className="health-card p-5 space-y-3">
        <h3 className="font-display font-bold text-base text-[var(--text)]">
          Past surgeries, hospitalizations &amp; events ({patient.pastHistory.length})
        </h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <input
            className="field-input sm:col-span-2"
            placeholder="Procedure or event (e.g. Appendectomy)"
            value={histEvent}
            onChange={(e) => setHistEvent(e.target.value)}
          />
          <input
            className="field-input font-mono"
            placeholder="Year"
            maxLength={10}
            value={histYear}
            onChange={(e) => setHistYear(e.target.value)}
          />
          <button type="button" onClick={addPastEvent} className="btn-secondary text-xs">
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>Add</span>
          </button>
        </div>
        <input
          className="field-input text-xs"
          placeholder="Hospital / clinic where treated (optional)"
          value={histFacility}
          onChange={(e) => setHistFacility(e.target.value)}
        />
        {patient.pastHistory.length > 0 && (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
            {patient.pastHistory.map((h) => (
              <div key={h.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[var(--text)]">{h.event}</span>
                  <span className="text-[var(--text-muted)]">
                    {h.year ? ` · ${h.year}` : ''}
                    {h.facility ? ` · ${h.facility}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removePastEvent(h.id)}
                  className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                  aria-label="Remove medical event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Medications */}
      <section className="health-card p-5 space-y-3">
        <h3 className="font-display font-bold text-base text-[var(--text)]">
          Active medications ({patient.medications.length})
        </h3>
        <div className="grid sm:grid-cols-4 gap-2">
          <input
            className="field-input sm:col-span-2"
            placeholder="Medication (e.g. Amlodipine)"
            value={medName}
            onChange={(e) => setMedName(e.target.value)}
          />
          <input
            className="field-input"
            placeholder="Dosage (5 mg)"
            value={medDose}
            onChange={(e) => setMedDose(e.target.value)}
          />
          <button type="button" onClick={addMedication} className="btn-secondary text-xs">
            <Plus className="w-4 h-4 text-[var(--accent)]" />
            <span>Add</span>
          </button>
        </div>
        <input
          className="field-input text-xs"
          placeholder="Frequency (e.g. Once daily in morning)"
          value={medFreq}
          onChange={(e) => setMedFreq(e.target.value)}
        />
        {patient.medications.length > 0 && (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
            {patient.medications.map((m) => (
              <div key={m.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-[var(--text)]">{m.name}</span>
                  <span className="text-[var(--text-muted)]">
                    {m.dosage ? ` · ${m.dosage}` : ''}
                    {m.frequency ? ` · ${m.frequency}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeMedication(m.id)}
                  className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                  aria-label="Remove medication"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
