import express from 'express'
import path from 'path'
import { GoogleGenAI, ThinkingLevel } from '@google/genai'

type ChatMessageInput = {
  role?: string
  content?: string
  text?: string
}

function resolveModelConfig(modelType = 'general') {
  switch (modelType) {
    case 'fast':
      return {
        model: 'gemini-3.1-flash-lite',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      }
    case 'deep':
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.XHIGH },
      }
    case 'complex':
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      }
    case 'general':
    default:
      return {
        model: 'gemini-4-hydrogen',
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      }
  }
}

function buildNormalizedHistoryAndLatest(messages: ChatMessageInput[]) {
  const cleaned = messages
    .map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      text: String(m.content ?? m.text ?? '').trim(),
    }))
    .filter((m) => m.text.length > 0)

  if (cleaned.length === 0) {
    return { history: [], latestMessage: '' }
  }

  let lastUserIdx = -1
  for (let i = cleaned.length - 1; i >= 0; i--) {
    if (cleaned[i].role === 'user') {
      lastUserIdx = i
      break
    }
  }

  if (lastUserIdx === -1) {
    return { history: [], latestMessage: cleaned[cleaned.length - 1].text }
  }

  const latestMessage = cleaned[lastUserIdx].text
  const prior = cleaned.slice(0, lastUserIdx)

  // Gemini multi-turn history must begin with a user turn
  const firstUserIdx = prior.findIndex((m) => m.role === 'user')
  const trimmedPrior = firstUserIdx === -1 ? [] : prior.slice(firstUserIdx)

  const history = trimmedPrior.map((m) => ({
    role: m.role as 'user' | 'model',
    parts: [{ text: m.text }],
  }))

  return { history, latestMessage }
}

function formatGeminiError(error: any): { status: number; message: string } {
  const rawMessage = String(error?.message || 'Unable to reach AI service.')
  const statusCode = Number(error?.status || error?.code || 0)

  if (
    statusCode === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    statusCode === 400 && rawMessage.includes('API_KEY') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return {
      status: statusCode === 403 ? 403 : 400,
      message:
        'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    }
  }

  if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API quota exceeded. Please wait briefly or check your key tier in Settings > Secrets.',
    }
  }

  if (statusCode === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 404,
      message:
        'Requested Gemini model was not found. Switching to Standard (gemini-4-hydrogen) or Fast (gemini-3.1-flash-lite) is recommended.',
    }
  }

  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: rawMessage,
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err: any) {
      lastErr = err
      const code = Number(err?.status || err?.code || 0)
      const msg = String(err?.message || '')
      const isNonRetryable =
        code === 400 ||
        code === 401 ||
        code === 403 ||
        code === 404 ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED')
      if (isNonRetryable || attempt === maxAttempts) {
        throw err
      }
      await new Promise((resolve) => setTimeout(resolve, 350 * attempt))
    }
  }
  throw lastErr
}

const ASSISTANT_ROLE_INSTRUCTIONS: Record<string, string> = {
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

async function startServer() {
  const app = express()
  const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000

  app.use(express.json({ limit: '1mb' }))

  // Lazy initialize Gemini client
  let genAI: GoogleGenAI | null = null
  let cachedApiKey = ''
  function getConfiguredApiKey() {
    return (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  }

  function getGenAI() {
    const apiKey = getConfiguredApiKey()
    if (!apiKey) {
      return null
    }
    if (!genAI || cachedApiKey !== apiKey) {
      cachedApiKey = apiKey
      genAI = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      })
    }
    return genAI
  }

  function sanitizeServerValue(val: unknown): unknown {
    if (typeof val === 'string') {
      return val
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
        .replace(/<\s*(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
        .replace(/<[^>]*>/g, '')
        .replace(/\b(?:javascript|vbscript)\s*:/gi, '')
        .trim()
    }
    if (Array.isArray(val)) {
      return val.slice(0, 100).map((item) => sanitizeServerValue(item))
    }
    if (val && typeof val === 'object') {
      const clean: Record<string, unknown> = {}
      for (const [k, v] of Object.entries(val)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
        clean[k] = sanitizeServerValue(v)
      }
      return clean
    }
    return val
  }

  function parseRequestPayload(req: express.Request): Record<string, any> {
    if (req.method === 'GET' && typeof req.query?.q === 'string' && req.query.q.trim()) {
      try {
        const parsed = JSON.parse(req.query.q)
        if (parsed && typeof parsed === 'object') {
          return sanitizeServerValue(parsed) as Record<string, any>
        }
      } catch {
        // ignore invalid JSON in query
      }
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    return sanitizeServerValue(body) as Record<string, any>
  }

  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
    next()
  })

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
    res.setHeader('Content-Security-Policy', "default-src 'none'; object-src 'none'; base-uri 'self'")
    next()
  })

  // Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(getConfiguredApiKey()),
      models: {
        general: 'gemini-4-hydrogen',
        deep: 'gemini-4-hydrogen',
        fast: 'gemini-3.1-flash-lite',
      },
      timestamp: new Date().toISOString(),
    })
  })

  // General Multi-Turn Sentinel Gemini Chatbot Endpoint (supports SSE streaming & JSON, POST & GET)
  const handleAssistantRequest = async (req: express.Request, res: express.Response) => {
    const payload = parseRequestPayload(req)
    const wantsStream =
      payload?.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream')

    try {
      const {
        messages,
        role = 'care_guide',
        modelType = 'fast',
        pageContext = '',
        language = 'en',
      } = payload

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' })
      }

      const ai = getGenAI()
      if (!ai) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets and restart the server.',
        })
      }

      const { model, thinkingConfig } = resolveModelConfig(modelType)
      const baseInstruction =
        ASSISTANT_ROLE_INSTRUCTIONS[role] || ASSISTANT_ROLE_INSTRUCTIONS.care_guide

      const languageNames: Record<string, string> = {
        en: 'English',
        bem: 'Bemba (Icibemba) with clear English medical terms where helpful',
        nya: 'Nyanja (Chinyanja) with clear English medical terms where helpful',
        ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
      }

      let systemInstruction = `${baseInstruction}\n\nPreferred response language: ${
        languageNames[language] || 'English'
      }. Keep responses well-structured, concise (around 120–260 words unless asked for deeper detail), and easy to scan.`

      if (pageContext && typeof pageContext === 'string') {
        systemInstruction += `\n\nCurrent screen context: ${pageContext.slice(0, 200)}`
      }

      const { history, latestMessage } = buildNormalizedHistoryAndLatest(messages)
      if (!latestMessage) {
        return res.status(400).json({ error: 'A non-empty user message is required.' })
      }

      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction,
          thinkingConfig,
        },
      })

      if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache, no-transform')
        res.setHeader('Connection', 'keep-alive')
        res.flushHeaders?.()

        res.write(`data: ${JSON.stringify({ type: 'meta', model, role })}\n\n`)

        let fullText = ''
        const stream = await withRetry(() =>
          chat.sendMessageStream({ message: latestMessage })
        )

        for await (const chunk of stream) {
          const delta = chunk?.text || ''
          if (delta) {
            fullText += delta
            res.write(`data: ${JSON.stringify({ type: 'chunk', text: delta })}\n\n`)
          }
        }

        if (!fullText) {
          res.write(
            `data: ${JSON.stringify({
              type: 'error',
              error: 'Gemini returned an empty response.',
            })}\n\n`
          )
        } else {
          res.write(`data: ${JSON.stringify({ type: 'done', model, reply: fullText })}\n\n`)
        }
        res.end()
        return
      }

      const response = await withRetry(() => chat.sendMessage({ message: latestMessage }))
      if (!response?.text) {
        return res.status(500).json({ error: 'Gemini returned an empty response.' })
      }

      res.json({ reply: response.text, model, role })
    } catch (error: any) {
      console.error('Gemini Assistant Error:', error)
      const { status, message } = formatGeminiError(error)
      if (wantsStream && res.headersSent) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`)
        res.end()
        return
      }
      res.status(status).json({ error: message })
    }
  }
  app.post('/api/ai/assistant', handleAssistantRequest)
  app.get('/api/ai/assistant', handleAssistantRequest)

  // Gemini AI Chat Endpoint (Epidemiology & SEIRD Assistant for Institutional Admins)
  const handleChatRequest = async (req: express.Request, res: express.Response) => {
    try {
      const {
        messages,
        role = 'epidemiologist',
        modelType = 'fast',
        simulationContext,
      } = parseRequestPayload(req)

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required' })
      }

      const ai = getGenAI()
      if (!ai) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets and restart the server.',
        })
      }

      const { model, thinkingConfig } = resolveModelConfig(modelType)

      let systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in SEIRD (Susceptible-Exposed-Infected-Recovered-Deceased) compartmental mathematical models, outbreak response strategies for schools and communities, basic reproduction number (R0), herd immunity, vaccination campaigns, non-pharmaceutical interventions (NPIs), and numerical integration methods (Euler & Runge-Kutta 4).

Your tone is professional, insightful, scientifically rigorous, yet accessible to public health officers, NGOs, and researchers. Provide structured analyses, actionable recommendations, and clear mathematical explanations when requested.`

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

      const { history, latestMessage } = buildNormalizedHistoryAndLatest(messages)
      if (!latestMessage) {
        return res.status(400).json({ error: 'A non-empty user message is required.' })
      }

      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction,
          thinkingConfig,
        },
      })

      const response = await withRetry(() => chat.sendMessage({ message: latestMessage }))

      if (!response?.text) {
        return res.status(500).json({ error: 'Gemini returned an empty response.' })
      }

      res.json({ reply: response.text, model })
    } catch (error: any) {
      console.error('Gemini Chat Error:', error)
      const { status, message } = formatGeminiError(error)
      res.status(status).json({ error: message })
    }
  }
  app.post('/api/ai/chat', handleChatRequest)
  app.get('/api/ai/chat', handleChatRequest)

  // Gemini AI Doctor Endpoint (E-Health Consultation for Individuals & All Users)
  const handleDoctorRequest = async (req: express.Request, res: express.Response) => {
    try {
      const {
        messages,
        specialty = 'general_medicine',
        patientProfile,
        modelType = 'fast',
        language = 'en',
      } = parseRequestPayload(req)

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required' })
      }

      const ai = getGenAI()
      if (!ai) {
        return res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets and restart the server.',
        })
      }

      const { model, thinkingConfig } = resolveModelConfig(modelType)

      const specialtyFocus: Record<string, string> = {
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

      const languageNames: Record<string, string> = {
        en: 'English',
        bem: 'Bemba (Icibemba) with clear English medical terms where helpful',
        nya: 'Nyanja (Chinyanja) with clear English medical terms where helpful',
        ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
      }

      let systemInstruction = `You are Sentinel AI Doctor, a calm, thorough, and evidence-based virtual health guidance clinician inside the Sentinel E-Health platform.
Specialty focus: ${specialtyFocus[specialty] || specialtyFocus.general_medicine}
Preferred response language: ${languageNames[language] || 'English'}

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

      const { history, latestMessage } = buildNormalizedHistoryAndLatest(messages)
      if (!latestMessage) {
        return res.status(400).json({ error: 'A non-empty user message is required.' })
      }

      const chat = ai.chats.create({
        model,
        history,
        config: {
          systemInstruction,
          thinkingConfig,
        },
      })

      const response = await withRetry(() => chat.sendMessage({ message: latestMessage }))

      if (!response?.text) {
        return res.status(500).json({ error: 'AI Doctor returned an empty response.' })
      }

      res.json({ reply: response.text, model })
    } catch (error: any) {
      console.error('AI Doctor Error:', error)
      const { status, message } = formatGeminiError(error)
      res.status(status).json({ error: message })
    }
  }
  app.post('/api/ai/doctor', handleDoctorRequest)
  app.get('/api/ai/doctor', handleDoctorRequest)

  // Payment Gateway Checkout API Simulation / Webhook Handler
  app.post('/api/billing/checkout', express.json({ limit: '64kb' }), (req, res) => {
    try {
      const { plan, cycle, amount, currency, userEmail, userId } = parseRequestPayload(req)
      if (!plan || !amount) {
        return res.status(400).json({ success: false, error: 'Missing plan or transaction amount.' })
      }

      const txId = `TX-CARD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`
      res.json({
        success: true,
        transactionId: txId,
        status: 'authorized',
        message: 'Payment approved by gateway.',
        details: {
          plan: String(plan).slice(0, 60),
          cycle: String(cycle || 'annual').slice(0, 30),
          amount: String(amount).slice(0, 30),
          currency: String(currency || 'ZMW').slice(0, 10),
          userEmail: String(userEmail || '').slice(0, 160),
          userId: String(userId || '').slice(0, 128),
          timestamp: new Date().toISOString(),
        },
      })
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'Payment processor exception.' })
    }
  })

  // Mobile Money Direct Push Prompt API (MTN / Airtel Zambia)
  app.post('/api/billing/momo-initiate', express.json({ limit: '64kb' }), (req, res) => {
    try {
      const { phone, provider, amount, reference } = parseRequestPayload(req)
      if (!phone || !amount) {
        return res.status(400).json({ success: false, error: 'Phone number and amount are required.' })
      }

      const cleanPhone = String(phone).slice(0, 30)
      const cleanProvider = String(provider || 'Mobile Money Gateway').slice(0, 40)
      const txId = String(reference || `MOMO-${Date.now().toString().slice(-6)}`).slice(0, 60)
      res.json({
        success: true,
        transactionId: txId,
        status: 'prompt_sent',
        message: `Direct USSD push prompt dispatched to ${cleanPhone} via ${cleanProvider}.`,
        amount: String(amount).slice(0, 30),
        phone: cleanPhone,
      })
    } catch (err: any) {
      res.status(500).json({ success: false, error: err?.message || 'MoMo gateway timeout.' })
    }
  })

  // Serve public static assets directly (including aistudio images)
  const publicPath = path.join(process.cwd(), 'public')
  app.use(express.static(publicPath))
  app.use('/assets/aistudio', express.static(path.join(publicPath, 'assets/aistudio')))

  // Ensure unmatched /api/* routes always return JSON instead of SPA HTML
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` })
  })

  // Vite middleware in dev or static files in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else {
    const distPath = path.join(process.cwd(), 'dist')
    app.use(express.static(distPath))
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'))
    })
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sentinel Server running on http://0.0.0.0:${PORT}`)
  })
}

startServer().catch((err) => {
  console.error('Failed to start server:', err)
})
