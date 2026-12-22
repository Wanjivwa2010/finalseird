import React, { useState } from 'react'
import { FileText, Trash2 } from 'lucide-react'
import { DISEASES } from '../../lib/engine.js'

export function FieldReportsTab({
  fieldReports,
  onAddReport,
  onDeleteReport,
  onLoadIntoSimulator,
  onExportSitRep,
}) {
  const [repDistrict, setRepDistrict] = useState('Lusaka')
  const [repProvince, setRepProvince] = useState('Lusaka')
  const [repFacility, setRepFacility] = useState('')
  const [repDisease, setRepDisease] = useState('Cholera')
  const [repCases, setRepCases] = useState('12')
  const [repHosp, setRepHosp] = useState('4')
  const [repDeaths, setRepDeaths] = useState('0')
  const [repSeverity, setRepSeverity] = useState('Elevated')
  const [repNotes, setRepNotes] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    onAddReport({
      district: repDistrict,
      province: repProvince,
      facilityName: repFacility || `${repDistrict} District Health Office`,
      disease: repDisease,
      suspectedCases: repCases,
      hospitalized: repHosp,
      deaths: repDeaths,
      severity: repSeverity,
      notes: repNotes,
    })
    setRepFacility('')
    setRepNotes('')
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-5 health-card p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[var(--text)]">
          District outbreak field report
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label">District</label>
            <input className="field-input" required value={repDistrict} onChange={(e) => setRepDistrict(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Province</label>
            <select className="field-input" value={repProvince} onChange={(e) => setRepProvince(e.target.value)}>
              <option>Lusaka</option><option>Copperbelt</option><option>Southern</option>
              <option>Eastern</option><option>Northern</option><option>Central</option>
              <option>Luapula</option><option>Muchinga</option><option>North-Western</option><option>Western</option>
            </select>
          </div>
        </div>
        <div>
          <label className="field-label">Reporting facility</label>
          <input className="field-input" value={repFacility} onChange={(e) => setRepFacility(e.target.value)} placeholder="e.g. Kanyama Level 1 Hospital" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label">Suspected disease</label>
            <select className="field-input" value={repDisease} onChange={(e) => setRepDisease(e.target.value)}>
              {Object.keys(DISEASES).map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Alert severity</label>
            <select className="field-input" value={repSeverity} onChange={(e) => setRepSeverity(e.target.value)}>
              <option>Low</option><option>Moderate</option><option>Elevated</option><option>Critical</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="field-label">Suspected</label>
            <input type="number" min="1" className="field-input font-mono tabular-nums" value={repCases} onChange={(e) => setRepCases(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Hospitalized</label>
            <input type="number" min="0" className="field-input font-mono tabular-nums" value={repHosp} onChange={(e) => setRepHosp(e.target.value)} />
          </div>
          <div>
            <label className="field-label">Deaths</label>
            <input type="number" min="0" className="field-input font-mono tabular-nums" value={repDeaths} onChange={(e) => setRepDeaths(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="field-label">Field response notes</label>
          <textarea rows={2} className="field-input" value={repNotes} onChange={(e) => setRepNotes(e.target.value)} placeholder="Supply needs, ORS corner status, or contact tracing notes…" />
        </div>
        <button type="submit" className="btn-primary w-full text-xs">
          Log field outbreak report
        </button>
      </form>

      <div className="lg:col-span-7 health-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display font-bold text-base text-[var(--text)]">
            Recent district incident feed
          </h3>
          <button type="button" onClick={onExportSitRep} className="btn-secondary !min-h-[38px] text-xs">
            <FileText className="w-4 h-4 text-[var(--accent)]" />
            <span>Include in SitRep PDF</span>
          </button>
        </div>
        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
          {fieldReports.map((rep) => (
            <div key={rep.id} className="p-4 flex flex-wrap items-start justify-between gap-3 text-xs">
              <div className="space-y-1 max-w-lg">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-bold text-sm text-[var(--text)]">
                    {rep.district} ({rep.province}) — {rep.disease}
                  </span>
                  <span className={`status-badge ${rep.severity === 'Critical' || rep.severity === 'Elevated' ? 'status-badge--danger' : 'status-badge--accent'}`}>
                    {rep.severity}
                  </span>
                </div>
                <p className="font-mono text-[var(--text-muted)] tabular-nums">
                  {rep.facilityName} · Suspected: {rep.suspectedCases} · Hospitalized: {rep.hospitalized} · Deaths: {rep.deaths}
                </p>
                {rep.notes && <p className="text-[var(--text-muted)]">{rep.notes}</p>}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadIntoSimulator(rep)}
                  className="btn-secondary !min-h-[36px] text-xs"
                >
                  Load into forecast
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReport(rep.id)}
                  className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                  aria-label="Delete field report"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
