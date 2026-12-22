import React, { useMemo, useState } from 'react'
import { FileDown } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { runSimulation } from '../../lib/engine.js'
import { exportScenarioComparisonPdf } from '../../lib/pdfExport.js'

export function ScenarioCompareTab({ form, author }) {
  const [contactReductionPct, setContactReductionPct] = useState(25)
  const [interventionVaxRate, setInterventionVaxRate] = useState(0.015)

  const baseline = useMemo(() => {
    const pop = Math.max(2, Number(form.population) || 1000)
    const initI = Math.max(1, Math.min(pop - 1, Number(form.initial_infected) || 1))
    const initE = Math.max(0, Math.min(pop - initI - 1, Number(form.initial_exposed) || 0))
    return runSimulation({
      location: form.location || 'District',
      disease: form.disease || 'Cholera',
      population: pop,
      initialInfected: initI,
      initialExposed: initE,
      days: Math.min(365, Math.max(14, Number(form.days) || 120)),
      beta: Number(form.beta) || 0.25,
      gamma: Number(form.gamma) || 0.1,
      sigma: Number(form.sigma) || 0.2,
      mu: Number(form.mu) || 0.005,
      vaccinationRate: 0,
      weatherAmplitude: Number(form.weather_amplitude) || 0,
      campusAreaM2: Number(form.campus_area_m2) || 2500,
      method: form.method || 'rk4',
    })
  }, [form])

  const intervention = useMemo(() => {
    const pop = Math.max(2, Number(form.population) || 1000)
    const initI = Math.max(1, Math.min(pop - 1, Number(form.initial_infected) || 1))
    const initE = Math.max(0, Math.min(pop - initI - 1, Number(form.initial_exposed) || 0))
    const scaledBeta = (Number(form.beta) || 0.25) * Math.max(0.1, 1 - contactReductionPct / 100)
    return runSimulation({
      location: form.location || 'District',
      disease: form.disease || 'Cholera',
      population: pop,
      initialInfected: initI,
      initialExposed: initE,
      days: Math.min(365, Math.max(14, Number(form.days) || 120)),
      beta: scaledBeta,
      gamma: Number(form.gamma) || 0.1,
      sigma: Number(form.sigma) || 0.2,
      mu: Number(form.mu) || 0.005,
      vaccinationRate: Number(interventionVaxRate) || 0,
      weatherAmplitude: Number(form.weather_amplitude) || 0,
      campusAreaM2: Number(form.campus_area_m2) || 2500,
      method: form.method || 'rk4',
    })
  }, [form, contactReductionPct, interventionVaxRate])

  const chartData = useMemo(() => {
    const len = Math.min(baseline.timeline.length, intervention.timeline.length)
    return Array.from({ length: len }, (_, i) => ({
      day: baseline.timeline[i].day,
      Baseline: Math.round(baseline.timeline[i].I),
      Intervention: Math.round(intervention.timeline[i].I),
    }))
  }, [baseline, intervention])

  const peakSaved = Math.round(baseline.peak_infected - intervention.peak_infected)
  const peakPct =
    baseline.peak_infected > 0
      ? ((peakSaved / baseline.peak_infected) * 100).toFixed(1)
      : '0.0'
  const bedDelta =
    Math.round(baseline.peak_infected * 0.08) - Math.round(intervention.peak_infected * 0.08)
  const livesDelta = Math.round(baseline.total_deaths - intervention.total_deaths)

  const handleDownloadPdf = () => {
    exportScenarioComparisonPdf({
      baseline,
      intervention,
      author,
      baselineLabel: 'Scenario A: Baseline (no added measures)',
      interventionLabel: `Scenario B: ${contactReductionPct}% lower transmission + ${(
        interventionVaxRate * 100
      ).toFixed(1)}%/day vaccination`,
    })
  }

  return (
    <div className="space-y-6">
      <div className="health-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-normal text-lg text-[var(--text)]">
              Side-by-side scenario comparison
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Compare your current baseline against a combined public health intervention for{' '}
              <strong>{baseline.location}</strong> ({baseline.disease}).
            </p>
          </div>
          <button type="button" onClick={handleDownloadPdf} className="btn-primary text-xs">
            <FileDown className="w-4 h-4" />
            <span>Download Comparison PDF Brief</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4 p-4 rounded bg-[var(--bg)] border border-[var(--border)]">
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between font-medium text-[var(--text)]">
              <span>Transmission reduction (hygiene, WASH, outreach)</span>
              <span className="font-mono text-[var(--accent)]">{contactReductionPct}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="70"
              step="5"
              value={contactReductionPct}
              onChange={(e) => setContactReductionPct(Number(e.target.value))}
              className="w-full accent-[#C9A227]"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between font-medium text-[var(--text)]">
              <span>Daily vaccination coverage</span>
              <span className="font-mono text-[var(--accent)]">
                {(interventionVaxRate * 100).toFixed(1)}% / day
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="0.05"
              step="0.005"
              value={interventionVaxRate}
              onChange={(e) => setInterventionVaxRate(Number(e.target.value))}
              className="w-full accent-[#C9A227]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--border)] rounded divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
          <div className="p-4">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Peak cases averted</span>
            <span className="font-display font-normal text-xl text-[var(--accent)] tabular-nums">
              {peakSaved >= 0 ? `-${peakSaved.toLocaleString()}` : `+${Math.abs(peakSaved).toLocaleString()}`}
            </span>
            <span className="block text-[11px] text-[var(--text-muted)] font-mono">{peakPct}% peak change</span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Acute beds spared (8%)</span>
            <span className="font-display font-normal text-xl text-[var(--text)] tabular-nums">
              {bedDelta >= 0 ? bedDelta.toLocaleString() : 0} beds
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Estimated deaths averted</span>
            <span className="font-display font-normal text-xl text-[var(--text)] tabular-nums">
              {livesDelta >= 0 ? livesDelta.toLocaleString() : 0}
            </span>
          </div>
          <div className="p-4">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">Peak day shift</span>
            <span className="font-display font-normal text-xl text-[var(--text)] tabular-nums">
              Day {baseline.peak_day} → {intervention.peak_day}
            </span>
          </div>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE3DF" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#4A5852' }} />
              <YAxis tick={{ fontSize: 11, fill: '#4A5852' }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="Baseline"
                stroke="#B91C1C"
                strokeWidth={2}
                dot={false}
                name="Scenario A: Baseline"
              />
              <Line
                type="monotone"
                dataKey="Intervention"
                stroke="#83660A"
                strokeWidth={2.5}
                dot={false}
                name="Scenario B: Intervention"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto border border-[var(--border)] rounded">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] font-mono">
              <tr>
                <th className="p-3">Metric</th>
                <th className="p-3">Scenario A (Baseline)</th>
                <th className="p-3">Scenario B (Intervention)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-mono tabular-nums">
              <tr>
                <td className="p-3 font-body font-medium text-[var(--text)]">Basic / Effective R₀</td>
                <td className="p-3">{baseline.r0.toFixed(2)}</td>
                <td className="p-3 text-[var(--accent)] font-semibold">{intervention.r0.toFixed(2)}</td>
              </tr>
              <tr>
                <td className="p-3 font-body font-medium text-[var(--text)]">Peak active cases (I)</td>
                <td className="p-3">{Math.round(baseline.peak_infected).toLocaleString()}</td>
                <td className="p-3 text-[var(--accent)] font-semibold">{Math.round(intervention.peak_infected).toLocaleString()}</td>
              </tr>
              <tr>
                <td className="p-3 font-body font-medium text-[var(--text)]">Cumulative infections</td>
                <td className="p-3">{Math.round(baseline.total_infected).toLocaleString()}</td>
                <td className="p-3">{Math.round(intervention.total_infected).toLocaleString()}</td>
              </tr>
              <tr>
                <td className="p-3 font-body font-medium text-[var(--text)]">Projected fatalities</td>
                <td className="p-3">{Math.round(baseline.total_deaths).toLocaleString()}</td>
                <td className="p-3">{Math.round(intervention.total_deaths).toLocaleString()}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
