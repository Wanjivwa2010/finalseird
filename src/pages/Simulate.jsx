import React, { useState, useEffect, useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { DISEASES, runSimulation, generateSummary } from '../lib/engine.js'
import { saveSimulationRun } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { HOSPITALS_DIRECTORY } from '../lib/hospitalsDirectory.js'
import {
  getOutbreakReports,
  addOutbreakReport,
  deleteOutbreakReport,
} from '../lib/offlineStores.js'
import { exportSitRepPdf } from '../lib/pdfExport.js'
import SeirdChart from '../components/SeirdChart.jsx'
import { GeminiChat } from '../components/GeminiChat.jsx'
import { SeirdSimulationEngine } from '../components/SeirdSimulationEngine.tsx'
import { SpatialAreaMap } from '../components/SpatialAreaMap.tsx'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'
import InstitutionPicker from '../components/InstitutionPicker.jsx'
import { OutbreakAlertBanner } from '../components/OutbreakAlertBanner'
import { DEFAULT_OUTBREAK_THRESHOLDS, evaluateOutbreakAlerts } from '../lib/outbreakAlerts'
import { downloadCsvFile } from '../lib/exportCsv'
import {
  Play,
  CheckCircle,
  Activity,
  Sliders,
  Download,
  Lock,
  Compass,
  MessageSquare,
  ClipboardPlus,
  BarChart3,
  FileText,
  Trash2,
} from 'lucide-react'

const initial = {
  location: 'District Health Campus',
  disease: 'Malaria',
  population: 1000,
  initial_exposed: 0,
  initial_infected: 1,
  days: 120,
  beta: 0.15,
  sigma: 0.15,
  gamma: 0.05,
  mu: 0.0,
  vaccination_rate: 0.0,
  weather_amplitude: 0.0,
  campus_area_m2: 2500,
  method: 'rk4',
}

const NUMERIC_FIELDS = [
  'population',
  'initial_exposed',
  'initial_infected',
  'days',
  'beta',
  'sigma',
  'gamma',
  'mu',
  'vaccination_rate',
  'weather_amplitude',
  'campus_area_m2',
]

const ZAMBIA_DISTRICTS = [
  { district: 'Lusaka', province: 'Lusaka', population: 3079000, areaM2: 360000000 },
  { district: 'Ndola', province: 'Copperbelt', population: 624000, areaM2: 110000000 },
  { district: 'Kitwe', province: 'Copperbelt', population: 661000, areaM2: 77700000 },
  { district: 'Livingstone', province: 'Southern', population: 177000, areaM2: 69500000 },
  { district: 'Chipata', province: 'Eastern', population: 522000, areaM2: 112000000 },
  { district: 'Kasama', province: 'Northern', population: 245000, areaM2: 95000000 },
  { district: 'Solwezi', province: 'North-Western', population: 332000, areaM2: 88000000 },
]

function Field({ label, help, children }) {
  return (
    <div>
      <label className="field-label">{label}</label>
      {children}
      {help && <p className="text-xs text-[var(--text-subtle)] mt-1">{help}</p>}
    </div>
  )
}

export default function Simulate() {
  const location = useLocation()
  const [form, setForm] = useState(initial)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState('chart') // 'chart' | 'engine' | 'map' | 'ai' | 'field' | 'compare'
  const [billingOpen, setBillingOpen] = useState(false)
  const [billingContext, setBillingContext] = useState('Pro feature')
  const [alertThresholds, setAlertThresholds] = useState(DEFAULT_OUTBREAK_THRESHOLDS)
  const { user, profile, isAdmin, isSubscribed } = useAuth()

  // Admin-Isolated Field Reporting & Multi-District Compare State
  const [fieldReports, setFieldReports] = useState(() => getOutbreakReports(user?.uid || null, isAdmin))

  useEffect(() => {
    setFieldReports(getOutbreakReports(user?.uid || null, isAdmin))
  }, [user?.uid, isAdmin])
  const [repDistrict, setRepDistrict] = useState('Lusaka')
  const [repProvince, setRepProvince] = useState('Lusaka')
  const [repFacility, setRepFacility] = useState('')
  const [repDisease, setRepDisease] = useState('Cholera')
  const [repCases, setRepCases] = useState('12')
  const [repHosp, setRepHosp] = useState('4')
  const [repDeaths, setRepDeaths] = useState('0')
  const [repSeverity, setRepSeverity] = useState('Elevated')
  const [repNotes, setRepNotes] = useState('')

  const [selectedDistricts, setSelectedDistricts] = useState(['Lusaka', 'Ndola', 'Livingstone'])
  const [compareDisease, setCompareDisease] = useState('Cholera')

  useEffect(() => {
    if (location.state && location.state.spatialData) {
      const spatial = location.state.spatialData
      setForm((prev) => ({
        ...prev,
        location: spatial.placeName || prev.location,
        campus_area_m2: Math.round(spatial.areaM2) || prev.campus_area_m2,
        population: spatial.populationDensity
          ? Math.round(spatial.populationDensity * spatial.areaKm2) || prev.population
          : prev.population,
      }))
    }
  }, [location.state])

  const livePreviewResult = useMemo(() => {
    const pop = Number(form.population)
    const initI = Number(form.initial_infected)
    const initE = Number(form.initial_exposed) || 0
    const days = Number(form.days)
    if (!Number.isFinite(pop) || pop < 2 || !Number.isFinite(days) || days < 1) return null
    if (!Number.isFinite(initI) || initI < 1 || initI + initE >= pop) return null
    return runSimulation({
      location: form.location,
      disease: form.disease,
      population: pop,
      initialInfected: initI,
      initialExposed: initE,
      days: Math.min(365, days),
      beta: Number(form.beta) || 0,
      gamma: Number(form.gamma) || 0,
      sigma: Number(form.sigma) || 0,
      mu: Number(form.mu) || 0,
      vaccinationRate: Number(form.vaccination_rate) || 0,
      weatherAmplitude: Number(form.weather_amplitude) || 0,
      campusAreaM2: Number(form.campus_area_m2) || 2500,
      method: form.method || 'rk4',
    })
  }, [form])

  const alertEvaluation = useMemo(() => {
    return evaluateOutbreakAlerts(livePreviewResult || result, alertThresholds)
  }, [livePreviewResult, result, alertThresholds])

  const handleApplyVaccinationMitigation = () => {
    const nextForm = { ...form, vaccination_rate: 0.01 }
    setForm(nextForm)
    if (result) {
      const nextRes = runSimulation({
        location: nextForm.location,
        disease: nextForm.disease,
        population: Number(nextForm.population),
        initialInfected: Number(nextForm.initial_infected),
        initialExposed: Number(nextForm.initial_exposed) || 0,
        days: Number(nextForm.days),
        beta: Number(nextForm.beta),
        gamma: Number(nextForm.gamma),
        sigma: Number(nextForm.sigma),
        mu: Number(nextForm.mu),
        vaccinationRate: 0.01,
        weatherAmplitude: Number(nextForm.weather_amplitude),
        campusAreaM2: Number(nextForm.campus_area_m2),
        method: nextForm.method,
      })
      setResult(nextRes)
    }
  }

  const districtComparisons = useMemo(() => {
    const preset = DISEASES[compareDisease] || DISEASES.Malaria
    return selectedDistricts
      .map((name) => ZAMBIA_DISTRICTS.find((d) => d.district === name))
      .filter(Boolean)
      .map((d) => {
        const sim = runSimulation({
          location: d.district,
          disease: compareDisease,
          population: d.population,
          initialInfected: 15,
          initialExposed: 25,
          days: 90,
          beta: preset.beta,
          gamma: preset.gamma,
          sigma: preset.sigma,
          mu: preset.mu,
          vaccinationRate: Number(form.vaccination_rate) || 0,
          weatherAmplitude: Number(form.weather_amplitude) || 0,
          campusAreaM2: d.areaM2,
          method: 'rk4',
        })
        const facilityCount = HOSPITALS_DIRECTORY.filter(
          (h) =>
            (h.district || '').toLowerCase().includes(d.district.toLowerCase()) ||
            (h.city || '').toLowerCase().includes(d.district.toLowerCase()) ||
            h.province.toLowerCase() === d.province.toLowerCase()
        ).length
        return {
          district: d.district,
          province: d.province,
          population: d.population,
          peakInfected: sim.peak_infected,
          peakDay: sim.peak_day,
          bedDemand: Math.max(1, Math.round(sim.peak_infected * 0.08)),
          facilityCount,
        }
      })
  }, [selectedDistricts, compareDisease, form.vaccination_rate, form.weather_amplitude])

  const handleExportCsv = () => {
    if (!isSubscribed) {
      setBillingContext('CSV data export')
      setBillingOpen(true)
      return
    }
    if (!result || !result.timeline) return

    const headers = ['Day', 'Susceptible (S)', 'Exposed (E)', 'Infected (I)', 'Recovered (R)', 'Deceased (D)']
    const rows = result.timeline.map((row) => [
      row.day,
      Math.round(row.S),
      Math.round(row.E),
      Math.round(row.I),
      Math.round(row.R),
      Math.round(row.D),
    ])

    const meta = [
      `# Sentinel SEIRD Outbreak Export`,
      `# Location: ${result.location}`,
      `# Disease: ${result.disease}`,
      `# Population: ${result.population}`,
      `# Basic R0: ${result.r0.toFixed(3)}`,
      `# Peak Day: Day ${result.peak_day}`,
      `# Export Date: ${new Date().toISOString()}`,
      '',
    ]

    const csvText = meta.join('\n') + headers.join(',') + '\n' + rows.map((r) => r.join(',')).join('\n')
    downloadCsvFile(csvText, `Sentinel_${result.location.replace(/\s+/g, '_')}_SEIRD.csv`)
  }

  const handleExportSitRep = () => {
    exportSitRepPdf({
      simulation: result,
      fieldReports,
      districtComparisons,
      author: profile?.username || user?.email || 'Public Health Officer',
    })
  }

  const handleAddFieldReport = (e) => {
    e.preventDefault()
    if (!user?.uid || !isAdmin) return
    const next = addOutbreakReport(
      user.uid,
      {
        district: repDistrict,
        province: repProvince,
        facilityName: repFacility || `${repDistrict} District Health Office`,
        disease: repDisease,
        suspectedCases: repCases,
        hospitalized: repHosp,
        deaths: repDeaths,
        severity: repSeverity,
        notes: repNotes,
      },
      isAdmin
    )
    setFieldReports(next)
    setRepFacility('')
    setRepNotes('')
  }

  const loadReportIntoSimulator = (rep) => {
    const preset = DISEASES[rep.disease] || DISEASES.Malaria
    setForm((f) => ({
      ...f,
      location: `${rep.district} (${rep.province})`,
      disease: DISEASES[rep.disease] ? rep.disease : f.disease,
      initial_infected: Math.max(1, Number(rep.suspectedCases) || 1),
      beta: preset.beta,
      gamma: preset.gamma,
      sigma: preset.sigma,
      mu: preset.mu,
    }))
    setActiveTab('chart')
  }

  const toggleDistrict = (dName) => {
    setSelectedDistricts((prev) =>
      prev.includes(dName)
        ? prev.length > 1
          ? prev.filter((x) => x !== dName)
          : prev
        : [...prev, dName]
    )
  }

  const onDiseaseChange = (e) => {
    const disease = e.target.value
    const preset = DISEASES[disease]
    setForm((f) => ({
      ...f,
      disease,
      ...(preset
        ? {
            beta: preset.beta,
            gamma: preset.gamma,
            sigma: preset.sigma,
            mu: preset.mu,
          }
        : {}),
    }))
  }

  const onChange = (key) => (e) => {
    const raw = e.target.value
    setForm((f) => ({
      ...f,
      [key]: NUMERIC_FIELDS.includes(key) ? (raw === '' ? '' : Number(raw)) : raw,
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaved(false)

    const pop = Number(form.population)
    const initI = Number(form.initial_infected)
    const initE = Number(form.initial_exposed) || 0
    if (initI + initE >= pop) {
      setError('Initial exposed + initial infected cannot exceed total population.')
      return
    }

    const res = runSimulation({
      location: form.location,
      disease: form.disease,
      population: pop,
      initialInfected: initI,
      initialExposed: initE,
      days: Number(form.days),
      beta: Number(form.beta),
      gamma: Number(form.gamma),
      sigma: Number(form.sigma),
      mu: Number(form.mu),
      vaccinationRate: Number(form.vaccination_rate),
      weatherAmplitude: Number(form.weather_amplitude),
      campusAreaM2: Number(form.campus_area_m2),
      method: form.method,
    })
    setResult(res)

    if (user) {
      setSaving(true)
      try {
        await saveSimulationRun(user.uid, res)
        setSaved(true)
      } catch (err) {
        console.error('Run save error:', err)
        setError(`Simulation completed, but saving failed: ${err.message}`)
      } finally {
        setSaving(false)
      }
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext={billingContext}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[var(--text)] tracking-tight">
            SEIRD epidemic simulator &amp; district command
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-1 max-w-prose">
            Run RK4 compartmental models, record district field outbreaks, compare resource demand,
            and export one-click Situation Report PDFs.
          </p>
        </div>

        <button type="button" onClick={handleExportSitRep} className="btn-primary text-xs">
          <FileText className="w-4 h-4" />
          <span>Export SitRep PDF</span>
        </button>
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded-xl">
        {[
          { id: 'chart', label: 'Standard run', icon: Activity },
          { id: 'field', label: `Field reports (${fieldReports.length})`, icon: ClipboardPlus },
          { id: 'compare', label: 'District compare', icon: BarChart3 },
          { id: 'engine', label: 'Interactive engine', icon: Sliders },
          { id: 'map', label: 'Spatial map', icon: Compass },
          { id: 'ai', label: 'Epidemiology assistant', icon: MessageSquare },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              activeTab === id
                ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold shadow-xs'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            <Icon className="w-4 h-4 text-[var(--accent)]" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* FIELD OUTBREAK REPORTING TAB */}
      {activeTab === 'field' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleAddFieldReport} className="lg:col-span-5 health-card p-6 space-y-4">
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
              <button type="button" onClick={handleExportSitRep} className="btn-secondary !min-h-[38px] text-xs">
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
                      onClick={() => loadReportIntoSimulator(rep)}
                      className="btn-secondary !min-h-[36px] text-xs"
                    >
                      Model in SEIRD
                    </button>
                    <button
                      type="button"
                      onClick={() => setFieldReports(deleteOutbreakReport(user?.uid || null, rep.id, isAdmin))}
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
      )}

      {/* MULTI-DISTRICT COMPARISON TAB */}
      {activeTab === 'compare' && (
        <div className="health-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--text)]">
                Multi-district outbreak &amp; hospital bed demand comparison
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Compare 90-day SEIRD peak active load, estimated 8% acute bed demand, and mapped Zambian clinics.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={compareDisease}
                onChange={(e) => setCompareDisease(e.target.value)}
                className="field-input !w-auto text-xs"
              >
                {Object.keys(DISEASES).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
              <button type="button" onClick={handleExportSitRep} className="btn-primary text-xs">
                <FileText className="w-4 h-4" />
                <span>SitRep PDF</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ZAMBIA_DISTRICTS.map((d) => {
              const active = selectedDistricts.includes(d.district)
              return (
                <button
                  key={d.district}
                  type="button"
                  onClick={() => toggleDistrict(d.district)}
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
      )}

      {activeTab === 'map' && (
        <div className="mb-10 space-y-4">
          <SpatialAreaMap
            initialPopulation={Number(form.population) || 1000}
            defaultLocationName={form.location || 'Lusaka, Zambia'}
            onAreaCalculated={(spatial) => {
              setForm((prev) => ({
                ...prev,
                location: spatial.placeName || prev.location,
                campus_area_m2: Math.round(spatial.areaM2) || prev.campus_area_m2,
                population: spatial.populationDensity
                  ? Math.round(spatial.populationDensity * spatial.areaKm2) || prev.population
                  : prev.population,
              }))
              setActiveTab('chart')
            }}
          />
        </div>
      )}

      {activeTab === 'engine' && (
        <div className="mb-10">
          <SeirdSimulationEngine />
        </div>
      )}

      <div className={`grid md:grid-cols-[320px_1fr] lg:grid-cols-[380px_1fr] gap-6 lg:gap-8 ${activeTab !== 'chart' && activeTab !== 'ai' ? 'hidden' : ''}`}>
        <form onSubmit={handleSubmit} className="health-card p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <span className="text-xs font-semibold text-[var(--text)]">Model parameters</span>
            <span className="status-badge">SEIRD ODE</span>
          </div>

          <InstitutionPicker
            onSelect={({ name, areaM2 }) =>
              setForm((f) => ({ ...f, location: name, campus_area_m2: areaM2 }))
            }
          />

          <Field label="Location name">
            <input className="field-input" value={form.location} onChange={onChange('location')} required />
          </Field>

          <Field label="Disease preset">
            <select className="field-input font-medium tabular-nums" value={form.disease} onChange={onDiseaseChange}>
              {Object.keys(DISEASES).map((d) => (
                <option key={d} value={d}>
                  {d} (R₀ ≈ {DISEASES[d].r0_est})
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Population">
              <input type="number" min={2} className="field-input font-mono tabular-nums" value={form.population} onChange={onChange('population')} required />
            </Field>
            <Field label="Simulation days">
              <input type="number" min={1} max={1000} className="field-input font-mono tabular-nums" value={form.days} onChange={onChange('days')} required />
            </Field>
            <Field label="Initial exposed (E)">
              <input type="number" min={0} className="field-input font-mono tabular-nums" value={form.initial_exposed} onChange={onChange('initial_exposed')} />
            </Field>
            <Field label="Initial infected (I)">
              <input type="number" min={1} className="field-input font-mono tabular-nums" value={form.initial_infected} onChange={onChange('initial_infected')} required />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="β Transmission rate">
              <input type="number" step="0.01" min={0} max={1} className="field-input font-mono tabular-nums" value={form.beta} onChange={onChange('beta')} />
            </Field>
            <Field label="σ Incubation rate">
              <input type="number" step="0.01" min={0} max={1} className="field-input font-mono tabular-nums" value={form.sigma} onChange={onChange('sigma')} />
            </Field>
            <Field label="γ Recovery rate">
              <input type="number" step="0.01" min={0} max={1} className="field-input font-mono tabular-nums" value={form.gamma} onChange={onChange('gamma')} />
            </Field>
            <Field label="μ Daily mortality">
              <input type="number" step="0.001" min={0} max={1} className="field-input font-mono tabular-nums" value={form.mu} onChange={onChange('mu')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="v Vaccination rate" help="Daily share vaccinated">
              <input type="number" step="0.01" min={0} max={1} className="field-input font-mono tabular-nums" value={form.vaccination_rate} onChange={onChange('vaccination_rate')} />
            </Field>
            <Field label="w Seasonal forcing" help="0 = flat, 0.2 = ±20%">
              <input type="number" step="0.01" min={0} max={1} className="field-input font-mono tabular-nums" value={form.weather_amplitude} onChange={onChange('weather_amplitude')} />
            </Field>
          </div>

          <Field label="Campus area (m²)" help="Density adjustment threshold">
            <input type="number" min={1} className="field-input font-mono tabular-nums" value={form.campus_area_m2} onChange={onChange('campus_area_m2')} />
          </Field>

          <Field label="Integration method">
            <select className="field-input font-mono" value={form.method} onChange={onChange('method')}>
              <option value="rk4">Runge-Kutta 4 (4th-order ODE)</option>
              <option value="euler">Euler method (1st-order step)</option>
            </select>
          </Field>

          {error && (
            <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-3 rounded-xl border border-[rgba(185,28,28,0.2)]" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={saving}>
            <Play className="w-4 h-4" />
            <span>{saving ? 'Running & saving…' : 'Run simulation'}</span>
          </button>

          {saved && (
            <div className="flex items-center gap-2 text-xs text-[var(--accent-hover)] font-medium bg-[var(--accent-soft)] p-2.5 rounded-xl border border-[rgba(4,120,87,0.2)]" role="status">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>Simulation saved to your history.</span>
            </div>
          )}
        </form>

        <div className="space-y-6">
          {activeTab === 'chart' && (
            <OutbreakAlertBanner
              evaluation={alertEvaluation}
              thresholds={alertThresholds}
              onThresholdsChange={setAlertThresholds}
              contextTag={result ? 'Live model telemetry' : 'Live parameter preview'}
              vaccinationRate={Number(form.vaccination_rate) || 0}
              onApplyMitigation={handleApplyVaccinationMitigation}
            />
          )}

          {activeTab === 'ai' ? (
            <GeminiChat simulationContext={result || form} />
          ) : !result ? (
            <div className="health-card p-12 text-center text-[var(--text-muted)] space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--surface-muted)] mx-auto flex items-center justify-center text-[var(--text)]">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-[var(--text)] text-base">
                  No simulation run yet
                </h3>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto mt-1">
                  Configure parameters or load a field outbreak report, then click Run simulation to
                  compute the SEIRD curve and export SitRep briefings.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="health-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border)] mb-4">
                  <div>
                    <h3 className="font-display font-bold text-lg text-[var(--text)]">
                      {result.location} — {result.disease}
                    </h3>
                    <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                      N = {result.population.toLocaleString()} · Solver: {result.method.toUpperCase()} · Effective β = {result.effective_beta.toFixed(3)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={handleExportSitRep} className="btn-secondary text-xs !min-h-[38px]">
                      <FileText className="w-4 h-4 text-[var(--accent)]" />
                      <span>SitRep PDF</span>
                    </button>
                    <button type="button" onClick={handleExportCsv} className="btn-primary text-xs !min-h-[38px]" title="Export run results to CSV">
                      {isSubscribed ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      <span>Export CSV</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('ai')} className="btn-secondary text-xs !min-h-[38px]">
                      <MessageSquare className="w-4 h-4" />
                      <span>Ask assistant</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 border border-[var(--border)] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                  <Stat label="Basic R₀" value={result.r0.toFixed(2)} alert={result.r0 > 1.5} />
                  <Stat label="Peak day" value={`Day ${result.peak_day}`} />
                  <Stat label="Peak active (I)" value={result.peak_infected.toLocaleString()} />
                  <Stat label="Total infected" value={result.total_infected.toLocaleString()} />
                  <Stat label="Fatalities" value={result.total_deaths.toLocaleString()} />
                </div>

                <div className="mt-6 relative">
                  {!isSubscribed && (
                    <div className="absolute inset-0 z-20 bg-white/95 flex flex-col items-center justify-center p-6 text-center rounded-xl border border-[var(--border)]">
                      <div className="w-10 h-10 bg-[var(--surface-muted)] text-[var(--text)] rounded-xl flex items-center justify-center mb-3">
                        <Lock className="w-5 h-5" />
                      </div>
                      <h4 className="font-display font-bold text-base text-[var(--text)] mb-1">
                        Trajectory charts require an active license
                      </h4>
                      <p className="text-xs text-[var(--text-muted)] max-w-sm mb-4">
                        Viewing interactive compartmental curves and exporting CSV time series
                        requires an active subscription or district license.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBillingContext('Epidemic trajectory graphs')
                          setBillingOpen(true)
                        }}
                        className="btn-primary text-xs"
                      >
                        Subscribe or redeem key
                      </button>
                    </div>
                  )}
                  <SeirdChart
                    result={result}
                    alertThresholdCount={Math.round(
                      (Number(result.population) * alertThresholds.peakShareCriticalPct) / 100
                    )}
                    alertThresholdPct={alertThresholds.peakShareCriticalPct}
                  />
                </div>
              </div>

              <div className="health-card p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display font-bold text-base text-[var(--text)]">
                    Epidemiological brief
                  </h2>
                </div>
                {isSubscribed ? (
                  <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line bg-[var(--bg)] p-4 rounded-xl border border-[var(--border)] font-body max-w-prose">
                    {generateSummary(result)}
                  </p>
                ) : (
                  <div className="text-sm text-[var(--text-muted)] bg-[var(--bg)] p-4 rounded-xl border border-[var(--border)]">
                    <p className="mb-3 max-w-prose">
                      Detailed analytical briefs and intervention summaries are included with an
                      active subscription.
                    </p>
                    <Link to="/subscribe" className="btn-primary text-xs">
                      View membership plans
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, alert }) {
  return (
    <div className="p-3">
      <div className="font-mono text-[11px] text-[var(--text-subtle)]">{label}</div>
      <div className={`font-display text-lg font-bold tabular-nums mt-0.5 ${alert ? 'text-[var(--danger)]' : 'text-[var(--text)]'}`}>
        {value}
      </div>
    </div>
  )
}
