import { GoogleGenAI } from '@google/genai'

let genAI = null
let cachedKey = ''

function getGenAI() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  if (!apiKey) return null
  if (!genAI || cachedKey !== apiKey) {
    cachedKey = apiKey
    genAI = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    })
  }
  return genAI
}

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  try {
    const {
      messages,
      role = 'epidemiologist',
      modelType = 'general',
      simulationContext,
    } = JSON.parse(event.body || '{}')

    if (!messages || !Array.isArray(messages)) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Messages array is required' }),
      }
    }

    const ai = getGenAI()
    if (!ai) {
      return {
        statusCode: 503,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets and restart the server.',
        }),
      }
    }

    const selectedModel = modelType === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen'

    let systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in SEIRD (Susceptible-Exposed-Infected-Recovered-Deceased) compartmental mathematical models, outbreak response strategies for schools and communities, basic reproduction number (R0), herd immunity, vaccination campaigns, non-pharmaceutical interventions (NPIs), and numerical integration methods (Euler & Runge-Kutta 4).`

    if (role === 'policy_advisor') {
      systemInstruction = `You are Sentinel's Senior Public Health Policy & Outbreak Strategy Advisor.
You guide health ministries, NGOs, school districts, and municipal authorities in evaluating quarantine protocols, targeted screening, localized closures, vaccination campaigns, and resource allocation based on SEIRD simulation projections.`
    } else if (role === 'math_educator') {
      systemInstruction = `You are Sentinel's Mathematical Epidemiology Educator.
You explain the differential equations behind SEIRD (dS/dt, dE/dt, dI/dt, dR/dt, dD/dt), transmission rates (beta), incubation periods (1/sigma), recovery rates (gamma), infection fatality rates (mu), density adjustments, and Runge-Kutta 4 approximation in clear, rigorous terms.`
    }

    if (simulationContext) {
      systemInstruction += `\n\nCURRENT SIMULATION CONTEXT:\n${JSON.stringify(
        simulationContext,
        null,
        2
      )}`
    }

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.content || m.text || '' }],
    }))

    const response = await ai.models.generateContent({
      model: selectedModel,
      contents,
      config: { systemInstruction },
    })

    if (!response?.text) {
      return {
        statusCode: 502,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Gemini returned an empty response.' }),
      }
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply: response.text, model: selectedModel }),
    }
  } catch (error) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: error?.message || 'Internal AI Server Error' }),
    }
  }
}
