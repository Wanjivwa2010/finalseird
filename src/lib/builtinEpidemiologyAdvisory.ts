/**
 * Built-in Offline Fallback Advisory Engine
 * Provides structured epidemiological assessments when Gemini API is unavailable or rate-limited.
 */

export function generateBuiltInAdvisory(
  userQuery: string,
  simulationContext?: any,
  role: string = 'epidemiologist'
): string {
  const queryLower = (userQuery || '').toLowerCase()
  const r0 = simulationContext?.r0 || simulationContext?.basicR0 || 2.5
  const disease = simulationContext?.disease || 'Epidemic Strain'
  const pop = simulationContext?.population || 1000
  const peakDay = simulationContext?.peak_day || simulationContext?.peakDay || 28
  const peakInfected = simulationContext?.peak_infected || simulationContext?.peakInfected || Math.round(pop * 0.25)
  const deaths = simulationContext?.total_deaths || simulationContext?.totalDeaths || Math.round(pop * 0.02)

  if (queryLower.includes('r0') || queryLower.includes('basic reproduction') || queryLower.includes('beta')) {
    return `### Basic Reproduction Number ($R_0$) Dynamics Analysis

**Current Model Estimate:** $R_0 \\approx ${r0.toFixed(2)}$ for **${disease}**.

**Theoretical Formulation:**
$$R_0 = \\frac{\\beta}{\\gamma}$$
where $\\beta$ is the effective transmission rate per contact and $1/\\gamma$ is the mean infectious duration.

**Epidemiological Interpretation:**
- Because $R_0 = ${r0.toFixed(2)}$ ${r0 > 1 ? '(> 1.0), each initial infected individual on average spreads the infection to more than one susceptible host, sustaining exponential transmission.' : '(< 1.0), transmission is subcritical and the outbreak will naturally extinguish without self-sustaining exponential spread.'}
- To achieve herd immunity and suppress transmission ($R_{\\text{eff}} < 1$), the critical vaccination threshold is:
$$V_c = 1 - \\frac{1}{R_0} = ${(Math.max(0, (1 - 1 / r0)) * 100).toFixed(1)}\\%$$
`
  }

  if (queryLower.includes('vaccin') || queryLower.includes('threshold') || queryLower.includes('immun')) {
    const vc = Math.max(0, 1 - 1 / r0) * 100
    return `### Vaccination & Herd Immunity Threshold

For **${disease}** with an estimated basic reproduction number of $R_0 = ${r0.toFixed(2)}$:

1. **Critical Herd Immunity Threshold ($V_c$):**
   $$V_c = 1 - \\frac{1}{R_0} = ${vc.toFixed(1)}\\%$$
   Assuming a vaccine efficacy ($E_v$) of 90%, the target coverage must reach **${Math.min(100, Math.round(vc / 0.9))}%** of the campus population ($N = ${pop.toLocaleString()}$).

2. **Ring Vaccination Strategy:**
   Prioritize immediate high-contact clusters (dormitories, common dining halls, laboratories) to rapidly blunt secondary transmission trees.
`
  }

  if (queryLower.includes('rk4') || queryLower.includes('euler') || queryLower.includes('method') || queryLower.includes('numerical')) {
    return `### Numerical Integration Comparison: Euler vs. 4th-Order Runge-Kutta (RK4)

**1. Forward Euler Method ($O(\\Delta t)$):**
- Standard 1st-order local truncation error.
- Susceptible to numerical drift and overshoot at high transmission spikes unless $\\Delta t$ is exceptionally tiny ($\\le 0.01$).

**2. Runge-Kutta 4th Order ($O(\\Delta t^4)$):**
- Evaluates four intermediate slope increments per time step:
  $$k_1 = f(t_n, y_n), \\quad k_2 = f(t_n + \\tfrac{h}{2}, y_n + \\tfrac{h}{2}k_1), \\quad k_3 = f(t_n + \\tfrac{h}{2}, y_n + \\tfrac{h}{2}k_2), \\quad k_4 = f(t_n + h, y_n + hk_3)$$
- Delivers exact compartmental conservation where $S(t) + E(t) + I(t) + R(t) + D(t) = N$ throughout the full ${simulationContext?.days || 120}-day run.
`
  }

  // General outbreak policy overview
  return `### Comprehensive Epidemiological Assessment (${role.replace('_', ' ').toUpperCase()})

**Current Outbreak Trajectory for ${disease}:**
- **Cohort Size ($N$):** ${pop.toLocaleString()} individuals
- **Estimated Basic $R_0$:** ${r0.toFixed(2)}
- **Projected Peak Wave:** Day ${peakDay} with **${peakInfected.toLocaleString()}** simultaneously active infections
- **Cumulative Mortality Impact:** ~${deaths.toLocaleString()} fatalities ($CFR \\approx ${(deaths / Math.max(1, peakInfected * 2) * 100).toFixed(2)}\\%$)

**Recommended Strategic Interventions:**
1. **Source Reduction & De-densification:** Implement cohort scheduling to reduce physical contact density by 30–50%, dampening $\\beta$.
2. **Targeted Screening:** Initiate rapid antigen testing for symptomatic and high-exposure contacts to minimize mean infectious time ($1/\\gamma$).
3. **Environmental Controls:** Maximize ventilation and enforce indoor masking during the projected surge window (Days ${Math.max(1, peakDay - 7)}–${peakDay + 10}).
`
}
