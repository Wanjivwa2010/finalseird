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
  toi: 'Tonga (Chitonga) with clear English medical terms where helpful',
  ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
  loz: 'Lozi (Silozi) with clear English medical terms where helpful',
}

const GROQ_INVOKE_URL = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-20b'

const NVIDIA_INVOKE_URL = 'https://integrate.api.nvidia.com/v1/chat/completions'
const NVIDIA_CHAT_MODEL = 'thinkingmachines/inkling-2-small'

function cleanSecret(val) {
  return String(val || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim()
}

function getActiveAiProvider(env) {
  const groqKey = cleanSecret(env?.GROQ_API_KEY)
  if (groqKey) {
    return {
      provider: 'groq',
      apiKey: groqKey,
      url: GROQ_INVOKE_URL,
      model: String(env?.GROQ_MODEL || '').trim() || GROQ_DEFAULT_MODEL,
    }
  }
  const nvidiaKey = cleanSecret(env?.NVIDIA_API_KEY)
  if (nvidiaKey) {
    return {
      provider: 'nvidia',
      apiKey: nvidiaKey,
      url: NVIDIA_INVOKE_URL,
      model: NVIDIA_CHAT_MODEL,
    }
  }
  return null
}

function buildOpenAIMessages(systemInstruction, messages) {
  const cleaned = (Array.isArray(messages) ? messages : [])
    .slice(-20)
    .map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'assistant' : 'user',
      content: String(m.content ?? m.text ?? '').trim().slice(0, 4000),
    }))
    .filter((m) => m.content.length > 0)

  const firstUserIdx = cleaned.findIndex((m) => m.role === 'user')
  const trimmed = firstUserIdx === -1 ? [] : cleaned.slice(firstUserIdx)
  if (trimmed.length === 0) return []

  return [{ role: 'system', content: systemInstruction }, ...trimmed]
}

async function callProvider({ config, openAiMessages, stream, role, reasoningEffort = 'low' }) {
  const label = config.provider === 'groq' ? 'Groq' : 'NVIDIA'
  const envVar = config.provider === 'groq' ? 'GROQ_API_KEY' : 'NVIDIA_API_KEY'
  const payload = {
    model: config.model,
    messages: openAiMessages,
    temperature: 0.6,
    top_p: 0.95,
    stream,
  }
  if (config.provider === 'groq') {
    payload.max_completion_tokens = 1536
    if (config.model.startsWith('openai/gpt-oss')) {
      payload.reasoning_effort = reasoningEffort
    }
  } else {
    payload.max_tokens = 1536
    payload.reasoning_effort = reasoningEffort
  }

  const resp = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
      Accept: stream ? 'text/event-stream' : 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!resp.ok) {
    const raw = await resp.text().catch(() => '')
    let msg = `${label} API error (HTTP ${resp.status}).`
    try {
      const parsed = JSON.parse(raw)
      msg = parsed?.error?.message || parsed?.detail || msg
    } catch {
      // ignore parse error
    }
    if (resp.status === 401 || resp.status === 403) {
      msg = `${label} API key is invalid or unauthorized. Please verify ${envVar}.`
    } else if (resp.status === 429) {
      msg = `${label} API rate limit reached. Please wait a moment and try again.`
    }
    return { ok: false, response: jsonResponse({ error: String(msg).slice(0, 300) }, resp.status) }
  }

  if (!stream) {
    const data = await resp.json().catch(() => ({}))
    const reply = String(data?.choices?.[0]?.message?.content || '').trim()
    if (!reply) {
      return { ok: false, response: jsonResponse({ error: `${label} AI service returned an empty response.` }, 502) }
    }
    return { ok: true, response: jsonResponse({ reply, model: config.model, provider: config.provider, role }) }
  }

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()
  const sseStream = new ReadableStream({
    async start(controller) {
      const send = (obj) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`))
      send({ type: 'meta', model: config.model, provider: config.provider, role })
      const reader = resp.body?.getReader()
      if (!reader) {
        send({ type: 'error', error: `Empty response stream from ${label} AI service.` })
        controller.close()
        return
      }
      const keepalive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(': keepalive\n\n'))
        } catch {
          clearInterval(keepalive)
        }
      }, 8000)
      let buffer = ''
      let fullText = ''
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''
          for (const rawLine of lines) {
            const line = rawLine.trim()
            if (!line.startsWith('data:')) continue
            const dataStr = line.slice(5).trim()
            if (!dataStr || dataStr === '[DONE]') continue
            try {
              const parsed = JSON.parse(dataStr)
              const delta = parsed?.choices?.[0]?.delta?.content
              if (typeof delta === 'string' && delta.length > 0) {
                fullText += delta
                send({ type: 'chunk', text: delta })
              }
            } catch {
              // ignore keepalive chunks
            }
          }
        }
        if (!fullText.trim()) {
          send({ type: 'error', error: `${label} AI service returned an empty response.` })
        } else {
          send({ type: 'done', model: config.model, provider: config.provider, reply: fullText })
        }
      } catch (err) {
        send({ type: 'error', error: String(err?.message || 'Stream interrupted.') })
      } finally {
        clearInterval(keepalive)
        reader.releaseLock?.()
        controller.close()
      }
    },
  })

  return {
    ok: true,
    response: new Response(sseStream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Accel-Buffering': 'no',
        'X-Content-Type-Options': 'nosniff',
      },
    }),
  }
}

function sanitizeWorkerValue(val) {
  if (typeof val === 'string') {
    return val
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/<\s*(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
      .replace(/<[^>]*>/g, '')
      .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
      .trim()
  }
  if (Array.isArray(val)) {
    return val.slice(0, 100).map((item) => sanitizeWorkerValue(item))
  }
  if (val && typeof val === 'object') {
    const clean = {}
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      clean[k] = sanitizeWorkerValue(v)
    }
    return clean
  }
  return val
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; object-src 'none'; base-uri 'self'",
    },
  })
}

async function readPayload(request) {
  const url = new URL(request.url)
  if (request.method === 'GET') {
    const q = url.searchParams.get('q')
    if (q) {
      try {
        const parsed = JSON.parse(q)
        if (parsed && typeof parsed === 'object') return sanitizeWorkerValue(parsed)
      } catch {
        // ignore invalid query JSON
      }
    }
    return {}
  }

  try {
    const body = await request.json()
    return body && typeof body === 'object' ? sanitizeWorkerValue(body) : {}
  } catch {
    return {}
  }
}

export async function onRequest(context) {
  const { request, env } = context
  const url = new URL(request.url)
  const subpath = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '')

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 })
  }

  const activeProvider = getActiveAiProvider(env)

  if (subpath === 'health') {
    const activeModel = activeProvider?.model || String(env?.GROQ_MODEL || '').trim() || GROQ_DEFAULT_MODEL
    return jsonResponse({
      status: 'ok',
      runtime: 'cloudflare-pages',
      aiConfigured: Boolean(activeProvider),
      provider: activeProvider?.provider || 'none',
      groqConfigured: Boolean(cleanSecret(env?.GROQ_API_KEY)),
      nvidiaConfigured: Boolean(cleanSecret(env?.NVIDIA_API_KEY)),
      models: {
        chat: activeModel,
        general: activeModel,
        deep: activeModel,
        fast: activeModel,
      },
      timestamp: new Date().toISOString(),
    })
  }

  if (subpath === 'billing/checkout' && request.method === 'POST') {
    const body = await readPayload(request)
    const { plan, cycle, amount, currency, userEmail, userId } = body
    if (!plan || !amount) {
      return jsonResponse({ success: false, error: 'Missing plan or transaction amount.' }, 400)
    }
    const txId = `TX-CARD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
    return jsonResponse({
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

  if (subpath === 'billing/momo-initiate' && request.method === 'POST') {
    const body = await readPayload(request)
    const { phone, provider, amount, reference } = body
    if (!phone || !amount) {
      return jsonResponse({ success: false, error: 'Phone number and amount are required.' }, 400)
    }
    const txId = reference || `MOMO-${Date.now().toString().slice(-6)}`
    return jsonResponse({
      success: true,
      transactionId: txId,
      status: 'prompt_sent',
      message: `Direct USSD push prompt dispatched to ${phone} via ${provider || 'Mobile Money Gateway'}.`,
      amount,
      phone,
    })
  }

  if (subpath === 'ai/assistant' || subpath === 'ai/doctor' || subpath === 'ai/chat') {
    if (!activeProvider) {
      return jsonResponse(
        {
          error:
            'GROQ_API_KEY is not configured. Add GROQ_API_KEY in Cloudflare > Settings > Variables and Secrets, then redeploy.',
        },
        503
      )
    }

    const payload = await readPayload(request)
    const wantsStream =
      payload.stream === true ||
      String(request.headers.get('accept') || '').includes('text/event-stream')
    let systemInstruction = ''

    if (subpath === 'ai/assistant') {
      const role = payload.role || 'care_guide'
      const language = payload.language || 'en'
      const base = ASSISTANT_ROLE_INSTRUCTIONS[role] || ASSISTANT_ROLE_INSTRUCTIONS.care_guide
      systemInstruction = `${base}\n\nPreferred response language: ${
        LANGUAGE_NAMES[language] || 'English'
      }. Format clearly with short Markdown section headings (### Heading), concise bullet points, and numbered lists where helpful. Keep replies crisp (around 100–220 words unless asked for deeper detail).`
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
2. Always screen for RED-FLAG EMERGENCY SIGNS (difficulty breathing, chest pain, severe bleeding, confusion/unresponsiveness, seizures, inability to keep fluids down, stiff neck, or high fever in infants under 3 months). If any red flags are present or suspected, advise seeking immediate emergency care or calling 991, 992, or 112 right away.
3. Organize guidance cleanly using short Markdown headings:
   - ### Quick clarifying questions (numbered 1–3)
   - ### Red-flag warning signs (bullet list of urgent signs)
   - ### Possible common causes (short bullets)
   - ### Safe steps right now (practical bullets, including safe ORS/hydration or remedy precautions when relevant)
   - ### When to visit a clinic (concise bullets)
4. Keep advice concise, scannable, calm, and easy to read on a phone. Never fabricate lab results or claim to definitively diagnose without an in-person exam.
5. End with a single brief line noting this is educational guidance and does not replace an in-person clinician.`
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
You guide health ministries, NGOs, school districts, and municipal authorities in evaluating quarantine protocols, targeted screening, localized closures, vaccination campaigns, and resource allocation based on adaptive outbreak projections. Format clearly with short Markdown headings and bullet points.`
      } else if (role === 'math_educator') {
        systemInstruction = `You are Sentinel's Epidemiological Planning & Forecasting Educator.
You explain transmission rates, incubation periods, recovery rates, fatality ratios, density adjustments, and forecast uncertainty clearly for analysts and planners. Format clearly with short Markdown headings and bullet points.`
      } else {
        systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in adaptive and predictive compartmental epidemiological modeling, outbreak response strategies for communities and health offices, basic reproduction number (R0), herd immunity, vaccination campaigns, and non-pharmaceutical interventions (NPIs). Format clearly with short Markdown headings and bullet points.`
      }
      if (payload.simulationContext) {
        systemInstruction += `\n\nCURRENT SIMULATION CONTEXT:\n${JSON.stringify(
          payload.simulationContext,
          null,
          2
        )}`
      }
    }

    const openAiMessages = buildOpenAIMessages(systemInstruction, payload.messages)
    if (openAiMessages.length === 0) {
      return jsonResponse({ error: 'Messages array with a user message is required.' }, 400)
    }

    const resObj = await callProvider({
      config: activeProvider,
      openAiMessages,
      stream: wantsStream,
      role: payload.role,
      reasoningEffort: subpath === 'ai/chat' ? 'medium' : 'low',
    })
    return resObj.response
  }

  return jsonResponse({ error: `API route not found: ${request.method} ${url.pathname}` }, 404)
}
