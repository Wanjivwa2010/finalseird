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
import { EpidemiologyAdvisor } from '../components/EpidemiologyAdvisor.jsx'
import { SeirdSimulationEngine } from '../components/SeirdSimulationEngine.tsx'
import { SpatialAreaMap } from '../components/SpatialAreaMap.tsx'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'
import InstitutionPicker from '../components/InstitutionPicker.jsx'
import { OutbreakAlertBanner } from '../components/OutbreakAlertBanner'
import { DEFAULT_OUTBREAK_THRESHOLDS, evaluateOutbreakAlerts } from '../lib/outbreakAlerts'
import { downloadCsvFile } from '../lib/exportCsv'
import { FieldReportsTab } from '../components/simulate/FieldReportsTab.jsx'
import { DistrictCompareTab } from '../components/simulate/DistrictCompareTab.jsx'
import { ScenarioCompareTab } from '../components/simulate/ScenarioCompareTab.jsx'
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
  GitCompare,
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

export default function Simulate() {
  const location = useLocation()
  const [form, setForm] = useState(initial)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [activeTab, setActiveTab] = useState('chart')
  const [billingOpen, setBillingOpen] = useState(false)
  const [billingContext, setBillingContext] = useState('Pro feature')
  const [alertThresholds, setAlertThresholds] = useState(DEFAULT_OUTBREAK_THRESHOLDS)
  const { user, profile, isAdmin, canAccessPredictor, isSubscribed } = useAuth()
  const canUseFieldReports = isAdmin || canAccessPredictor

  const [fieldReports, setFieldReports] = useState(() => getOutbreakReports(user?.uid || null, canUseFieldReports))
  const [selectedDistricts, setSelectedDistricts] = useState(['Lusaka', 'Ndola', 'Livingstone'])
  const [compareDisease, setCompareDisease] = useState('Cholera')

  useEffect(() => {
    setFieldReports(getOutbreakReports(user?.uid || null, canUseFieldReports))
  }, [user?.uid, canUseFieldReports])

  useEffect(() => {
    if (location.state?.spatialData) {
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

  const alertEvaluation = useMemo(
    () => evaluateOutbreakAlerts(livePreviewResult || result, alertThresholds),
    [livePreviewResult, result, alertThresholds]
  )

  const handleApplyVaccinationMitigation = () => {
    const nextForm = { ...form, vaccination_rate: 0.01 }
    setForm(nextForm)
    if (result) {
      setResult(
        runSimulation({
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
      )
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

  const authorName = profile?.username || user?.email || 'Public Health Officer'

  const handleExportCsv = () => {
    if (!isSubscribed && !isAdmin) {
      setBillingContext('CSV data export')
      setBillingOpen(true)
      return
    }
    if (!result?.timeline) return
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
      `# Sentinel Outbreak Forecast Export`,
      `# Location: ${result.location}`,
      `# Disease: ${result.disease}`,
      `# Population: ${result.population}`,
      `# Basic R0: ${result.r0.toFixed(3)}`,
      `# Peak Day: Day ${result.peak_day}`,
      `# Export Date: ${new Date().toISOString()}`,
      '',
    ]
    downloadCsvFile(
      meta.join('\n') + headers.join(',') + '\n' + rows.map((r) => r.join(',')).join('\n'),
      `Sentinel_${result.location.replace(/\s+/g, '_')}_Forecast.csv`
    )
  }

  const handleExportSitRep = () => {
    exportSitRepPdf({
      simulation: result,
      fieldReports,
      districtComparisons,
      author: authorName,
    })
  }

  const handleAddFieldReport = (reportPayload) => {
    if (!user?.uid || !canUseFieldReports) return
    setFieldReports(addOutbreakReport(user.uid, reportPayload, canUseFieldReports))
  }

  const handleDeleteFieldReport = (reportId) => {
    setFieldReports(deleteOutbreakReport(user?.uid || null, reportId, canUseFieldReports))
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
        ? { beta: preset.beta, gamma: preset.gamma, sigma: preset.sigma, mu: preset.mu }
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
          <h1 className="font-display font-normal text-2xl sm:text-3xl text-[var(--text)] tracking-tight">
            Outbreak forecasting simulator &amp; district command
          </h1>
          <p className="text-[var(--text-muted)] text-sm mt-1 max-w-prose">
            Run adaptive epidemiological forecasts, compare intervention scenarios side by side, log
            district field outbreaks, and export PDF briefs.
          </p>
        </div>
        <button type="button" onClick={handleExportSitRep} className="btn-primary text-xs">
          <FileText className="w-4 h-4" />
          <span>Export SitRep PDF</span>
        </button>
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded">
        {[
          { id: 'chart', label: 'Standard run', icon: Activity },
          { id: 'scenarios', label: 'Scenario compare', icon: GitCompare },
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

      {activeTab === 'scenarios' && (
        <ScenarioCompareTab form={form} author={authorName} />
      )}

      {activeTab === 'field' && (
        <FieldReportsTab
          fieldReports={fieldReports}
          onAddReport={handleAddFieldReport}
          onDeleteReport={handleDeleteFieldReport}
          onLoadIntoSimulator={loadReportIntoSimulator}
          onExportSitRep={handleExportSitRep}
        />
      )}

      {activeTab === 'compare' && (
        <DistrictCompareTab
          districts={ZAMBIA_DISTRICTS}
          selectedDistricts={selectedDistricts}
          onToggleDistrict={toggleDistrict}
          compareDisease={compareDisease}
          onChangeDisease={setCompareDisease}
          districtComparisons={districtComparisons}
          onExportSitRep={handleExportSitRep}
        />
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
          <div className="pb-3 border-b border-[var(--border)]">
            <span className="text-xs font-semibold text-[var(--text)]">Model parameters</span>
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
            <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-3 rounded border border-[rgba(185,28,28,0.2)]" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary w-full" disabled={saving}>
            <Play className="w-4 h-4" />
            <span>{saving ? 'Running & saving…' : 'Run simulation'}</span>
          </button>

          {saved && (
            <div className="flex items-center gap-2 text-xs text-[var(--accent-hover)] font-medium bg-[var(--accent-soft)] p-2.5 rounded border border-[rgba(var(--accent-rgb),0.2)]" role="status">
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
            <EpidemiologyAdvisor simulationContext={result || form} />
          ) : !result ? (
            <div className="health-card p-12 text-center text-[var(--text-muted)] space-y-3">
              <div className="w-10 h-10 rounded bg-[var(--surface-muted)] mx-auto flex items-center justify-center text-[var(--text)]">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-semibold text-[var(--text)] text-base">
                  No simulation run yet
                </h3>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto mt-1">
                  Configure parameters or load a field outbreak report, then click Run simulation to
                  compute the forecast curve, or switch to Scenario compare for a side-by-side PDF brief.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="health-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border)] mb-4">
                  <div>
                    <h3 className="font-display font-normal text-lg text-[var(--text)]">
                      {result.location} — {result.disease}
                    </h3>
                    <p className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                      N = {result.population.toLocaleString()} · Solver: {result.method.toUpperCase()} · Effective β = {result.effective_beta.toFixed(3)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => setActiveTab('scenarios')} className="btn-secondary text-xs !min-h-[38px]">
                      <GitCompare className="w-4 h-4 text-[var(--accent)]" />
                      <span>Compare</span>
                    </button>
                    <button type="button" onClick={handleExportSitRep} className="btn-secondary text-xs !min-h-[38px]">
                      <FileText className="w-4 h-4 text-[var(--accent)]" />
                      <span>SitRep PDF</span>
                    </button>
                    <button type="button" onClick={handleExportCsv} className="btn-primary text-xs !min-h-[38px]" title="Export run results to CSV">
                      {(isSubscribed || isAdmin) ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                      <span>Export CSV</span>
                    </button>
                    <button type="button" onClick={() => setActiveTab('ai')} className="btn-secondary text-xs !min-h-[38px]">
                      <MessageSquare className="w-4 h-4" />
                      <span>Ask assistant</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 border border-[var(--border)] rounded divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                  <Stat label="Basic R₀" value={result.r0.toFixed(2)} alert={result.r0 > 1.5} />
                  <Stat label="Peak day" value={`Day ${result.peak_day}`} />
                  <Stat label="Peak active (I)" value={result.peak_infected.toLocaleString()} />
                  <Stat label="Total infected" value={result.total_infected.toLocaleString()} />
                  <Stat label="Fatalities" value={result.total_deaths.toLocaleString()} />
                </div>

                <div className="mt-6 relative">
                  {!isSubscribed && !isAdmin && (
                    <div className="absolute inset-0 z-20 bg-[var(--surface)]/95 flex flex-col items-center justify-center p-6 text-center rounded border border-[var(--border)]">
                      <div className="w-10 h-10 bg-[var(--surface-muted)] text-[var(--text)] rounded flex items-center justify-center mb-3">
                        <Lock className="w-5 h-5" />
                      </div>
                      <h4 className="font-display font-normal text-base text-[var(--text)] mb-1">
                        Trajectory charts require an active license
                      </h4>
                      <p className="text-xs text-[var(--text-muted)] max-w-sm mb-4">
                        Viewing interactive forecast curves and exporting CSV time series requires an
                        active subscription or district license.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBillingContext('Forecast trajectory graphs')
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
                  <h2 className="font-display font-normal text-base text-[var(--text)]">
                    Epidemiological brief
                  </h2>
                </div>
                {isSubscribed || isAdmin ? (
                  <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line bg-[var(--bg)] p-4 rounded border border-[var(--border)] font-body max-w-prose">
                    {generateSummary(result)}
                  </p>
                ) : (
                  <div className="text-sm text-[var(--text-muted)] bg-[var(--bg)] p-4 rounded border border-[var(--border)]">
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
