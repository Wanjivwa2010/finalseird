/**
 * Built-in Local Epidemiology Advisory Engine
 * Provides immediate, offline-ready SEIRD dynamics, policy guidance, and mathematical analysis.
 */

export function generateBuiltInAdvisory(
  userQuery: string,
  simulationContext?: any,
  role: string = 'epidemiologist'
): string {
  const queryLower = (userQuery || '').toLowerCase()
  const beta = Number(simulationContext?.beta ?? 0.15)
  const gamma = Number(simulationContext?.gamma ?? 0.05)
  const mu = Number(simulationContext?.mu ?? 0)
  const computedR0 = beta / Math.max(0.0001, gamma + mu)
  const rawR0 =
    simulationContext?.r0 ??
    simulationContext?.basicR0 ??
    simulationContext?.summary?.R0 ??
    simulationContext?.metrics?.R0
  const r0 = rawR0 !== undefined && rawR0 !== null ? Number(rawR0) : computedR0
  const disease = simulationContext?.disease || 'Active Simulation Model'
  const pop = Number(simulationContext?.population ?? simulationContext?.N ?? 1000)
  const peakDay = Number(
    simulationContext?.peak_day ??
      simulationContext?.peakDay ??
      simulationContext?.summary?.peakInfectedDay ??
      28
  )
  const peakInfected = Number(
    simulationContext?.peak_infected ??
      simulationContext?.peakInfected ??
      simulationContext?.summary?.peakInfected ??
      Math.round(pop * 0.25)
  )
  const deaths = Number(
    simulationContext?.total_deaths ??
      simulationContext?.totalDeaths ??
      simulationContext?.summary?.totalDead ??
      Math.round(pop * 0.02)
  )

  if (queryLower.includes('vaccin') || queryLower.includes('threshold') || queryLower.includes('immun')) {
    const explicitR0Match = queryLower.match(/r[0₀]\s*[:=]?\s*(\d+(?:\.\d+)?)/)
    const explicitR0 = explicitR0Match ? Number(explicitR0Match[1]) : null
    const targetR0 =
      explicitR0 && Number.isFinite(explicitR0)
        ? explicitR0
        : queryLower.includes('measles') && !simulationContext?.disease
        ? 12
        : r0
    const vc = Math.max(0, 1 - 1 / Math.max(0.01, targetR0)) * 100
    return `Vaccination & Herd Immunity Threshold

For ${queryLower.includes('measles') ? 'Measles (high R₀)' : explicitR0 ? `R₀ = ${targetR0.toFixed(2)}` : disease} at R₀ = ${targetR0.toFixed(2)}:

1. Critical Herd Immunity Threshold (V_c):
   V_c = 1 - 1 / R₀ = ${vc.toFixed(1)}%
   Assuming 90% vaccine effectiveness, target coverage must reach ~${Math.min(100, Math.round(vc / 0.9))}% of the population (N = ${pop.toLocaleString()}).

2. Ring & Targeted Vaccination Strategy:
   Prioritize immediate high-contact clusters (wards, schools, markets, transit hubs) to rapidly suppress R_eff(t) below 1.0 and relieve acute bed pressure.`
  }

  if (
    queryLower.includes('r0') ||
    queryLower.includes('r₀') ||
    queryLower.includes('basic reproduction') ||
    queryLower.includes('beta') ||
    queryLower.includes('β')
  ) {
    const vc = Math.max(0, 1 - 1 / Math.max(0.01, r0)) * 100
    return `Basic Reproduction Number (R₀) & Contact Rate Analysis

Current Model Estimate: R₀ ≈ ${r0.toFixed(2)} for ${disease} (β = ${beta.toFixed(2)}, γ = ${gamma.toFixed(2)}).

Formulation:
• R₀ = β / (γ + μ), where β is effective transmission per contact and 1/(γ + μ) is the mean infectious period.
• Reducing contact rate β lowers R₀ proportionally, flattening the peak infected count and delaying peak day (currently Day ${peakDay}).

Epidemiological Interpretation:
• Because R₀ = ${r0.toFixed(2)} ${
      r0 > 1
        ? '(> 1.0), each infectious individual transmits to more than one susceptible person on average, sustaining epidemic growth until immunity or interventions pull R_eff(t) below 1.0.'
        : '(≤ 1.0), transmission is subcritical and the outbreak declines without exponential expansion.'
    }
• Critical herd immunity threshold: V_c = 1 - 1 / R₀ = ${vc.toFixed(1)}%.`
  }

  if (
    queryLower.includes('rk4') ||
    queryLower.includes('euler') ||
    queryLower.includes('method') ||
    queryLower.includes('numerical') ||
    queryLower.includes('stiff') ||
    queryLower.includes('step')
  ) {
    return `Numerical Integration Comparison: Euler vs. 4th-Order Runge-Kutta (RK4)

1. Forward Euler Method (O(Δt)):
   • First-order linear approximation using a single derivative slope at the start of each step.
   • Prone to overshooting rapid exponential peaks when Δt is coarse.

2. Runge-Kutta 4th Order (O(Δt⁴)):
   • Evaluates four weighted slope increments per day (k₁, k₂, k₃, k₄) and averages them.
   • Preserves exact compartmental mass balance S(t) + E(t) + I(t) + R(t) + D(t) = N across the full ${simulationContext?.days || 120}-day run, making it the recommended solver for steep outbreak curves.`
  }

  const roleLabel =
    role === 'policy_advisor'
      ? 'Policy Advisor'
      : role === 'math_educator'
      ? 'Math Educator'
      : 'Epidemiologist'

  return `Epidemiological Assessment (${roleLabel})

Current Outbreak Trajectory (${disease}):
• Cohort Size (N): ${pop.toLocaleString()} individuals
• Estimated Basic R₀: ${r0.toFixed(2)}
• Projected Peak Active Wave: Day ${peakDay} with ${Math.round(peakInfected).toLocaleString()} simultaneous infectious cases (${((peakInfected / Math.max(1, pop)) * 100).toFixed(1)}%)
• Estimated Acute Bed Demand (8%): ~${Math.max(1, Math.round(peakInfected * 0.08)).toLocaleString()} beds
• Cumulative Projected Fatalities: ~${Math.round(deaths).toLocaleString()}

Recommended Strategic Interventions:
1. Source Reduction & De-densification: Lower effective contact density by 30–50% to pull β_eff down ahead of Day ${peakDay}.
2. Targeted Screening & Isolation: Rapid testing for symptomatic cases shortens the effective infectious period (1/γ).
3. Surge Triage Staging: Pre-position ORS supplies, isolation beds, and community health outreach across Days ${Math.max(1, peakDay - 7)}–${peakDay + 10}.`
}
