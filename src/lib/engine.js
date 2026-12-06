/**
 * Compatibility layer for src/pages/Simulate.jsx and src/pages/RunDetail.jsx.
 *
 * The actual differential-equation solver lives in ./seirdEngine.ts. This
 * file adapts its camelCase result shape into the flat snake_case shape the
 * simulator pages and Firestore persistence (firestoreDb.js) expect, and
 * provides the disease presets + plain-language summary writer that those
 * pages import.
 */
import { simulateSeird } from './seirdEngine.ts'

export const DISEASES = {
  'Malaria':            { beta: 0.15, gamma: 0.05, sigma: 0.10, mu: 0.010, r0_est: 3.0 },
  'Tuberculosis (TB)':  { beta: 0.08, gamma: 0.02, sigma: 0.05, mu: 0.005, r0_est: 3.2 },
  'Cholera':            { beta: 0.25, gamma: 0.10, sigma: 0.20, mu: 0.020, r0_est: 2.1 },
  'Measles':            { beta: 0.40, gamma: 0.08, sigma: 0.14, mu: 0.003, r0_est: 5.0 },
  'Typhoid':            { beta: 0.12, gamma: 0.04, sigma: 0.10, mu: 0.006, r0_est: 3.0 },
  'Diarrheal Disease':  { beta: 0.20, gamma: 0.14, sigma: 0.30, mu: 0.010, r0_est: 1.4 },
  'COVID-19':           { beta: 0.30, gamma: 0.10, sigma: 0.20, mu: 0.008, r0_est: 3.0 },
  'Influenza (Flu)':    { beta: 0.22, gamma: 0.12, sigma: 0.25, mu: 0.002, r0_est: 1.8 },
  'Other / Custom':     { beta: 0.00, gamma: 0.00, sigma: 0.00, mu: 0.000, r0_est: 0.0 },
}

/**
 * Runs the SEIRD model and returns a flat result combining the original
 * input parameters (snake_case, for Firestore persistence) with the
 * computed outputs the UI reads directly (r0, peak_day, peak_infected,
 * total_infected, total_deaths, effective_beta, timeline).
 */
export function runSimulation(params) {
  const res = simulateSeird({
    population: params.population,
    initialExposed: params.initialExposed,
    initialInfected: params.initialInfected,
    days: params.days,
    beta: params.beta,
    sigma: params.sigma,
    gamma: params.gamma,
    mu: params.mu,
    vaccinationRate: params.vaccinationRate,
    weatherAmplitude: params.weatherAmplitude,
    campusAreaM2: params.campusAreaM2,
    method: params.method,
  })

  return {
    location: params.location,
    disease: params.disease,
    population: params.population,
    initial_infected: params.initialInfected,
    initial_exposed: params.initialExposed,
    days: params.days,
    beta: params.beta,
    gamma: params.gamma,
    sigma: params.sigma,
    mu: params.mu,
    vaccination_rate: params.vaccinationRate,
    weather_amplitude: params.weatherAmplitude,
    campus_area_m2: params.campusAreaM2,
    method: params.method,

    S: res.S,
    E: res.E,
    I: res.I,
    R: res.R,
    D: res.D,
    timeline: res.days.map((day, i) => ({
      day,
      S: res.S[i],
      E: res.E[i],
      I: res.I[i],
      R: res.R[i],
      D: res.D[i],
    })),

    r0: res.r0,
    effective_beta: res.betaEffSeries[0] ?? params.beta,
    peak_day: res.peakDay,
    peak_infected: res.peakInfected,
    total_infected: res.totalInfected,
    total_deaths: res.totalDeaths,
    total_recovered: res.totalRecovered,
    attack_rate_percent: res.attackRatePercent,
    case_fatality_rate_percent: res.caseFatalityRatePercent,
  }
}

/** Writes a short plain-language brief from a runSimulation()-shaped result. */
export function generateSummary(result) {
  const r0 = Number(result.r0 || 0)
  const attackRate = Number(result.attack_rate_percent ?? (result.total_infected / result.population) * 100)
  const cfr = Number(result.case_fatality_rate_percent ?? (result.total_deaths / Math.max(1, result.total_infected)) * 100)

  const spreadLine = r0 > 1
    ? `With an estimated R\u2080 of ${r0.toFixed(2)}, each infectious individual is expected to pass the disease to more than one susceptible person on average, so the outbreak is projected to grow before it fades.`
    : `With an estimated R\u2080 of ${r0.toFixed(2)}, the outbreak is sub-critical \u2014 each infectious person passes it to fewer than one new person on average, so it should burn out on its own.`

  const peakLine = `The active-infection curve is projected to peak around day ${result.peak_day}, with roughly ${Math.round(result.peak_infected).toLocaleString()} people infectious at the same time out of a population of ${Number(result.population).toLocaleString()}.`

  const outcomeLine = `Across the full ${result.days}-day run, an estimated ${Math.round(result.total_infected).toLocaleString()} people are infected in total (an attack rate of about ${attackRate.toFixed(1)}%), with ${Math.round(result.total_deaths).toLocaleString()} deaths (a case fatality rate of about ${cfr.toFixed(2)}%).`

  const interventionLine = result.vaccination_rate > 0
    ? `The model includes an active daily vaccination rate of ${(result.vaccination_rate * 100).toFixed(1)}% of susceptibles, which helps pull the curve down.`
    : `No vaccination intervention is active in this run \u2014 adding one would reduce the peak and total case count.`

  return `${spreadLine}\n\n${peakLine}\n\n${outcomeLine}\n\n${interventionLine}`
}
