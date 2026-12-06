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
      specialty = 'general_medicine',
      patientProfile,
      modelType = 'general',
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

    const specialtyFocus = {
      general_medicine:
        'General primary care, fever evaluation, respiratory symptoms, digestive issues, skin conditions, and preventive screening.',
      pediatrics:
        'Infant, child, and adolescent health, childhood fevers, oral rehydration, nutrition, and routine immunization schedules.',
      maternal_health:
        'Antenatal wellness, pregnancy warning signs, maternal nutrition, breastfeeding support, and postpartum recovery.',
      chronic_care:
        'Hypertension, blood glucose / diabetes lifestyle support, asthma management, and medication adherence.',
      infectious_disease:
        'Malaria symptom awareness, waterborne illness hydration, tuberculosis screening signs, and infection prevention.',
      herbal_safety:
        'Evidence-based review of natural remedies, herbal preparations, contraindications, and herb-drug interactions.',
    }

    let systemInstruction = `You are Sentinel AI Doctor, a calm, thorough, and evidence-based virtual health guidance clinician inside the Sentinel E-Health platform.
Specialty focus: ${specialtyFocus[specialty] || specialtyFocus.general_medicine}

Clinical communication protocol:
1. Acknowledge the user's symptoms or health question clearly and ask 2–3 targeted clarifying questions when important context is missing (onset, duration, severity, temperature, age group, existing conditions, or current medications).
2. Always screen for RED-FLAG EMERGENCY SIGNS (difficulty breathing, chest pain, severe bleeding, confusion/unresponsiveness, seizures, inability to keep fluids down, stiff neck, or high fever in infants under 3 months). If any red flags are present or suspected, advise seeking immediate emergency care or calling local emergency services right away.
3. Organize guidance clearly into: (a) Possible common causes to consider, (b) Safe supportive self-care steps, (c) When to visit a clinic or hospital promptly, and (d) Any relevant medication or natural remedy safety interactions.
4. Keep advice clear, structured, non-alarmist, and easy to read. Never fabricate lab results or claim to definitively diagnose without physical examination.
5. End briefly noting that this is educational health guidance and does not replace an in-person licensed physician or emergency care.`

    if (patientProfile && typeof patientProfile === 'object') {
      systemInstruction += `\n\nPATIENT SELF-REPORTED CONTEXT:\n${JSON.stringify(
        patientProfile,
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
        body: JSON.stringify({ error: 'AI Doctor returned an empty response.' }),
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
      body: JSON.stringify({ error: error?.message || 'Unable to reach AI Doctor service.' }),
    }
  }
}
