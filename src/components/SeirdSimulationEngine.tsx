import React, { useState, useMemo, useEffect } from 'react'
import {
  simulateSeird,
  SeirdParameters,
  SeirdSimulationResult,
  calculateDensityModifier,
} from '../lib/seirdEngine'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
  ReferenceLine,
} from 'recharts'
import { RotateCcw, Sliders, Download, Lock } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { generateSeirdCsv, downloadCsvFile } from '../lib/exportCsv'
import { SubscriptionBillingManager } from './SubscriptionBillingManager'
import {
  DEFAULT_OUTBREAK_THRESHOLDS,
  evaluateOutbreakAlerts,
  OutbreakAlertThresholds,
} from '../lib/outbreakAlerts'
import { OutbreakAlertBanner } from './OutbreakAlertBanner'

const DISEASE_PRESETS: Record<
  string,
  { name: string; beta: number; sigma: number; gamma: number; mu: number; desc: string }
> = {
  malaria: {
    name: 'Malaria',
    beta: 0.18,
    sigma: 0.10,
    gamma: 0.05,
    mu: 0.008,
    desc: 'Vector-borne parasitic infection with seasonal transmission variation.',
  },
  cholera: {
    name: 'Vibrio cholerae',
    beta: 0.28,
    sigma: 0.35,
    gamma: 0.12,
    mu: 0.025,
    desc: 'Waterborne diarrheal disease with rapid incubation and high attack rate.',
  },
  measles: {
    name: 'Measles',
    beta: 0.45,
    sigma: 0.12,
    gamma: 0.08,
    mu: 0.003,
    desc: 'Airborne viral infection with high contagiousness.',
  },
  covid19: {
    name: 'SARS-CoV-2',
    beta: 0.32,
    sigma: 0.20,
    gamma: 0.10,
    mu: 0.006,
    desc: 'Respiratory viral transmission with latent incubation period.',
  },
  tb: {
    name: 'Tuberculosis (TB)',
    beta: 0.09,
    sigma: 0.04,
    gamma: 0.02,
    mu: 0.005,
    desc: 'Bacterial lung infection with long incubation and slow recovery.',
  },
}

const DEFAULT_PARAMS: SeirdParameters = {
  population: 1200,
  initialExposed: 2,
  initialInfected: 1,
  initialRecovered: 0,
  initialDeceased: 0,
  days: 150,
  beta: 0.28,
  sigma: 0.20,
  gamma: 0.08,
  mu: 0.005,
  vaccinationRate: 0.0,
  weatherAmplitude: 0.15,
  campusAreaM2: 2500,
  method: 'rk4',
  dt: 0.5,
}

export function SeirdSimulationEngine() {
  const [params, setParams] = useState<SeirdParameters>(DEFAULT_PARAMS)
  const [selectedPreset, setSelectedPreset] = useState<string>('cholera')
  const [viewMode, setViewMode] = useState<'lines' | 'stacked' | 'r_eff'>('lines')

  const [billingOpen, setBillingOpen] = useState(false)
  const [billingContext, setBillingContext] = useState('Pro feature')
  const [thresholds, setThresholds] = useState<OutbreakAlertThresholds>(DEFAULT_OUTBREAK_THRESHOLDS)
  const { isSubscribed } = useAuth()

  const simulation: SeirdSimulationResult = useMemo(() => {
    return simulateSeird(params)
  }, [params])

  const alertEvaluation = useMemo(() => {
    return evaluateOutbreakAlerts(simulation, thresholds)
  }, [simulation, thresholds])

  const handlePresetSelect = (presetKey: string) => {
    setSelectedPreset(presetKey)
    const p = DISEASE_PRESETS[presetKey]
    if (p) {
      setParams((prev) => ({
        ...prev,
        beta: p.beta,
        sigma: p.sigma,
        gamma: p.gamma,
        mu: p.mu,
      }))
    }
  }

  const handleParamChange = (field: keyof SeirdParameters, value: number | string) => {
    setParams((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  const resetDefaults = () => {
    setParams(DEFAULT_PARAMS)
    setSelectedPreset('cholera')
  }

  const handleExportCsv = () => {
    if (!isSubscribed) {
      setBillingContext('Outbreak forecast CSV data export')
      setBillingOpen(true)
      return
    }

    const csv = generateSeirdCsv(simulation, {
      location: DISEASE_PRESETS[selectedPreset]?.name || 'District Outbreak',
      modelName: 'Adaptive Predictive Epidemiological Model',
    })
    downloadCsvFile(
      csv,
      `Sentinel_forecast_${selectedPreset}_N${params.population}_${new Date().toISOString().slice(0, 10)}.csv`
    )
  }

  const chartData = useMemo(() => {
    return simulation.dailyStates.map((d) => ({
      day: d.day,
      S: Math.round(d.S),
      E: Math.round(d.E),
      I: Math.round(d.I),
      R: Math.round(d.R),
      D: Math.round(d.D),
      rEff: Number(d.rEffective.toFixed(2)),
      betaEff: Number(d.betaEffective.toFixed(3)),
      newInfections: Math.round(d.newInfections),
      newDeaths: Math.round(d.newDeaths),
    }))
  }, [simulation])

  const densityMod = calculateDensityModifier(params.campusAreaM2, undefined, params.population)
  const [isDarkChart, setIsDarkChart] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  )
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const root = document.documentElement
    const observer = new MutationObserver(() => {
      setIsDarkChart(root.classList.contains('dark'))
    })
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  const gridColor = isDarkChart ? '#284031' : '#D6CCBC'
  const axisColor = isDarkChart ? '#C4BCAE' : '#5C6B61'
  const deceasedColor = isDarkChart ? '#EDE6DB' : '#1F3D2B'
  const tooltipStyle = {
    fontSize: 12,
    borderRadius: 4,
    border: `1px solid ${isDarkChart ? '#3A5644' : '#D6CCBC'}`,
    backgroundColor: isDarkChart ? '#1A2E22' : '#EDE6DB',
    color: isDarkChart ? '#EDE6DB' : '#1F3D2B',
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        featureContext={billingContext}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--surface)] p-6 rounded-lg border border-[var(--border)]">
        <div>
          <h2 className="text-xl font-display font-normal text-[var(--text)]">
            Interactive outbreak forecasting engine
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            Live adaptive projections tracking susceptible, exposed, infected, recovered, and
            deceased population counts over time.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-primary text-xs"
            title="Export forecast time-series to CSV"
          >
            {isSubscribed ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={resetDefaults}
            className="btn-secondary text-xs"
            title="Reset parameters to defaults"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset defaults</span>
          </button>
        </div>
      </div>

      <div className="bg-[var(--surface)] p-4 rounded-lg border border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="text-xs font-medium text-[var(--text-muted)]">
            Disease presets
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--text-subtle)]">
            Solver: <span className="font-semibold text-[var(--text)] uppercase">{params.method}</span> (dt = {params.dt}d)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {Object.entries(DISEASE_PRESETS).map(([key, item]) => {
            const isSelected = selectedPreset === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetSelect(key)}
                className={`text-left p-3 rounded-md border transition-colors text-xs ${
                  isSelected
                    ? 'border-[#C9A227] bg-[var(--surface-muted)] ring-1 ring-[#C9A227]'
                    : 'border-[var(--border)] hover:bg-[var(--surface-muted)] bg-[var(--surface)]'
                }`}
              >
                <div className="font-semibold text-[var(--text)] truncate">{item.name}</div>
                <div className="text-[11px] font-mono tabular-nums text-[var(--text-subtle)] mt-1">
                  β {item.beta} · σ {item.sigma} · γ {item.gamma}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <OutbreakAlertBanner
        evaluation={alertEvaluation}
        thresholds={thresholds}
        onThresholdsChange={setThresholds}
        contextTag="Live slider telemetry"
        vaccinationRate={params.vaccinationRate ?? 0}
        onApplyMitigation={() => handleParamChange('vaccinationRate', 0.01)}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 bg-[var(--surface)] rounded-lg border border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
        <MetricCell
          label="Basic R₀"
          value={simulation.r0.toFixed(2)}
          sublabel={simulation.r0 > 1 ? 'Epidemic spread (> 1)' : 'Subcritical (< 1)'}
          tone={simulation.r0 > 1 ? 'alert' : 'positive'}
        />
        <MetricCell
          label="Peak infectious (I)"
          value={Math.round(simulation.peakInfected).toLocaleString()}
          sublabel={`Day ${simulation.peakDay} (${((simulation.peakInfected / params.population) * 100).toFixed(1)}%)`}
        />
        <MetricCell
          label="Peak latent (E)"
          value={Math.round(simulation.peakExposed).toLocaleString()}
          sublabel={`Day ${simulation.peakExposedDay}`}
        />
        <MetricCell
          label="Attack rate"
          value={`${simulation.attackRatePercent.toFixed(1)}%`}
          sublabel={`${Math.round(simulation.totalInfected).toLocaleString()} cases`}
        />
        <MetricCell
          label="Recovered (R)"
          value={Math.round(simulation.totalRecovered).toLocaleString()}
          sublabel={`${((simulation.totalRecovered / params.population) * 100).toFixed(1)}% population`}
          tone="positive"
        />
        <MetricCell
          label="Fatalities (D)"
          value={Math.round(simulation.totalDeaths).toLocaleString()}
          sublabel={`CFR ${simulation.caseFatalityRatePercent.toFixed(2)}%`}
          tone="alert"
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="bg-[var(--surface)] p-5 rounded-lg border border-[var(--border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--text)]">
                Epidemic trajectory
              </span>
              <span className="text-xs text-[var(--text-subtle)] tabular-nums">· {params.days} days</span>
            </div>

            <div className="flex items-center gap-1 bg-[var(--surface-muted)] p-1 rounded-md text-xs font-mono">
              <button
                type="button"
                onClick={() => setViewMode('lines')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'lines'
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Lines
              </button>
              <button
                type="button"
                onClick={() => setViewMode('stacked')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'stacked'
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Stacked area
              </button>
              <button
                type="button"
                onClick={() => setViewMode('r_eff')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  viewMode === 'r_eff'
                    ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                R_eff(t)
              </button>
            </div>
          </div>

          <div className="h-80 sm:h-96 w-full relative">
            {!isSubscribed && (
              <div className="absolute inset-0 z-20 bg-[var(--surface)]/95 flex flex-col items-center justify-center p-6 text-center rounded-md border border-[var(--border)]">
                <div className="w-10 h-10 bg-[var(--surface-muted)] text-[var(--text-muted)] rounded-md flex items-center justify-center mb-3">
                  <Lock className="w-5 h-5" />
                </div>
                <h4 className="font-display font-normal text-base text-[var(--text)] mb-1">
                  Trajectory graphs require an active license
                </h4>
                <p className="text-xs text-[var(--text-muted)] max-w-sm mb-4">
                  Interactive curves, stacked compartment areas, and effective R(t) plots are
                  included with a Pro or District membership.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBillingContext('Interactive trajectory graphs')
                    setBillingOpen(true)
                  }}
                  className="btn-primary text-xs"
                >
                  Subscribe or redeem key
                </button>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              {viewMode === 'lines' ? (
                <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis
                    dataKey="day"
                    tick={{ fontSize: 11, fill: axisColor }}
                    stroke={gridColor}
                    label={{ value: 'Day (t)', position: 'insideBottom', offset: -4, fontSize: 11, fill: axisColor }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} width={55} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val, name) => [Number(val).toLocaleString(), String(name)]}
                    labelFormatter={(d) => `Day ${d}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <ReferenceLine
                    y={Math.round((params.population * thresholds.peakShareCriticalPct) / 100)}
                    stroke={isDarkChart ? '#F87171' : '#b91c1c'}
                    strokeDasharray="4 4"
                    label={{
                      value: `${thresholds.peakShareCriticalPct}% alert threshold`,
                      position: 'insideTopRight',
                      fill: isDarkChart ? '#F87171' : '#b91c1c',
                      fontSize: 10,
                    }}
                  />
                  <Line type="monotone" dataKey="S" name="Susceptible (S)" stroke={isDarkChart ? '#9A9387' : '#3D5546'} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="E" name="Exposed (E)" stroke="#C9A227" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="I" name="Infectious (I)" stroke="#dc2626" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="R" name="Recovered (R)" stroke={isDarkChart ? '#4ADE80' : '#15803D'} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="D" name="Deceased (D)" stroke={deceasedColor} strokeWidth={2} dot={false} />
                </LineChart>
              ) : viewMode === 'stacked' ? (
                <AreaChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} width={55} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(val, name) => [Number(val).toLocaleString(), String(name)]}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <Area type="monotone" dataKey="D" stackId="1" name="Deceased (D)" stroke={deceasedColor} fill={isDarkChart ? '#9A9387' : '#525252'} fillOpacity={0.7} />
                  <Area type="monotone" dataKey="I" stackId="1" name="Infectious (I)" stroke="#dc2626" fill="#ef4444" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="E" stackId="1" name="Exposed (E)" stroke="#C9A227" fill="#DFBC48" fillOpacity={0.7} />
                  <Area type="monotone" dataKey="R" stackId="1" name="Recovered (R)" stroke="#15803D" fill="#22C55E" fillOpacity={0.65} />
                  <Area type="monotone" dataKey="S" stackId="1" name="Susceptible (S)" stroke={isDarkChart ? '#73736D' : '#525252'} fill={isDarkChart ? '#3F3F3A' : '#d4d4d4'} fillOpacity={0.7} />
                </AreaChart>
              ) : (
                <LineChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={gridColor} width={55} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelFormatter={(d) => `Day ${d}`}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 6 }} />
                  <ReferenceLine
                    y={1}
                    stroke="#C9A227"
                    strokeDasharray="4 4"
                    label={{
                      value: 'R_eff = 1.0 threshold',
                      position: 'insideTopRight',
                      fill: isDarkChart ? '#DFBC48' : '#83660A',
                      fontSize: 10,
                    }}
                  />
                  <Line type="monotone" dataKey="rEff" name="Effective R_eff(t)" stroke="#dc2626" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="betaEff" name="Effective β_eff(t)" stroke="#C9A227" strokeWidth={2} dot={false} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="p-4 bg-[var(--surface-muted)] rounded-md border border-[var(--border)] text-xs font-mono space-y-1.5">
            <div className="font-semibold text-[var(--text)] flex items-center justify-between">
              <span>Differential equations</span>
              <span className="font-normal text-[var(--text-muted)] tabular-nums">
                Density modifier: {densityMod.toFixed(3)}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[var(--text-muted)] text-[11px] tabular-nums">
              <div>dS/dt = −β_eff · S · I / N − v · S</div>
              <div>dE/dt = +β_eff · S · I / N − σ · E</div>
              <div>dI/dt = +σ · E − γ · I − μ · I</div>
              <div>dR/dt = +γ · I + v · S</div>
              <div>dD/dt = +μ · I</div>
              <div>β_eff(t) = β · [1 + w · sin(2πt/365)] · DM(ρ)</div>
            </div>
          </div>
        </div>

        <div className="bg-[var(--surface)] p-5 rounded-lg border border-[var(--border)] space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
            <h3 className="font-display font-normal text-lg text-[var(--text)] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--accent-text)]" />
              <span>Parameters</span>
            </h3>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Total population (N)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {params.population.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min="100"
                max="50000"
                step="50"
                value={params.population}
                onChange={(e) => handleParamChange('population', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Horizon (days)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {params.days} d
                </span>
              </div>
              <input
                type="range"
                min="30"
                max="365"
                step="5"
                value={params.days}
                onChange={(e) => handleParamChange('days', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Contact transmission (β)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {params.beta.toFixed(3)}
                </span>
              </div>
              <input
                type="range"
                min="0.01"
                max="1.0"
                step="0.01"
                value={params.beta}
                onChange={(e) => handleParamChange('beta', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
              <p className="text-[11px] text-[var(--text-subtle)] mt-0.5">
                Rate of infectious contact between S and I individuals.
              </p>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Incubation rate (σ)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {params.sigma.toFixed(3)} (1/σ ≈ {(1 / params.sigma).toFixed(1)}d)
                </span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.8"
                step="0.01"
                value={params.sigma}
                onChange={(e) => handleParamChange('sigma', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
              <p className="text-[11px] text-[var(--text-subtle)] mt-0.5">
                Progression rate from Exposed to Infected.
              </p>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Recovery rate (γ)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {params.gamma.toFixed(3)} (1/γ ≈ {(1 / params.gamma).toFixed(1)}d)
                </span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={params.gamma}
                onChange={(e) => handleParamChange('gamma', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
              <p className="text-[11px] text-[var(--text-subtle)] mt-0.5">
                Clearance and recovery rate from infectious state.
              </p>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Mortality rate (μ)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--danger)]">
                  {(params.mu ?? 0).toFixed(4)}
                </span>
              </div>
              <input
                type="range"
                min="0.00"
                max="0.10"
                step="0.001"
                value={params.mu ?? 0}
                onChange={(e) => handleParamChange('mu', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1 text-[var(--text)]">
                <span>Daily vaccination rate (v)</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--accent-text)]">
                  {((params.vaccinationRate ?? 0) * 100).toFixed(2)}%/day
                </span>
              </div>
              <input
                type="range"
                min="0.00"
                max="0.05"
                step="0.001"
                value={params.vaccinationRate ?? 0}
                onChange={(e) => handleParamChange('vaccinationRate', Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </div>

            <div className="pt-3 border-t border-[var(--border)] grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                  Campus area (m²)
                </label>
                <input
                  type="number"
                  min="500"
                  max="100000"
                  step="500"
                  value={params.campusAreaM2}
                  onChange={(e) => handleParamChange('campusAreaM2', Number(e.target.value))}
                  className="field-input text-xs font-mono tabular-nums py-1.5"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                  Seasonality (w)
                </label>
                <input
                  type="number"
                  min="0"
                  max="1.0"
                  step="0.05"
                  value={params.weatherAmplitude}
                  onChange={(e) => handleParamChange('weatherAmplitude', Number(e.target.value))}
                  className="field-input text-xs font-mono tabular-nums py-1.5"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--border)]">
              <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1.5">
                Integration solver
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleParamChange('method', 'rk4')}
                  className={`p-2 rounded-md text-xs text-center border font-mono transition-colors ${
                    params.method === 'rk4'
                      ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227] font-semibold'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  Runge-Kutta 4
                </button>
                <button
                  type="button"
                  onClick={() => handleParamChange('method', 'euler')}
                  className={`p-2 rounded text-xs text-center border font-mono transition-colors ${
                    params.method === 'euler'
                      ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227] font-semibold'
                      : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
                  }`}
                >
                  Euler stepper
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCell({
  label,
  value,
  sublabel,
  tone,
}: {
  label: string
  value: string | number
  sublabel?: string
  tone?: 'positive' | 'alert'
}) {
  const valueColor =
    tone === 'alert'
      ? 'text-[var(--danger)]'
      : tone === 'positive'
      ? 'text-[var(--accent-text)]'
      : 'text-[var(--text)]'

  return (
    <div className="p-4">
      <div className="font-mono text-[11px] text-[var(--text-subtle)] truncate">{label}</div>
      <div className={`font-display text-xl font-bold tabular-nums mt-0.5 ${valueColor}`}>
        {value}
      </div>
      {sublabel && (
        <div className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] mt-1 truncate">
          {sublabel}
        </div>
      )}
    </div>
  )
}
