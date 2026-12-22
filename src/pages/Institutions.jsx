import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  ShieldCheck,
  Maximize2,
  Lock,
  Check,
  Minus,
  FileText,
  Compass,
  GitCompare,
  BarChart3,
  ClipboardPlus,
  Database,
} from 'lucide-react'
import { DISEASES, runSimulation } from '../lib/engine.js'
import SeirdChart from '../components/SeirdChart.jsx'
import { ScreenshotLightbox } from '../components/institutions/ScreenshotLightbox.jsx'
import { useAuth } from '../lib/AuthContext.jsx'

const SCREENSHOTS = [
  {
    id: 'dashboard',
    figure: 'Fig. 1',
    category: 'Dashboard',
    title: 'Institutional Forecast Dashboard',
    src: '/assets/institutions/dashboard-overview.png',
    alt: 'Sentinel Institutional Forecast Dashboard displaying saved cloud runs, field incident logs, modeled R0, peak active cases, 120-day SEIRD baseline chart, and recent simulation archive',
    caption:
      'Central workspace isolated from consumer E-Health pages. Tracks saved Firestore runs, field incident logs, baseline R₀ and peak active caseload, and 6 Zambian provincial quick-launch hubs.',
  },
  {
    id: 'simulator',
    figure: 'Fig. 2',
    category: 'Simulator',
    title: 'Outbreak Simulator & RK4 Trajectory',
    src: '/assets/institutions/simulator-run.png',
    alt: 'Sentinel outbreak simulator showing parameter sidebar for Lusaka District Cholera model, R0 2.61, Peak day 61, 5-compartment SEIRD chart with 10 percent alert threshold line, and automated brief',
    caption:
      'Configure population, initial E(0) and I(0), transmission (β), incubation (σ), recovery (γ), mortality (μ), vaccination rate (v), seasonal forcing (w), and RK4 or Euler solver. Includes plain-language epidemiological briefs and CSV/PDF export.',
  },
  {
    id: 'scenarios',
    figure: 'Fig. 3',
    category: 'Scenario Compare',
    title: 'Side-by-Side Intervention Comparison',
    src: '/assets/institutions/scenario-compare.png',
    alt: 'Side-by-side scenario comparison chart contrasting Scenario A baseline red surge peaking at 1,715 active cases against Scenario B flattened emerald curve peaking at 105 cases with 129 acute beds spared',
    caption:
      'Test transmission reduction (WASH, hygiene, community outreach) and daily vaccination coverage directly against an unmitigated baseline to quantify averted peak cases, spared hospital beds, and peak-day shift.',
  },
  {
    id: 'districts',
    figure: 'Fig. 4',
    category: 'Districts',
    title: 'Multi-District Outbreak & Bed Demand Table',
    src: '/assets/institutions/district-compare.png',
    alt: 'Multi-district outbreak comparison table covering Lusaka, Ndola, Kitwe, Livingstone, Chipata, and Solwezi with populations, peak days, peak active cases, 8 percent acute bed demand, and mapped facility counts',
    caption:
      'Compare modeled peak load and estimated 8% acute bed demand side by side across Zambian districts, cross-referenced against the 2,843 mapped clinics and hospitals directory.',
  },
  {
    id: 'map',
    figure: 'Fig. 5',
    category: 'Spatial Map',
    title: 'Geodesic Perimeter & Density Calibrator',
    src: '/assets/institutions/spatial-map.png',
    alt: 'Sentinel Spatial Perimeter Calibrator showing four emerald boundary pins enclosing the University of Zambia campus in Lusaka on OpenStreetMap with calculated area 6.58 km2 and density 1,519.76 per km2',
    caption:
      'Drop draggable boundary pins on OpenStreetMap to measure enclosed campus, ward, or district area using WGS84 spherical geometry (m², km², hectares, perimeter) and feed crowding density straight into the simulator.',
  },
]

const CATEGORIES = ['All views', 'Dashboard', 'Simulator', 'Scenario Compare', 'Districts', 'Spatial Map']

const COMPARTMENTS = [
  {
    symbol: 'S',
    name: 'Susceptible',
    equation: 'dS/dt = −β_eff(t)·S·I / N − v·S',
    description: 'Individuals who have not yet been infected or immunized and can contract the disease.',
  },
  {
    symbol: 'E',
    name: 'Exposed',
    equation: 'dE/dt = β_eff(t)·S·I / N − σ·E',
    description: 'Latent stage: infected individuals incubating the pathogen before becoming infectious.',
  },
  {
    symbol: 'I',
    name: 'Infectious',
    equation: 'dI/dt = σ·E − (γ + μ)·I',
    description: 'Active infectious cases capable of transmitting the disease and generating acute care demand.',
  },
  {
    symbol: 'R',
    name: 'Recovered / Immune',
    equation: 'dR/dt = γ·I + v·S',
    description: 'Individuals who recovered from infection or transitioned directly via daily vaccination.',
  },
  {
    symbol: 'D',
    name: 'Deceased',
    equation: 'dD/dt = μ·I',
    description: 'Cumulative disease-induced mortality tracked separately from recovery.',
  },
]

const CAPABILITIES = [
  {
    icon: GitCompare,
    title: 'Scenario A vs B Modeling',
    desc: 'Adjust contact-reduction percentages and daily vaccination coverage to quantify peak cases, deaths, and acute beds averted.',
  },
  {
    icon: BarChart3,
    title: 'Multi-District Bed Sizing',
    desc: 'Compare Lusaka, Ndola, Kitwe, Livingstone, Chipata, Kasama, and Solwezi with an 8% acute bed demand estimate.',
  },
  {
    icon: Compass,
    title: 'WGS84 Spatial Area Tool',
    desc: 'Enclose real clinic catchments or school campuses to compute area in m², km², and hectares and calibrate transmission density.',
  },
  {
    icon: ClipboardPlus,
    title: 'Field Incident Reporting',
    desc: 'Log district suspected cases and hospitalizations inside an isolated workspace and preload them straight into the simulator.',
  },
  {
    icon: FileText,
    title: 'SitRep & Policy PDF Briefs',
    desc: 'Generate printable Situation Reports and side-by-side intervention briefs for district health coordination meetings.',
  },
  {
    icon: Database,
    title: 'Cloud Archive & CSV Export',
    desc: 'Save forecast runs per account in Firestore and export full daily S, E, I, R, D time series to CSV for external analysis.',
  },
]

const ACCESS_STEPS = [
  {
    num: '01',
    title: 'Create & verify your account',
    desc: 'Register with your official work email (or Google sign-in). Email/password accounts must click the verification link before signing in.',
  },
  {
    num: '02',
    title: 'Request institutional access',
    desc: 'Submit your organization details through the Pilot Request form for NGOs, District Health Offices, hospitals, or research teams.',
  },
  {
    num: '03',
    title: 'Administrator verification',
    desc: 'Our coordination team reviews your request and approves your profile role (Health Official, NGO, or Researcher) inside the Admin Console.',
  },
  {
    num: '04',
    title: 'Open the forecasting portal',
    desc: 'Sign in on the Institutional Login page to launch /institutional, the simulator, spatial map, district comparison, and run archive.',
  },
]

const ACCESS_TIERS = [
  {
    feature: 'AI Doctor, Triage, Remedies & 2,843 Clinics',
    publicUser: true,
    institution: true,
    admin: true,
  },
  {
    feature: 'Interactive SEIRD Sandbox (this page)',
    publicUser: true,
    institution: true,
    admin: true,
  },
  {
    feature: 'Protected /institutional Workspace & Simulator',
    publicUser: false,
    institution: true,
    admin: true,
  },
  {
    feature: 'Scenario Compare, District Table & Spatial Map',
    publicUser: false,
    institution: true,
    admin: true,
  },
  {
    feature: 'Isolated Field Incident Logs & SitRep PDFs',
    publicUser: false,
    institution: true,
    admin: true,
  },
  {
    feature: 'CSV Time-Series Export & Cloud Run Archive',
    publicUser: false,
    institution: 'With license',
    admin: true,
  },
  {
    feature: 'Staff Verification & Institutional Approval Queue',
    publicUser: false,
    institution: false,
    admin: true,
  },
]

const DEMO_DISEASE_KEYS = Object.keys(DISEASES).filter((k) => k !== 'Other / Custom')

function TierCell({ value }) {
  if (value === true) {
    return (
      <span className="inline-flex items-center gap-1 text-[var(--accent)] font-medium">
        <Check className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Included</span>
      </span>
    )
  }
  if (value === false) {
    return (
      <span className="inline-flex items-center justify-center text-[var(--text-subtle)]">
        <Minus className="w-4 h-4" aria-hidden="true" />
        <span className="sr-only">Not included</span>
      </span>
    )
  }
  return <span className="text-xs text-[var(--text-muted)] font-mono">{value}</span>
}

export default function Institutions() {
  const { user, canAccessPredictor } = useAuth()
  const [selectedCategory, setSelectedCategory] = useState('All views')
  const [lightboxIndex, setLightboxIndex] = useState(null)

  // Read-only interactive demo sandbox using real seirdEngine
  const [demoDisease, setDemoDisease] = useState('Cholera')
  const [demoVax, setDemoVax] = useState(0)
  const [demoSeasonality, setDemoSeasonality] = useState(0.1)

  const filteredScreenshots = useMemo(
    () =>
      selectedCategory === 'All views'
        ? SCREENSHOTS
        : SCREENSHOTS.filter((s) => s.category === selectedCategory),
    [selectedCategory]
  )

  const demoResult = useMemo(() => {
    const preset = DISEASES[demoDisease] || DISEASES.Cholera
    // Calibrate campusAreaM2 = 1000 so density modifier yields a clear epidemic curve preview
    return runSimulation({
      location: 'Public Demo Preview',
      disease: demoDisease,
      population: 10000,
      initialExposed: 25,
      initialInfected: 15,
      days: 120,
      beta: preset.beta * 1.4,
      sigma: preset.sigma,
      gamma: preset.gamma,
      mu: preset.mu,
      vaccinationRate: demoVax,
      weatherAmplitude: demoSeasonality,
      campusAreaM2: 1000,
      method: 'rk4',
    })
  }, [demoDisease, demoVax, demoSeasonality])

  const openLightbox = (item) => {
    const idx = SCREENSHOTS.findIndex((s) => s.id === item.id)
    setLightboxIndex(idx >= 0 ? idx : 0)
  }

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-16">
      {/* 1. Editorial Hero */}
      <section className="grid lg:grid-cols-12 gap-8 items-stretch pb-10 border-b border-[var(--border)]">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h1 className="font-display font-normal text-3xl sm:text-5xl tracking-tight leading-[1.1] text-[var(--text)] [text-wrap:balance]">
              Predictive outbreak modeling for health offices &amp; NGOs
            </h1>

            <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-2xl">
              An isolated epidemiological forecasting workspace built on a five-compartment SEIRD
              differential-equation engine. Model surge peaks, compare vaccination and WASH
              interventions, size district bed demand, and export Situation Report PDFs.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center gap-3">
              {canAccessPredictor ? (
                <Link to="/institutional" className="btn-primary text-sm">
                  <span>Open Institutional Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link to="/pilot" className="btn-primary text-sm">
                  <span>Request Institutional Access</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              <Link to="/login/institution" className="btn-secondary text-sm">
                <Lock className="w-4 h-4 text-[var(--accent)]" />
                <span>Institutional Login</span>
              </Link>
              <a
                href="#screenshots"
                className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)] underline underline-offset-4 px-2 py-2"
              >
                View screenshots
              </a>
            </div>

            <p className="text-xs text-[var(--text-subtle)]">
              {user && !canAccessPredictor
                ? 'Signed in as a standard account. Request a pilot or wait for admin verification to unlock the forecasting console.'
                : 'Access to /institutional is strictly restricted to verified health officials, NGOs, researchers, and administrators.'}
            </p>
          </div>
        </div>

        {/* Hero preview frame */}
        <div className="lg:col-span-5 flex flex-col">
          <button
            type="button"
            onClick={() => openLightbox(SCREENSHOTS[1])}
            className="group relative flex-1 min-h-[260px] rounded overflow-hidden border border-[var(--border)] bg-[var(--surface)] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            aria-label="Enlarge Outbreak Simulator screenshot"
          >
            <img
              src={SCREENSHOTS[1].src}
              alt={SCREENSHOTS[1].alt}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-left-top transition-transform duration-300 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-x-0 bottom-0 bg-[#132319]/90 backdrop-blur-sm px-4 py-3 flex items-end justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono text-[#DFBC48]">Fig. 2 · Simulator Preview</div>
                <div className="text-xs font-semibold text-[#EDE6DB]">
                  RK4 5-Compartment Trajectory &amp; Alert Threshold
                </div>
              </div>
              <span className="w-8 h-8 rounded-sm bg-white/15 text-[#EDE6DB] flex items-center justify-center shrink-0">
                <Maximize2 className="w-4 h-4" />
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* Quiet Key Specifications Strip */}
      <section className="grid grid-cols-2 md:grid-cols-4 border border-[var(--border)] rounded bg-[var(--surface)] divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
        <div className="p-5 space-y-1">
          <div className="text-xs font-mono text-[var(--text-subtle)]">Model Family</div>
          <div className="font-display font-normal text-xl text-[var(--text)]">SEIRD</div>
          <div className="text-xs text-[var(--text-muted)]">5 linked compartments</div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs font-mono text-[var(--text-subtle)]">Solvers</div>
          <div className="font-display font-normal text-xl text-[var(--text)]">RK4 / Euler</div>
          <div className="text-xs text-[var(--text-muted)]">Client-side ODE integration</div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs font-mono text-[var(--text-subtle)]">Disease Presets</div>
          <div className="font-display font-normal text-xl text-[var(--text)] tabular-nums">
            {DEMO_DISEASE_KEYS.length} + Custom
          </div>
          <div className="text-xs text-[var(--text-muted)]">Regional epidemiological profiles</div>
        </div>
        <div className="p-5 space-y-1">
          <div className="text-xs font-mono text-[var(--text-subtle)]">Clinic Cross-Link</div>
          <div className="font-display font-normal text-xl text-[var(--text)] tabular-nums">2,843</div>
          <div className="text-xs text-[var(--text-muted)]">Zambian facilities across 10 provinces</div>
        </div>
      </section>

      {/* 2. Platform Screenshots Gallery */}
      <section id="screenshots" className="space-y-6 scroll-mt-20">
        <div className="space-y-4 pb-4 border-b border-[var(--border)]">
          <div className="space-y-1">
            <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
              Workspace screenshots
            </h2>
            <p className="text-sm text-[var(--text-muted)] max-w-2xl">
              Actual captures from the protected Sentinel Institutional forecasting screens. Click any
              screenshot to inspect it at full size.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter screenshots by workspace module"
            className="flex flex-wrap gap-1 p-1 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] w-fit max-w-full"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {filteredScreenshots.map((shot, idx) => (
            <article
              key={shot.id}
              className={`health-card overflow-hidden flex flex-col ${
                filteredScreenshots.length === 5 && idx === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => openLightbox(shot)}
                className="group relative block w-full bg-[var(--bg)] border-b border-[var(--border)] overflow-hidden text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent)]"
                aria-label={`Zoom into ${shot.title} screenshot`}
              >
                <div className={filteredScreenshots.length === 5 && idx === 0 ? 'aspect-[16/9]' : 'aspect-[16/10]'}>
                  <img
                    src={shot.src}
                    alt={shot.alt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </div>
                <span className="absolute top-3 right-3 px-2.5 py-1.5 rounded-md bg-black/70 text-white text-[11px] font-medium inline-flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Inspect</span>
                </span>
              </button>

              <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-subtle)]">
                    <span>{shot.figure}</span>
                    <span aria-hidden="true">·</span>
                    <span>{shot.category}</span>
                  </div>
                  <h3 className="font-display font-normal text-lg text-[var(--text)]">{shot.title}</h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                    {shot.caption}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Live Interactive SEIRD Sandbox (Read-Only Demo) */}
      <section className="health-card p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[var(--border)]">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[var(--text-subtle)]">
              Interactive Preview · Powered by seirdEngine.ts (RK4 Solver)
            </div>
            <h2 className="font-display font-normal text-2xl tracking-tight text-[var(--text)]">
              Try the outbreak engine
            </h2>
            <p className="text-sm text-[var(--text-muted)] max-w-2xl">
              Test a simplified read-only 120-day run (N = 10,000) directly in your browser. Verified
              institutions unlock custom parameters, spatial area pinning, CSV exports, and PDF SitReps.
            </p>
          </div>
          <Link to="/pilot" className="btn-secondary text-xs shrink-0">
            <span>Unlock full simulator</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-4 space-y-5">
            <div>
              <label htmlFor="demo-disease" className="field-label">
                Disease preset
              </label>
              <select
                id="demo-disease"
                value={demoDisease}
                onChange={(e) => setDemoDisease(e.target.value)}
                className="field-input text-sm font-medium"
              >
                {DEMO_DISEASE_KEYS.map((d) => (
                  <option key={d} value={d}>
                    {d} (ref R₀ ≈ {DISEASES[d].r0_est})
                  </option>
                ))}
              </select>
            </div>

            <label className="block space-y-2 text-xs">
              <div className="flex justify-between font-medium text-[var(--text)]">
                <span>Daily vaccination rate (v)</span>
                <span className="font-mono text-[var(--accent)] tabular-nums">
                  {(demoVax * 100).toFixed(1)}% / day
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="0.04"
                step="0.005"
                value={demoVax}
                onChange={(e) => setDemoVax(Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </label>

            <label className="block space-y-2 text-xs">
              <div className="flex justify-between font-medium text-[var(--text)]">
                <span>Seasonal forcing (w)</span>
                <span className="font-mono text-[var(--accent)] tabular-nums">
                  ±{Math.round(demoSeasonality * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="0.4"
                step="0.05"
                value={demoSeasonality}
                onChange={(e) => setDemoSeasonality(Number(e.target.value))}
                className="w-full accent-[#C9A227]"
              />
            </label>

            <div className="grid grid-cols-2 border border-[var(--border)] rounded divide-x divide-y divide-[var(--border)] bg-[var(--bg)]">
              <div className="p-3">
                <div className="text-[11px] font-mono text-[var(--text-subtle)]">Effective R₀</div>
                <div className="font-display font-normal text-lg text-[var(--text)] tabular-nums">
                  {demoResult.r0.toFixed(2)}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] font-mono text-[var(--text-subtle)]">Peak Day</div>
                <div className="font-display font-normal text-lg text-[var(--text)] tabular-nums">
                  Day {demoResult.peak_day}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] font-mono text-[var(--text-subtle)]">Peak Active (I)</div>
                <div className="font-display font-normal text-lg text-[var(--danger)] tabular-nums">
                  {Math.round(demoResult.peak_infected).toLocaleString()}
                </div>
              </div>
              <div className="p-3">
                <div className="text-[11px] font-mono text-[var(--text-subtle)]">Attack Rate</div>
                <div className="font-display font-normal text-lg text-[var(--text)] tabular-nums">
                  {Number(demoResult.attack_rate_percent).toFixed(1)}%
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-subtle)] leading-relaxed">
              Demo preview runs locally using illustrative density scaling (A = 1,000 m², β scaled
              1.4×) for educational inspection only; actual institutional forecasts use verified
              district and field inputs.
            </p>
          </div>

          <div className="lg:col-span-8 bg-[var(--bg)] border border-[var(--border)] rounded p-4 sm:p-5 flex flex-col justify-between gap-3 h-full">
            <SeirdChart result={demoResult} height={330} alertThresholdCount={1000} alertThresholdPct={10} />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-[11px] font-mono text-[var(--text-subtle)] tabular-nums">
              <span>N = 10,000 · Horizon: 120 days · Solver: RK4</span>
              <span>Total infected: {Math.round(demoResult.total_infected).toLocaleString()} · Fatalities: {Math.round(demoResult.total_deaths).toLocaleString()}</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Mathematical Foundation & Disease Presets */}
      <section className="space-y-8">
        <div className="space-y-1 pb-4 border-b border-[var(--border)]">
          <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            How the predictive model works
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-2xl">
            Sentinel solves a deterministic five-compartment SEIRD ordinary differential equation
            system with spatial crowding and seasonal forcing modifiers.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 divide-y divide-[var(--border)] border border-[var(--border)] rounded bg-[var(--surface)]">
            {COMPARTMENTS.map((c) => (
              <div key={c.symbol} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-3">
                <span className="font-mono font-semibold text-base text-[var(--accent)] w-8 shrink-0">
                  {c.symbol}
                </span>
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display font-normal text-sm text-[var(--text)]">{c.name}</h3>
                    <code className="text-xs font-mono text-[var(--text)] bg-[var(--surface-muted)] px-2 py-0.5 rounded tabular-nums">
                      {c.equation}
                    </code>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{c.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="health-card p-5 space-y-3">
              <h3 className="font-display font-normal text-base text-[var(--text)]">
                Adaptive transmission modifiers
              </h3>
              <dl className="space-y-3 text-xs">
                <div className="space-y-1">
                  <dt className="font-semibold text-[var(--text)]">Seasonal weather forcing</dt>
                  <dd className="font-mono text-[var(--text-muted)] bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2">
                    W(t) = 1 + w · sin(2πt / 365)
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt className="font-semibold text-[var(--text)]">Spatial crowding density modifier</dt>
                  <dd className="font-mono text-[var(--text-muted)] bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2">
                    DM = A₀ / (A₀ + Area), where A₀ = 2,500 m²
                  </dd>
                </div>
                <div className="space-y-1">
                  <dt className="font-semibold text-[var(--text)]">Effective transmission &amp; R₀</dt>
                  <dd className="font-mono text-[var(--text-muted)] bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 space-y-1">
                    <div>β_eff(t) = β · W(t) · DM</div>
                    <div>R₀ = β_eff / (γ + μ)</div>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="health-card p-5 space-y-2 text-xs text-[var(--text-muted)] leading-relaxed">
              <h3 className="font-display font-normal text-sm text-[var(--text)]">
                Numerical integration
              </h3>
              <p>
                Supports both 4th-order <strong>Runge-Kutta (RK4)</strong> for high accuracy over
                multi-month horizons and 1st-order <strong>Euler stepping</strong> for classroom or
                sensitivity comparisons, with optional sub-stepping when <em>dt &lt; 1</em>.
              </p>
            </div>
          </div>
        </div>

        {/* Disease Preset Reference Table */}
        <div className="space-y-3">
          <h3 className="font-display font-normal text-lg text-[var(--text)]">
            Built-in disease preset parameters
          </h3>
          <div className="overflow-x-auto border border-[var(--border)] rounded bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] font-mono border-b border-[var(--border)]">
                <tr>
                  <th className="p-3.5">Disease</th>
                  <th className="p-3.5">β (Transmission)</th>
                  <th className="p-3.5">σ (Incubation)</th>
                  <th className="p-3.5">γ (Recovery)</th>
                  <th className="p-3.5">μ (Mortality)</th>
                  <th className="p-3.5">Ref. R₀</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono tabular-nums">
                {DEMO_DISEASE_KEYS.map((name) => {
                  const p = DISEASES[name]
                  return (
                    <tr key={name} className="hover:bg-[var(--surface-muted)] transition-colors">
                      <td className="p-3.5 font-body font-semibold text-[var(--text)]">{name}</td>
                      <td className="p-3.5">{p.beta.toFixed(2)}</td>
                      <td className="p-3.5">{p.sigma.toFixed(2)}</td>
                      <td className="p-3.5">{p.gamma.toFixed(2)}</td>
                      <td className="p-3.5">{p.mu.toFixed(3)}</td>
                      <td className="p-3.5 text-[var(--accent)] font-semibold">{p.r0_est.toFixed(1)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Core Platform Capabilities */}
      <section className="space-y-6">
        <div className="space-y-1 pb-4 border-b border-[var(--border)]">
          <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Included institutional modules
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Everything district health offices and humanitarian partners receive after approval.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="health-card p-5 space-y-2.5">
              <Icon className="w-5 h-5 text-[var(--accent)]" strokeWidth={1.75} />
              <h3 className="font-display font-normal text-base text-[var(--text)]">{title}</h3>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. How to Access & Role Comparison */}
      <section id="how-to-access" className="space-y-8 scroll-mt-20">
        <div className="space-y-1 pb-4 border-b border-[var(--border)]">
          <h2 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            How to access the predictive model
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-2xl">
            The forecasting workspace is isolated from standard consumer accounts to protect field
            incident logs and district planning runs. Follow these four steps to get approved.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ACCESS_STEPS.map((step) => (
            <div key={step.num} className="health-card p-5 space-y-2">
              <div className="text-xs font-mono text-[var(--accent)] font-semibold">{step.num}</div>
              <h3 className="font-display font-normal text-base text-[var(--text)]">{step.title}</h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        {/* Access Tiers Table */}
        <div className="overflow-x-auto border border-[var(--border)] rounded bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-muted)] text-[var(--text-muted)] font-mono border-b border-[var(--border)]">
              <tr>
                <th className="p-3.5">Capability</th>
                <th className="p-3.5 text-center">Standard User</th>
                <th className="p-3.5 text-center">Verified Institution</th>
                <th className="p-3.5 text-center">Administrator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {ACCESS_TIERS.map((row) => (
                <tr key={row.feature}>
                  <td className="p-3.5 font-medium text-[var(--text)]">{row.feature}</td>
                  <td className="p-3.5 text-center"><TierCell value={row.publicUser} /></td>
                  <td className="p-3.5 text-center"><TierCell value={row.institution} /></td>
                  <td className="p-3.5 text-center"><TierCell value={row.admin} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Final CTA Band */}
        <div className="health-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent)]">
              <Building2 className="w-4 h-4" />
              <span>Ready to onboard your health office or research team?</span>
            </div>
            <h3 className="font-display font-normal text-xl sm:text-2xl text-[var(--text)]">
              Request a guided pilot walkthrough
            </h3>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Share your province, target facilities, and priority diseases. Approved clinical staff
              can also register directly for facility directory verification.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/pilot" className="btn-primary text-xs sm:text-sm">
              <span>Request Pilot Access</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/signup/staff" className="btn-secondary text-xs sm:text-sm">
              <span>Staff Registration</span>
            </Link>
            <Link to="/login/institution" className="btn-secondary text-xs sm:text-sm">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <span>Institution Login</span>
            </Link>
          </div>
        </div>
      </section>

      <ScreenshotLightbox
        items={SCREENSHOTS}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  )
}
