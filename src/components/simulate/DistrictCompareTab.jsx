import React from 'react'
import { FileText } from 'lucide-react'
import { DISEASES } from '../../lib/engine.js'

export function DistrictCompareTab({
  districts,
  selectedDistricts,
  onToggleDistrict,
  compareDisease,
  onChangeDisease,
  districtComparisons,
  onExportSitRep,
}) {
  return (
    <div className="health-card p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--text)]">
            Multi-district outbreak &amp; hospital bed demand comparison
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Compare 90-day peak active load, estimated 8% acute bed demand, and mapped Zambian clinics.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={compareDisease}
            onChange={(e) => onChangeDisease(e.target.value)}
            className="field-input !w-auto text-xs"
          >
            {Object.keys(DISEASES).map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <button type="button" onClick={onExportSitRep} className="btn-primary text-xs">
            <FileText className="w-4 h-4" />
            <span>SitRep PDF</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {districts.map((d) => {
          const active = selectedDistricts.includes(d.district)
          return (
            <button
              key={d.district}
              type="button"
              onClick={() => onToggleDistrict(d.district)}
              className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                active
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)]'
              }`}
            >
              {d.district}
            </button>
          )
        })}
      </div>

      <div className="overflow-x-auto border border-[var(--border)] rounded-xl">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] font-mono">
            <tr>
              <th className="p-3">District</th>
              <th className="p-3">Province</th>
              <th className="p-3">Population</th>
              <th className="p-3">Peak Day</th>
              <th className="p-3">Peak Active (I)</th>
              <th className="p-3">Est. Bed Demand (8%)</th>
              <th className="p-3">Mapped Clinics</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] font-mono tabular-nums">
            {districtComparisons.map((row) => (
              <tr key={row.district} className="bg-[var(--surface)]">
                <td className="p-3 font-body font-semibold text-[var(--text)]">{row.district}</td>
                <td className="p-3 font-body text-[var(--text-muted)]">{row.province}</td>
                <td className="p-3">{row.population.toLocaleString()}</td>
                <td className="p-3">Day {row.peakDay}</td>
                <td className="p-3 text-[var(--danger)] font-semibold">{row.peakInfected.toLocaleString()}</td>
                <td className="p-3 font-semibold">{row.bedDemand.toLocaleString()} beds</td>
                <td className="p-3 text-[var(--accent)]">{row.facilityCount} facilities</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
