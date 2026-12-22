/**
 * Core SEIRD Differential Equation Simulation Engine
 * 
 * Mathematical Formulation:
 * 
 * S: Susceptible population
 * E: Exposed / Latent population (infected but not yet infectious)
 * I: Infected / Infectious population
 * R: Recovered / Immune population
 * D: Deceased population
 * N: Total initial population (S + E + I + R + D)
 * 
 * Governing Differential System:
 * -------------------------------------------------------------
 * dS/dt = - beta_eff(t) * S * I / N - v * S
 * dE/dt =   beta_eff(t) * S * I / N - sigma * E
 * dI/dt =   sigma * E - gamma * I - mu * I
 * dR/dt =   gamma * I + v * S
 * dD/dt =   mu * I
 * 
 * Modifiers:
 * -------------------------------------------------------------
 * Weather Seasonality W(t) = 1 + w * sin(2 * pi * t / 365)
 * Spatial Crowding Density Modifier DM = A0 / (A0 + Area)
 * Effective Transmission Rate beta_eff(t) = beta * W(t) * DM
 * 
 * Basic Reproduction Number:
 * R0 = beta / (gamma + mu)
 * Effective R(t):
 * R_eff(t) = (beta_eff(t) / (gamma + mu)) * (S(t) / N)
 */

export interface SeirdParameters {
  population: number // N: total population
  initialExposed: number // E(0)
  initialInfected: number // I(0)
  initialRecovered?: number // R(0), defaults to 0
  initialDeceased?: number // D(0), defaults to 0
  days: number // Simulation horizon (days)
  beta: number // Transmission rate per contact
  sigma: number // Incubation progression rate (1 / latent period in days)
  gamma: number // Recovery rate (1 / infectious period in days)
  mu?: number // Disease-induced mortality rate (default 0)
  vaccinationRate?: number // Daily vaccination rate of susceptibles (default 0)
  weatherAmplitude?: number // Seasonal amplitude w (0.0 to 1.0)
  campusAreaM2?: number // Physical area in m² for spatial density calculations
  method?: 'rk4' | 'euler' // Numerical integration method
  dt?: number // Time step delta (default 1.0 or finer sub-stepping)
}

export interface SeirdDailyState {
  day: number
  S: number
  E: number
  I: number
  R: number
  D: number
  totalPopulation: number
  betaEffective: number
  rEffective: number
  newInfections: number
  newDeaths: number
}

export interface SeirdSimulationResult {
  days: number[]
  S: number[]
  E: number[]
  I: number[]
  R: number[]
  D: number[]
  betaEffSeries: number[]
  rEffSeries: number[]
  dailyStates: SeirdDailyState[]
  peakInfected: number
  peakDay: number
  peakExposed: number
  peakExposedDay: number
  totalInfected: number
  totalDeaths: number
  totalRecovered: number
  r0: number
  attackRatePercent: number
  caseFatalityRatePercent: number
  parameters: SeirdParameters
}

export const A0_BASELINE_AREA_M2 = 2500
export const REFERENCE_URBAN_DENSITY_PER_KM2 = 4000
export const DAYS_PER_YEAR = 365

/**
 * Calculates spatial density modifier DM.
 * When population is provided, normalizes crowding by people per km² anchored
 * to a Lusaka urban reference density so both campuses and large districts
 * retain realistic transmission dynamics without collapsing to zero.
 */
export function calculateDensityModifier(
  areaM2?: number,
  a0 = A0_BASELINE_AREA_M2,
  population?: number
): number {
  if (areaM2 == null || areaM2 <= 0) return 1.0
  if (population != null && population > 0) {
    const areaKm2 = areaM2 / 1_000_000
    const densityPerKm2 = population / Math.max(areaKm2, 1e-6)
    const crowdingRatio = densityPerKm2 / (densityPerKm2 + REFERENCE_URBAN_DENSITY_PER_KM2)
    return 0.45 + crowdingRatio
  }
  const effectiveArea = areaM2 <= a0 * 4 ? areaM2 : a0 * (1 + Math.log10(areaM2 / a0))
  return Math.max(0.25, a0 / (a0 + effectiveArea))
}

/**
 * Calculates seasonal weather multiplier W(t) = 1 + w * sin(2 * pi * t / 365).
 */
export function calculateWeatherMultiplier(t: number, amplitude = 0, period = DAYS_PER_YEAR): number {
  if (amplitude <= 0) return 1.0
  return 1 + amplitude * Math.sin((2 * Math.PI / period) * t)
}

/**
 * Calculates effective transmission rate beta_eff(t) = beta * W(t) * DM.
 */
export function calculateEffectiveBeta(
  beta: number,
  t: number,
  weatherAmplitude = 0,
  densityMod = 1.0
): number {
  return beta * calculateWeatherMultiplier(t, weatherAmplitude) * densityMod
}

/**
 * Computes instantaneous time derivatives [dS/dt, dE/dt, dI/dt, dR/dt, dD/dt].
 */
export function computeSeirdDerivatives(
  t: number,
  state: [number, number, number, number, number],
  N: number,
  beta: number,
  sigma: number,
  gamma: number,
  mu: number,
  vaccinationRate: number,
  weatherAmplitude: number,
  densityMod: number
): { rates: [number, number, number, number, number]; bEff: number } {
  const [S, E, I] = state
  const bEff = calculateEffectiveBeta(beta, t, weatherAmplitude, densityMod)
  const foi = N > 0 ? (bEff * Math.max(0, S) * Math.max(0, I)) / N : 0

  const dS = -foi - vaccinationRate * Math.max(0, S)
  const dE = foi - sigma * Math.max(0, E)
  const dI = sigma * Math.max(0, E) - gamma * Math.max(0, I) - mu * Math.max(0, I)
  const dR = gamma * Math.max(0, I) + vaccinationRate * Math.max(0, S)
  const dD = mu * Math.max(0, I)

  return { rates: [dS, dE, dI, dR, dD], bEff }
}

/**
 * Single Euler integration step.
 */
function eulerStep(
  t: number,
  y: [number, number, number, number, number],
  dt: number,
  N: number,
  beta: number,
  sigma: number,
  gamma: number,
  mu: number,
  vaccinationRate: number,
  weatherAmplitude: number,
  densityMod: number
): { yNext: [number, number, number, number, number]; bEff: number } {
  const { rates, bEff } = computeSeirdDerivatives(
    t,
    y,
    N,
    beta,
    sigma,
    gamma,
    mu,
    vaccinationRate,
    weatherAmplitude,
    densityMod
  )
  const yNext: [number, number, number, number, number] = [
    Math.max(0, y[0] + rates[0] * dt),
    Math.max(0, y[1] + rates[1] * dt),
    Math.max(0, y[2] + rates[2] * dt),
    Math.max(0, y[3] + rates[3] * dt),
    Math.max(0, y[4] + rates[4] * dt),
  ]
  return { yNext, bEff }
}

/**
 * Helper to vector add and scale state.
 */
function addScaled(
  y: [number, number, number, number, number],
  k: [number, number, number, number, number],
  scale: number
): [number, number, number, number, number] {
  return [
    Math.max(0, y[0] + k[0] * scale),
    Math.max(0, y[1] + k[1] * scale),
    Math.max(0, y[2] + k[2] * scale),
    Math.max(0, y[3] + k[3] * scale),
    Math.max(0, y[4] + k[4] * scale),
  ]
}

/**
 * 4th-Order Runge-Kutta (RK4) integration step.
 */
function rk4Step(
  t: number,
  y: [number, number, number, number, number],
  dt: number,
  N: number,
  beta: number,
  sigma: number,
  gamma: number,
  mu: number,
  vaccinationRate: number,
  weatherAmplitude: number,
  densityMod: number
): { yNext: [number, number, number, number, number]; bEff: number } {
  const f = (tt: number, yy: [number, number, number, number, number]) =>
    computeSeirdDerivatives(
      tt,
      yy,
      N,
      beta,
      sigma,
      gamma,
      mu,
      vaccinationRate,
      weatherAmplitude,
      densityMod
    )

  const k1 = f(t, y)
  const k2 = f(t + dt / 2, addScaled(y, k1.rates, dt / 2))
  const k3 = f(t + dt / 2, addScaled(y, k2.rates, dt / 2))
  const k4 = f(t + dt, addScaled(y, k3.rates, dt))

  const yNext: [number, number, number, number, number] = [
    Math.max(0, y[0] + (dt / 6) * (k1.rates[0] + 2 * k2.rates[0] + 2 * k3.rates[0] + k4.rates[0])),
    Math.max(0, y[1] + (dt / 6) * (k1.rates[1] + 2 * k2.rates[1] + 2 * k3.rates[1] + k4.rates[1])),
    Math.max(0, y[2] + (dt / 6) * (k1.rates[2] + 2 * k2.rates[2] + 2 * k3.rates[2] + k4.rates[2])),
    Math.max(0, y[3] + (dt / 6) * (k1.rates[3] + 2 * k2.rates[3] + 2 * k3.rates[3] + k4.rates[3])),
    Math.max(0, y[4] + (dt / 6) * (k1.rates[4] + 2 * k2.rates[4] + 2 * k3.rates[4] + k4.rates[4])),
  ]

  return { yNext, bEff: k1.bEff }
}

/**
 * Main SEIRD calculation routine simulating over the specified horizon.
 */
export function simulateSeird(params: SeirdParameters): SeirdSimulationResult {
  const {
    population: N,
    initialExposed: E0 = 0,
    initialInfected: I0 = 1,
    initialRecovered: R0 = 0,
    initialDeceased: D0 = 0,
    days,
    beta,
    sigma,
    gamma,
    mu = 0.0,
    vaccinationRate = 0.0,
    weatherAmplitude = 0.0,
    campusAreaM2 = A0_BASELINE_AREA_M2,
    method = 'rk4',
    dt = 1.0,
  } = params

  const S0 = Math.max(0, N - E0 - I0 - R0 - D0)
  const densityMod = calculateDensityModifier(campusAreaM2, A0_BASELINE_AREA_M2, N)

  const S_arr: number[] = new Array(days + 1).fill(0)
  const E_arr: number[] = new Array(days + 1).fill(0)
  const I_arr: number[] = new Array(days + 1).fill(0)
  const R_arr: number[] = new Array(days + 1).fill(0)
  const D_arr: number[] = new Array(days + 1).fill(0)
  const betaEff_arr: number[] = new Array(days + 1).fill(0)
  const rEff_arr: number[] = new Array(days + 1).fill(0)
  const days_arr: number[] = new Array(days + 1).fill(0)
  const dailyStates: SeirdDailyState[] = []

  let currentY: [number, number, number, number, number] = [S0, E0, I0, R0, D0]

  const removalRate = gamma + mu
  const basicR0 = removalRate > 0 ? (beta * densityMod) / removalRate : 0

  for (let day = 0; day <= days; day++) {
    const t = day
    days_arr[day] = day
    S_arr[day] = currentY[0]
    E_arr[day] = currentY[1]
    I_arr[day] = currentY[2]
    R_arr[day] = currentY[3]
    D_arr[day] = currentY[4]

    const bEff = calculateEffectiveBeta(beta, t, weatherAmplitude, densityMod)
    betaEff_arr[day] = bEff
    const rEff = removalRate > 0 && N > 0 ? (bEff / removalRate) * (currentY[0] / N) : 0
    rEff_arr[day] = rEff

    const prevS = day > 0 ? S_arr[day - 1] : S0
    const prevD = day > 0 ? D_arr[day - 1] : D0
    const newInfections = day > 0 ? Math.max(0, prevS - currentY[0]) : I0 + E0
    const newDeaths = day > 0 ? Math.max(0, currentY[4] - prevD) : D0

    dailyStates.push({
      day,
      S: currentY[0],
      E: currentY[1],
      I: currentY[2],
      R: currentY[3],
      D: currentY[4],
      totalPopulation: currentY[0] + currentY[1] + currentY[2] + currentY[3] + currentY[4],
      betaEffective: bEff,
      rEffective: rEff,
      newInfections,
      newDeaths,
    })

    if (day < days) {
      // Sub-stepping for stability if dt < 1
      let yStep = currentY
      const subSteps = Math.max(1, Math.round(1.0 / dt))
      const subDt = 1.0 / subSteps

      for (let s = 0; s < subSteps; s++) {
        const subT = t + s * subDt
        if (method === 'euler') {
          const { yNext } = eulerStep(
            subT,
            yStep,
            subDt,
            N,
            beta,
            sigma,
            gamma,
            mu,
            vaccinationRate,
            weatherAmplitude,
            densityMod
          )
          yStep = yNext
        } else {
          const { yNext } = rk4Step(
            subT,
            yStep,
            subDt,
            N,
            beta,
            sigma,
            gamma,
            mu,
            vaccinationRate,
            weatherAmplitude,
            densityMod
          )
          yStep = yNext
        }
      }
      currentY = yStep
    }
  }

  // Peak metrics calculation
  let peakInfected = 0
  let peakDay = 0
  let peakExposed = 0
  let peakExposedDay = 0

  for (let d = 0; d <= days; d++) {
    if (I_arr[d] > peakInfected) {
      peakInfected = I_arr[d]
      peakDay = d
    }
    if (E_arr[d] > peakExposed) {
      peakExposed = E_arr[d]
      peakExposedDay = d
    }
  }

  const finalS = S_arr[days]
  const finalR = R_arr[days]
  const finalD = D_arr[days]
  const totalInfected = Math.max(0, N - finalS)
  const totalDeaths = finalD
  const totalRecovered = finalR
  const attackRatePercent = N > 0 ? (totalInfected / N) * 100 : 0
  const caseFatalityRatePercent = totalInfected > 0 ? (totalDeaths / totalInfected) * 100 : 0

  return {
    days: days_arr,
    S: S_arr,
    E: E_arr,
    I: I_arr,
    R: R_arr,
    D: D_arr,
    betaEffSeries: betaEff_arr,
    rEffSeries: rEff_arr,
    dailyStates,
    peakInfected,
    peakDay,
    peakExposed,
    peakExposedDay,
    totalInfected,
    totalDeaths,
    totalRecovered,
    r0: basicR0,
    attackRatePercent,
    caseFatalityRatePercent,
    parameters: params,
  }
}
