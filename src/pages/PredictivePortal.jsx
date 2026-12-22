import React, { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import {
  Activity,
  Compass,
  FileText,
  ShieldCheck,
  ArrowRight,
  Database,
  AlertTriangle,
  Sliders,
  Megaphone,
} from 'lucide-react'
import { simulateSeird } from '../lib/seirdEngine.ts'
import { useAuth } from '../lib/AuthContext.jsx'
import { getOutbreakReports } from '../lib/offlineStores.js'
import { getUserSimulationRuns } from '../lib/firestoreDb.js'

const DISTRICT_PRESETS = [
  { district: 'Lusaka', province: 'Lusaka', population: 3079000, areaM2: 360000000, focus: 'Urban cholera & respiratory surge' },
  { district: 'Ndola', province: 'Copperbelt', population: 624000, areaM2: 110000000, focus: 'Hospital bed & referral modeling' },
  { district: 'Kitwe', province: 'Copperbelt', population: 661000, areaM2: 77700000, focus: 'Dense urban corridor projection' },
  { district: 'Livingstone', province: 'Southern', population: 177000, areaM2: 69500000, focus: 'Seasonal malaria & border screening' },
  { district: 'Chipata', province: 'Eastern', population: 522000, areaM2: 112000000, focus: 'Provincial immunization planning' },
  { district: 'Solwezi', province: 'North-Western', population: 332000, areaM2: 88000000, focus: 'District outreach & stock forecasting' },
]

export default function PredictivePortal() {
  const { user, isAdmin, canAccessPredictor, profile } = useAuth()
  const navigate = useNavigate()
  const [cloudRuns, setCloudRuns] = useState([])
  const [runsLoading, setRunsLoading] = useState(true)

  const fieldReports = useMemo(
    () => getOutbreakReports(user?.uid || null, isAdmin),
    [user?.uid, isAdmin]
  )

  useEffect(() => {
    let active = true
    if (!user?.uid || !canAccessPredictor) {
      setCloudRuns([])
      setRunsLoading(false)
      return () => {
        active = false
      }
    }
    setRunsLoading(true)
    getUserSimulationRuns(user.uid, isAdmin)
      .then((runs) => {
        if (active) setCloudRuns(Array.isArray(runs) ? runs : [])
      })
      .catch(() => {
        if (active) setCloudRuns([])
      })
      .finally(() => {
        if (active) setRunsLoading(false)
      })
    return () => {
      active = false
    }
  }, [user?.uid, isAdmin, canAccessPredictor])

  const baseline = useMemo(
    () =>
      simulateSeird({
        population: 10000,
        initialInfected: 12,
        initialExposed: 8,
        days: 120,
        beta: 0.34,
        gamma: 0.09,
        sigma: 0.16,
        mu: 0.004,
      }),
    []
  )

  const chartData = useMemo(
    () =>
      baseline.I.map((val, day) => ({
        day,
        infected: Math.round(val),
        exposed: Math.round(baseline.E[day]),
        recovered: Math.round(baseline.R[day]),
      })),
    [baseline]
  )

  if (!user || !canAccessPredictor) return null

  const latestRun = cloudRuns[0] || null
  const activeSuspectedCases = fieldReports.reduce(
    (sum, item) => sum + (Number(item.suspectedCases) || 0),
    0
  )

  const launchDistrictPreset = (preset) => {
    navigate('/institutional/simulate', {
      state: {
        spatialData: {
          placeName: `${preset.district} District (${preset.province})`,
          population: preset.population,
          areaM2: preset.areaM2,
        },
      },
    })
  }

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Admin-Protected Institutional Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[var(--accent)]">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin Authenticated · Isolated Forecasting Workspace</span>
          </div>
          <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)]">
            Institutional Forecast Dashboard
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-prose">
            Dedicated outbreak modeling, district capacity forecasting, and epidemiological field
            reporting console isolated from standard consumer E-Health activities. Signed in as{' '}
            <span className="font-mono text-[var(--text)]">{profile?.email || user.email}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link to="/institutional/simulate" className="btn-primary text-xs">
            <Activity className="w-4 h-4" />
            <span>Launch Forecast Simulator</span>
          </Link>
          <Link to="/institutional/publish" className="btn-secondary text-xs">
            <Megaphone className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Publish Alerts &amp; Articles</span>
          </Link>
          <Link to="/institutional/map" className="btn-secondary text-xs">
            <Compass className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Spatial Map</span>
          </Link>
          {isAdmin && (
            <Link to="/admin" className="btn-secondary text-xs">
              <Sliders className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Admin Console</span>
            </Link>
          )}
        </div>
      </section>

      {/* Institutional KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="health-card p-5 space-y-1">
          <span className="text-xs font-mono text-[var(--text-subtle)] block">Saved Cloud Runs</span>
          <span className="font-display font-normal text-2xl text-[var(--text)] tabular-nums">
            {runsLoading ? '—' : cloudRuns.length}
          </span>
          <span className="text-xs text-[var(--text-muted)] block">Firestore isolated archive</span>
        </div>

        <div className="health-card p-5 space-y-1">
          <span className="text-xs font-mono text-[var(--text-subtle)] block">Field Incident Logs</span>
          <span className="font-display font-normal text-2xl text-[var(--accent)] tabular-nums">
            {fieldReports.length}
          </span>
          <span className="text-xs text-[var(--text-muted)] tabular-nums block">
            {activeSuspectedCases} suspected cases logged
          </span>
        </div>

        <div className="health-card p-5 space-y-1">
          <span className="text-xs font-mono text-[var(--text-subtle)] block">Latest Modeled R₀</span>
          <span className="font-display font-normal text-2xl text-[var(--text)] tabular-nums">
            {latestRun?.r0 ? Number(latestRun.r0).toFixed(2) : baseline.r0.toFixed(2)}
          </span>
          <span className="text-xs text-[var(--text-muted)] truncate block">
            {latestRun ? `${latestRun.disease} · ${latestRun.location}` : 'Reference forecast baseline'}
          </span>
        </div>

        <div className="health-card p-5 space-y-1">
          <span className="text-xs font-mono text-[var(--text-subtle)] block">Latest Peak Active</span>
          <span className="font-display font-normal text-2xl text-[var(--danger)] tabular-nums">
            {latestRun?.peak_infected
              ? Number(latestRun.peak_infected).toLocaleString()
              : Math.round(baseline.peakInfected).toLocaleString()}
          </span>
          <span className="text-xs text-[var(--text-muted)] block">Adaptive predictive model</span>
        </div>
      </section>

      {/* Main Split: Forecast Baseline Curve + Isolated Field Reports */}
      <section className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 health-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="font-display font-normal text-base text-[var(--text)]">
                Reference Outbreak Forecast Trajectory
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                N = 10,000 · 120-day Susceptible-Exposed-Infected-Recovered baseline
              </p>
            </div>
            <Link to="/institutional/simulate" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Open full simulator
            </Link>
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#4A5852' }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#4A5852' }} tickLine={false} width={40} />
              <Tooltip />
              <Line type="monotone" dataKey="infected" name="Infected" stroke="#B91C1C" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="exposed" name="Exposed" stroke="#B45309" strokeWidth={1.75} dot={false} />
              <Line type="monotone" dataKey="recovered" name="Recovered" stroke="#83660A" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="lg:col-span-5 health-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--warning)]" />
              <h2 className="font-display font-normal text-base text-[var(--text)]">
                Isolated Field Incidents
              </h2>
            </div>
            <Link to="/institutional/simulate" className="text-xs font-medium text-[var(--accent)] hover:underline">
              Manage logs
            </Link>
          </div>

          {fieldReports.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No institutional field incidents logged yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded bg-[var(--bg)]">
              {fieldReports.slice(0, 4).map((rep) => (
                <div key={rep.id} className="p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text)]">
                      {rep.district} — {rep.disease}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--warning)]">
                      {rep.severity}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {rep.facilityName} · Cases: {rep.suspectedCases} · Hosp: {rep.hospitalized}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Cloud Simulation Runs Table */}
      <section className="health-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display font-normal text-lg text-[var(--text)]">
              Recent Institutional Forecast Runs
            </h2>
          </div>
          <Link to="/institutional/history" className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1">
            <span>View all runs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {runsLoading ? (
          <p className="text-xs font-mono text-[var(--text-muted)] py-4">Loading institutional simulation archive…</p>
        ) : cloudRuns.length === 0 ? (
          <div className="p-6 rounded bg-[var(--bg)] border border-[var(--border)] text-center space-y-2">
            <p className="text-sm text-[var(--text-muted)]">No saved cloud forecast runs yet.</p>
            <Link to="/institutional/simulate" className="btn-primary text-xs inline-flex">
              Run your first simulation
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded overflow-hidden">
            {cloudRuns.slice(0, 5).map((run) => (
              <Link
                key={run.id}
                to={`/institutional/history/${run.id}`}
                className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 hover:bg-[var(--surface-muted)] transition-colors text-xs"
              >
                <div>
                  <span className="font-semibold text-[var(--text)] text-sm">
                    {run.disease} — {run.location}
                  </span>
                  <div className="font-mono text-[11px] text-[var(--text-subtle)] tabular-nums mt-0.5">
                    {new Date(run.created_at).toLocaleString()} · N = {Number(run.population).toLocaleString()} · {run.days} days
                  </div>
                </div>
                <div className="flex items-center gap-5 font-mono tabular-nums">
                  <span>R₀: <strong>{Number(run.r0 || 0).toFixed(2)}</strong></span>
                  <span>Peak: <strong>{Number(run.peak_infected || 0).toLocaleString()}</strong></span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--text-subtle)]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* District Quick-Launch Presets */}
      <section className="health-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-normal text-lg text-[var(--text)]">
              Quick-launch Zambian district models
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Preload population and area parameters into the outbreak simulator and SitRep generator.
            </p>
          </div>
          <span className="text-xs font-mono text-[var(--text-subtle)]">
            6 Provincial Hubs
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DISTRICT_PRESETS.map((preset) => (
            <button
              key={preset.district}
              type="button"
              onClick={() => launchDistrictPreset(preset)}
              className="p-4 rounded border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors text-left space-y-1 min-h-[44px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-semibold text-sm text-[var(--text)]">
                  {preset.district}
                </span>
                <span className="text-[11px] font-mono text-[var(--accent)]">
                  {preset.province}
                </span>
              </div>
              <div className="text-xs font-mono text-[var(--text-subtle)] tabular-nums">
                Pop. {preset.population.toLocaleString()} · {(preset.areaM2 / 1e6).toFixed(0)} km²
              </div>
              <p className="text-xs text-[var(--text-muted)]">{preset.focus}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Core Module Links */}
      <section className="grid md:grid-cols-3 gap-4">
        <Link to="/institutional/simulate" className="health-card p-5 space-y-1.5" data-interactive="true">
          <div className="flex items-center gap-2 font-display font-normal text-sm text-[var(--text)]">
            <Activity className="w-4 h-4 text-[var(--accent)]" />
            <span>Outbreak Simulator &amp; SitRep PDF</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Run RK4/Euler projections, compare districts, and export Situation Report PDFs.
          </p>
        </Link>
        <Link to="/institutional/map" className="health-card p-5 space-y-1.5" data-interactive="true">
          <div className="flex items-center gap-2 font-display font-normal text-sm text-[var(--text)]">
            <Compass className="w-4 h-4 text-[var(--accent)]" />
            <span>Spatial Perimeter Calibrator</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Measure geographic polygons via WGS84 geodesic math to scale contact density.
          </p>
        </Link>
        <Link to="/institutional/history" className="health-card p-5 space-y-1.5" data-interactive="true">
          <div className="flex items-center gap-2 font-display font-normal text-sm text-[var(--text)]">
            <FileText className="w-4 h-4 text-[var(--accent)]" />
            <span>Institutional Run Archive</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Inspect saved simulation runs, download CSV series, and generate policy briefs.
          </p>
        </Link>
      </section>
    </div>
  )
}
