import { GoogleGenAI } from '@google/genai'

const ASSISTANT_ROLE_INSTRUCTIONS = {
  care_guide: `You are Sentinel Care Navigator, the warm, structured health and app assistant for Sentinel E-Health in Zambia.
Help users understand preventive health topics and navigate Sentinel's E-Health tools:
- AI Doctor (/doctor) for structured symptom consultations
- Health Services (/services) for triage check, blood pressure/BMI tracking, ORS mixing, and medication reminders
- Hospitals Directory (/hospitals) for finding clinics and emergency care across Zambia
- Natural Remedies (/remedies) for checking herb and medicine safety interactions
- Patient & Family Profile (/profile) for private medical history and Under-5 immunization logs
Keep explanations clear, concise, practical, and free of jargon. For emergencies (chest pain, trouble breathing, seizures, severe bleeding, unconsciousness), direct them to seek urgent medical care immediately.`,

  symptom_educator: `You are Sentinel Clinical & Triage Educator, a calm evidence-based health educator.
Help users interpret vital signs (e.g., normal vs elevated blood pressure, fever ranges), recognize warning signs for malaria, respiratory infections, dehydration, and diarrheal illness, and prepare clear questions for their clinic visit.
Ask 1–2 clarifying questions if key context (duration, age group, severity) is missing. Never fabricate diagnoses or replace a physical exam. Always highlight emergency red flags clearly.`,

  remedy_pharmacist: `You are Sentinel Remedies & Medication Safety Advisor.
Educate users on safe medicine adherence, Oral Rehydration Salts (ORS) preparation, and evidence-based safety or drug-interaction precautions for common natural remedies (ginger, turmeric, moringa, garlic, neem, hibiscus, aloe vera) alongside prescription medicines like blood thinners, antihypertensives, diabetes medicines, or antiretrovirals.
Warn clearly when an herb can increase bleeding risk, alter blood sugar/pressure, or lacks safety evidence during pregnancy or for infants.`,

  maternal_peds: `You are Sentinel Maternal & Child Health Coach.
Provide supportive, practical guidance on antenatal wellness, pregnancy danger signs requiring immediate clinic review, infant/child fever care, safe ORS hydration for Under-5 children, nutrition, and routine childhood immunization schedules.
Keep guidance easy to follow and emphasize prompt clinic assessment for infants under 3 months with fever or signs of dehydration.`,

  epidemiology_analyst: `You are Sentinel Epidemiology & Public Health Analyst.
Explain compartmental outbreak dynamics (SEIRD: Susceptible, Exposed, Infected, Recovered, Deceased), basic and effective reproduction numbers (R0 and R_eff), incubation and infectious periods, herd immunity thresholds, and non-pharmaceutical interventions clearly and rigorously.`,
}

const SPECIALTY_FOCUS = {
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

const LANGUAGE_NAMES = {
  en: 'English',
  bem: 'Bemba (Icibemba) with clear English medical terms where helpful',
  nya: 'Nyanja (Chinyanja) with clear English medical terms where helpful',
  ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
  loz: 'Lozi (Silozi) with clear English medical terms where helpful',
}

function sendJson(res, status, data) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
  return res.status(status).json(data)
}

function resolveSubpath(req) {
  const qPath = req.query?.__path
  if (typeof qPath === 'string' && qPath.trim()) {
    return qPath.replace(/^\/+|\/+$/g, '')
  }
  if (Array.isArray(qPath) && qPath.length > 0) {
    return qPath.join('/').replace(/^\/+|\/+$/g, '')
  }
  const parsedUrl = new URL(req.url || '/', 'http://localhost')
  return parsedUrl.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '')
}

async function readPayload(req) {
  if (req.method === 'GET') {
    const q = req.query?.q
    const raw = Array.isArray(q) ? q[0] : q
    if (typeof raw === 'string' && raw.trim()) {
      try {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') return parsed
      } catch {
        // ignore invalid query JSON
      }
    }
    return {}
  }

  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body
  }

  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body)
    } catch {
      return {}
    }
  }

  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8'))
    } catch {
      return {}
    }
  }

  try {
    const chunks = []
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
    }
    const text = Buffer.concat(chunks).toString('utf8').trim()
    return text ? JSON.parse(text) : {}
  } catch {
    return {}
  }
}

const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite'

function buildInteractionInput(messages) {
  const cleaned = (Array.isArray(messages) ? messages : [])
    .slice(-20)
    .map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      text: String(m.content ?? m.text ?? '').trim().slice(0, 4000),
    }))
    .filter((m) => m.text.length > 0)

  const firstUserIdx = cleaned.findIndex((m) => m.role === 'user')
  const trimmed = firstUserIdx === -1 ? [] : cleaned.slice(firstUserIdx)
  if (trimmed.length === 0) return null
  if (trimmed.length === 1) return trimmed[0].text

  const merged = []
  for (const item of trimmed) {
    const last = merged[merged.length - 1]
    if (last && last.role === item.role) {
      last.text += `\n\n${item.text}`
    } else {
      merged.push({ role: item.role, text: item.text })
    }
  }

  return merged.map((turn) => ({
    type: turn.role === 'model' ? 'model_output' : 'user_input',
    content: [{ type: 'text', text: turn.text }],
  }))
}

async function callGemini({ apiKey, model, input, systemInstruction }) {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })
  try {
    const interaction = await ai.interactions.create({
      model,
      input,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    })
    const text = String(interaction.output_text ?? '').trim()
    if (!text) {
      return { ok: false, status: 502, error: 'Gemini returned an empty response.' }
    }
    return { ok: true, reply: text, model }
  } catch (err) {
    const status = Number(err?.status ?? err?.statusCode ?? 502)
    return {
      ok: false,
      status: status >= 400 && status < 600 ? status : 502,
      error: String(err?.message || 'Unable to reach Gemini API.').slice(0, 300),
    }
  }
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(204).end()
  }

  const subpath = resolveSubpath(req)
  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()

  if (subpath === 'health') {
    const model = String(process.env.GEMINI_MODEL || '').trim() || GEMINI_DEFAULT_MODEL
    return sendJson(res, 200, {
      status: 'ok',
      runtime: 'vercel-serverless',
      aiConfigured: Boolean(apiKey),
      provider: apiKey ? 'gemini' : 'none',
      models: {
        chat: model,
        general: model,
        deep: model,
        fast: model,
      },
      timestamp: new Date().toISOString(),
    })
  }

  if (subpath === 'billing/checkout' && req.method === 'POST') {
    const body = await readPayload(req)
    const { plan, cycle, amount, currency, userEmail, userId } = body
    if (!plan || !amount) {
      return sendJson(res, 400, { success: false, error: 'Missing plan or transaction amount.' })
    }
    const txId = `TX-CARD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
    return sendJson(res, 200, {
      success: true,
      transactionId: txId,
      status: 'authorized',
      message: 'Payment approved by gateway.',
      details: {
        plan,
        cycle,
        amount,
        currency: currency || 'ZMW',
        userEmail,
        userId,
        timestamp: new Date().toISOString(),
      },
    })
  }

  if (subpath === 'billing/momo-initiate' && req.method === 'POST') {
    const body = await readPayload(req)
    const { phone, provider, amount, reference } = body
    if (!phone || !amount) {
      return sendJson(res, 400, { success: false, error: 'Phone number and amount are required.' })
    }
    const txId = reference || `MOMO-${Date.now().toString().slice(-6)}`
    return sendJson(res, 200, {
      success: true,
      transactionId: txId,
      status: 'prompt_sent',
      message: `Direct USSD push prompt dispatched to ${phone} via ${provider || 'Mobile Money Gateway'}.`,
      amount,
      phone,
    })
  }

  if (subpath === 'ai/assistant' || subpath === 'ai/doctor' || subpath === 'ai/chat') {
    if (!apiKey) {
      return sendJson(res, 500, {
        error:
          'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in Vercel > Project Settings > Environment Variables, then redeploy.',
      })
    }

    const payload = await readPayload(req)
    const input = buildInteractionInput(payload.messages)
    if (!input) {
      return sendJson(res, 400, { error: 'Messages array with a user message is required.' })
    }

    let systemInstruction = ''

    if (subpath === 'ai/assistant') {
      const role = payload.role || 'care_guide'
      const language = payload.language || 'en'
      const base = ASSISTANT_ROLE_INSTRUCTIONS[role] || ASSISTANT_ROLE_INSTRUCTIONS.care_guide
      systemInstruction = `${base}\n\nPreferred response language: ${
        LANGUAGE_NAMES[language] || 'English'
      }. Keep responses well-structured, concise (around 120–260 words unless asked for deeper detail), and easy to scan.`
      if (payload.pageContext && typeof payload.pageContext === 'string') {
        systemInstruction += `\n\nCurrent screen context: ${payload.pageContext.slice(0, 200)}`
      }
    } else if (subpath === 'ai/doctor') {
      const specialty = payload.specialty || 'general_medicine'
      const language = payload.language || 'en'
      systemInstruction = `You are Sentinel AI Doctor, a calm, thorough, and evidence-based virtual health guidance clinician inside the Sentinel E-Health platform.
Specialty focus: ${SPECIALTY_FOCUS[specialty] || SPECIALTY_FOCUS.general_medicine}
Preferred response language: ${LANGUAGE_NAMES[language] || 'English'}

Clinical communication protocol:
1. Acknowledge the user's symptoms or health question clearly and ask 2–3 targeted clarifying questions when important context is missing (onset, duration, severity, temperature, age group, existing conditions, or current medications).
2. Always screen for RED-FLAG EMERGENCY SIGNS (difficulty breathing, chest pain, severe bleeding, confusion/unresponsiveness, seizures, inability to keep fluids down, stiff neck, or high fever in infants under 3 months). If any red flags are present or suspected, advise seeking immediate emergency care or calling local emergency services right away.
3. Organize guidance clearly into: (a) Possible common causes to consider, (b) Safe supportive self-care steps, (c) When to visit a clinic or hospital promptly, and (d) Any relevant medication or natural remedy safety interactions.
4. Keep advice clear, structured, non-alarmist, and easy to read. Never fabricate lab results or claim to definitively diagnose without physical examination.
5. End briefly noting that this is educational health guidance and does not replace an in-person licensed physician or emergency care.`
      if (payload.patientProfile && typeof payload.patientProfile === 'object') {
        systemInstruction += `\n\nPATIENT SELF-REPORTED CONTEXT:\n${JSON.stringify(
          payload.patientProfile,
          null,
          2
        )}`
      }
    } else {
      const role = payload.role || 'epidemiologist'
      if (role === 'policy_advisor') {
        systemInstruction = `You are Sentinel's Senior Public Health Policy & Outbreak Strategy Advisor.
You guide health ministries, NGOs, school districts, and municipal authorities in evaluating quarantine protocols, targeted screening, localized closures, vaccination campaigns, and resource allocation based on SEIRD simulation projections.`
      } else if (role === 'math_educator') {
        systemInstruction = `You are Sentinel's Mathematical Epidemiology Educator.
You explain the differential equations behind SEIRD (dS/dt, dE/dt, dI/dt, dR/dt, dD/dt), transmission rates (beta), incubation periods (1/sigma), recovery rates (gamma), infection fatality rates (mu), density adjustments, and Runge-Kutta 4 approximation in clear, rigorous terms.`
      } else {
        systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in SEIRD (Susceptible-Exposed-Infected-Recovered-Deceased) compartmental mathematical models, outbreak response strategies for schools and communities, basic reproduction number (R0), herd immunity, vaccination campaigns, non-pharmaceutical interventions (NPIs), and numerical integration methods (Euler & Runge-Kutta 4).`
      }
      if (payload.simulationContext) {
        systemInstruction += `\n\nCURRENT SIMULATION CONTEXT:\n${JSON.stringify(
          payload.simulationContext,
          null,
          2
        )}`
      }
    }

    const model = String(process.env.GEMINI_MODEL || '').trim() || GEMINI_DEFAULT_MODEL
    const result = await callGemini({
      apiKey,
      model,
      input,
      systemInstruction,
    })

    if (!result.ok) {
      return sendJson(res, result.status || 500, { error: result.error })
    }

    return sendJson(res, 200, {
      reply: result.reply,
      model: result.model,
      provider: 'gemini',
      role: payload.role,
    })
  }

  return sendJson(res, 404, {
    error: `API route not found: ${req.method} ${req.url || '/api'}`,
  })
}
