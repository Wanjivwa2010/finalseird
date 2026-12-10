import type { SeirdSimulationResult } from './seirdEngine'

export interface OutbreakAlertThresholds {
  r0Warning: number
  r0Critical: number
  peakShareCriticalPct: number
  cfrCriticalPct: number
}

export const DEFAULT_OUTBREAK_THRESHOLDS: OutbreakAlertThresholds = {
  r0Warning: 1.0,
  r0Critical: 2.0,
  peakShareCriticalPct: 10,
  cfrCriticalPct: 1.5,
}

export type AlertSeverity = 'critical' | 'elevated' | 'controlled'

export interface OutbreakTriggerItem {
  id: string
  metric: string
  detail: string
  level: 'critical' | 'elevated'
}

export interface OutbreakAlertEvaluation {
  severity: AlertSeverity
  statusLabel: string
  headline: string
  recommendation: string
  r0: number
  peakREff: number
  peakInfected: number
  peakDay: number
  peakSharePercent: number
  attackRatePercent: number
  cfrPercent: number
  totalDeaths: number
  acuteBedDemand: number
  firstSurgeDay: number | null
  herdTurningDay: number | null
  triggers: OutbreakTriggerItem[]
}

type AnySimulationInput =
  | SeirdSimulationResult
  | {
      population: number
      beta: number
      gamma: number
      sigma?: number
      mu?: number
      effective_beta?: number
      r0: number
      peak_day: number
      peak_infected: number
      total_infected: number
      total_deaths: number
      attack_rate_percent?: number
      case_fatality_rate_percent?: number
      S: number[]
      I: number[]
    }

function isEngineResult(sim: AnySimulationInput): sim is SeirdSimulationResult {
  return 'dailyStates' in sim && Array.isArray(sim.dailyStates)
}

export function evaluateOutbreakAlerts(
  sim: AnySimulationInput | null | undefined,
  thresholds: OutbreakAlertThresholds = DEFAULT_OUTBREAK_THRESHOLDS
): OutbreakAlertEvaluation | null {
  if (!sim) return null

  const population = isEngineResult(sim)
    ? Math.max(1, Number(sim.parameters?.population) || 1)
    : Math.max(1, Number(sim.population) || 1)

  const r0 = Number(sim.r0) || 0
  const peakInfected = isEngineResult(sim)
    ? Number(sim.peakInfected) || 0
    : Number(sim.peak_infected) || 0
  const peakDay = isEngineResult(sim)
    ? Number(sim.peakDay) || 0
    : Number(sim.peak_day) || 0
  const totalInfected = isEngineResult(sim)
    ? Number(sim.totalInfected) || 0
    : Number(sim.total_infected) || 0
  const totalDeaths = isEngineResult(sim)
    ? Number(sim.totalDeaths) || 0
    : Number(sim.total_deaths) || 0

  const peakSharePercent = (peakInfected / population) * 100
  const attackRatePercent = isEngineResult(sim)
    ? Number(sim.attackRatePercent) || 0
    : Number(sim.attack_rate_percent ?? (totalInfected / population) * 100)
  const cfrPercent = isEngineResult(sim)
    ? Number(sim.caseFatalityRatePercent) || 0
    : Number(sim.case_fatality_rate_percent ?? (totalInfected > 0 ? (totalDeaths / totalInfected) * 100 : 0))

  const acuteBedDemand = Math.max(0, Math.round(peakInfected * 0.08))

  // Scan series for peak R_eff, first active-infection threshold crossing, and R_eff < 1 turning point
  const sArr = sim.S || []
  const iArr = sim.I || []
  const surgeThresholdCount = (thresholds.peakShareCriticalPct / 100) * population

  let firstSurgeDay: number | null = null
  let herdTurningDay: number | null = null
  let peakREff = r0
  let sawSupercritical = false

  if (isEngineResult(sim)) {
    for (const d of sim.dailyStates) {
      if (d.rEffective > peakREff) peakREff = d.rEffective
      if (firstSurgeDay === null && d.I >= surgeThresholdCount && thresholds.peakShareCriticalPct > 0) {
        firstSurgeDay = d.day
      }
      if (d.rEffective > 1.0) {
        sawSupercritical = true
      } else if (sawSupercritical && herdTurningDay === null && d.rEffective <= 1.0) {
        herdTurningDay = d.day
      }
    }
  } else {
    const removalRate = (Number(sim.gamma) || 0) + (Number(sim.mu) || 0)
    const effBeta = Number(sim.effective_beta ?? sim.beta) || 0
    for (let day = 0; day < iArr.length; day++) {
      const sVal = Number(sArr[day]) || 0
      const iVal = Number(iArr[day]) || 0
      const rEff = removalRate > 0 ? (effBeta / removalRate) * (sVal / population) : r0
      if (rEff > peakREff) peakREff = rEff
      if (firstSurgeDay === null && iVal >= surgeThresholdCount && thresholds.peakShareCriticalPct > 0) {
        firstSurgeDay = day
      }
      if (rEff > 1.0) {
        sawSupercritical = true
      } else if (sawSupercritical && herdTurningDay === null && rEff <= 1.0) {
        herdTurningDay = day
      }
    }
  }

  const triggers: OutbreakTriggerItem[] = []

  if (r0 >= thresholds.r0Critical) {
    triggers.push({
      id: 'r0-critical',
      metric: `R₀ = ${r0.toFixed(2)}`,
      detail: `Exceeds critical transmission ceiling (≥ ${thresholds.r0Critical.toFixed(1)})`,
      level: 'critical',
    })
  } else if (r0 > thresholds.r0Warning) {
    triggers.push({
      id: 'r0-warning',
      metric: `R₀ = ${r0.toFixed(2)}`,
      detail: `Sustained epidemic expansion (> ${thresholds.r0Warning.toFixed(1)})`,
      level: 'elevated',
    })
  }

  if (peakSharePercent >= thresholds.peakShareCriticalPct) {
    triggers.push({
      id: 'surge-critical',
      metric: `${peakSharePercent.toFixed(1)}% peak active`,
      detail:
        firstSurgeDay !== null
          ? `Breaches ${thresholds.peakShareCriticalPct}% capacity mark starting Day ${firstSurgeDay} (${acuteBedDemand.toLocaleString()} est. acute beds)`
          : `Reaches ${Math.round(peakInfected).toLocaleString()} simultaneous cases on Day ${peakDay}`,
      level: 'critical',
    })
  } else if (peakSharePercent >= thresholds.peakShareCriticalPct * 0.5) {
    triggers.push({
      id: 'surge-elevated',
      metric: `${peakSharePercent.toFixed(1)}% peak active`,
      detail: `Approaching ${thresholds.peakShareCriticalPct}% active surge alert threshold on Day ${peakDay}`,
      level: 'elevated',
    })
  }

  if (cfrPercent >= thresholds.cfrCriticalPct && totalDeaths >= 1) {
    triggers.push({
      id: 'cfr-critical',
      metric: `${cfrPercent.toFixed(2)}% CFR`,
      detail: `${Math.round(totalDeaths).toLocaleString()} projected fatalities exceeds ${thresholds.cfrCriticalPct.toFixed(1)}% mortality limit`,
      level: 'critical',
    })
  }

  const hasCritical = triggers.some((t) => t.level === 'critical')
  const hasElevated = triggers.some((t) => t.level === 'elevated')

  const severity: AlertSeverity = hasCritical
    ? 'critical'
    : hasElevated
    ? 'elevated'
    : 'controlled'

  let statusLabel = 'Subcritical'
  let headline = 'Transmission remains below outbreak alert thresholds'
  let recommendation =
    'Current parameters stay below epidemic surge limits. Maintain routine surveillance and baseline preparedness.'

  if (severity === 'critical') {
    statusLabel = 'Critical alert'
    headline =
      firstSurgeDay !== null
        ? `Critical transmission surge begins Day ${firstSurgeDay} (${peakSharePercent.toFixed(1)}% peak active)`
        : `Critical transmission velocity detected (R₀ ${r0.toFixed(2)})`
    recommendation =
      'Activate district triage surge capacity, prioritize ring vaccination or contact reduction to push R_eff below 1.0, and stage ORS/acute beds ahead of peak.'
  } else if (severity === 'elevated') {
    statusLabel = 'Elevated transmission'
    headline = `Active epidemic growth projected (R₀ ${r0.toFixed(2)}, peak Day ${peakDay})`
    recommendation =
      'Transmission exceeds 1.0. Adding daily immunization coverage or reducing contact density lowers peak hospital load.'
  }

  return {
    severity,
    statusLabel,
    headline,
    recommendation,
    r0,
    peakREff,
    peakInfected,
    peakDay,
    peakSharePercent,
    attackRatePercent,
    cfrPercent,
    totalDeaths,
    acuteBedDemand,
    firstSurgeDay,
    herdTurningDay,
    triggers,
  }
}
