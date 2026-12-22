import express from 'express'
import fs from 'fs'
import path from 'path'
import { GoogleGenAI } from '@google/genai'
import { buildRobotsTxt, buildSitemapXml, injectSeoIntoHtml } from './src/lib/seoRoutes.js'

type ChatMessageInput = {
  role?: string
  content?: string
  text?: string
}

type InteractionTextStep =
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> }

type ThinkingLevel = 'minimal' | 'low' | 'medium' | 'high' | 'xhigh'

const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite'

let cachedGeminiClient: { key: string; client: GoogleGenAI } | null = null

function cleanSecret(raw?: string) {
  return String(raw || '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim()
}

function getConfiguredGeminiApiKey() {
  return cleanSecret(process.env.GEMINI_API_KEY)
}

function getConfiguredGeminiModel() {
  return String(process.env.GEMINI_MODEL || '').trim() || GEMINI_DEFAULT_MODEL
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = getConfiguredGeminiApiKey()
  if (!apiKey) return null
  if (cachedGeminiClient && cachedGeminiClient.key === apiKey) {
    return cachedGeminiClient.client
  }
  const client = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  })
  cachedGeminiClient = { key: apiKey, client }
  return client
}

function getAllowedCorsOrigins(): Set<string> {
  const origins = new Set<string>()
  const rawList = [process.env.CORS_ORIGINS, process.env.FRONTEND_URL]
    .filter(Boolean)
    .join(',')

  for (const item of rawList.split(',')) {
    const trimmed = item.trim().replace(/\/+$/, '')
    if (!trimmed) continue
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        origins.add(parsed.origin)
      }
    } catch {
      // ignore malformed origin entries
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    origins.add('http://localhost:3000')
    origins.add('http://localhost:5173')
    origins.add('http://127.0.0.1:3000')
    origins.add('http://127.0.0.1:5173')
  }

  return origins
}

function isOriginAllowed(origin: string, allowedOrigins: Set<string>): boolean {
  const normalized = origin.trim().replace(/\/+$/, '')
  if (allowedOrigins.has(normalized)) return true
  if (
    process.env.ALLOW_VERCEL_PREVIEWS === 'true' &&
    /^https:\/\/[a-z0-9-]+(?:-[a-z0-9-]+)*\.vercel\.app$/i.test(normalized)
  ) {
    return true
  }
  return false
}

function buildInteractionInput(messages: ChatMessageInput[]): string | InteractionTextStep[] | null {
  const cleaned = messages
    .slice(-20)
    .map((m) => ({
      role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
      text: String(m.content ?? m.text ?? '').trim().slice(0, 4000),
    }))
    .filter((m) => m.text.length > 0)

  const firstUserIdx = cleaned.findIndex((m) => m.role === 'user')
  const trimmed = firstUserIdx === -1 ? [] : cleaned.slice(firstUserIdx)
  if (trimmed.length === 0) return null

  if (trimmed.length === 1) {
    return trimmed[0].text
  }

  // Merge consecutive messages from the same role for clean turn alternation
  const merged: Array<{ role: 'user' | 'model'; text: string }> = []
  for (const item of trimmed) {
    const last = merged[merged.length - 1]
    if (last && last.role === item.role) {
      last.text += `\n\n${item.text}`
    } else {
      merged.push({ role: item.role as 'user' | 'model', text: item.text })
    }
  }

  return merged.map((turn): InteractionTextStep => ({
    type: turn.role === 'model' ? 'model_output' : 'user_input',
    content: [{ type: 'text', text: turn.text }],
  }))
}

function formatGeminiError(error: any): { status: number; message: string } {
  const rawStatus = Number(error?.status ?? error?.statusCode ?? error?.code)
  const rawMsg = String(error?.message || 'Unable to reach Gemini AI service.')
  const upper = rawMsg.toUpperCase()

  if (
    rawStatus === 401 ||
    rawStatus === 403 ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED')
  ) {
    return {
      status: rawStatus === 401 ? 401 : 403,
      message:
        'Gemini API key is invalid or unauthorized. Please check GEMINI_API_KEY in Settings > Secrets or your Render environment variables.',
    }
  }

  if (rawStatus === 429 || upper.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached. Please wait a moment and try again, or verify your billing tier in Settings > Secrets.',
    }
  }

  if (rawStatus === 404 || upper.includes('NOT_FOUND')) {
    return {
      status: 404,
      message:
        `Configured Gemini model (${getConfiguredGeminiModel()}) was not found. Verify GEMINI_MODEL on the server.`,
    }
  }

  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502
  if (status >= 500) {
    console.warn(`Gemini upstream error (${status}):`, rawMsg.slice(0, 300))
    return { status, message: 'AI service is temporarily unavailable. Please try again shortly.' }
  }
  return { status, message: 'Unable to process this request. Please review your input and try again.' }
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
  const allowedCorsOrigins = getAllowedCorsOrigins()

  app.set('trust proxy', 1)
  app.disable('x-powered-by')
  app.use(express.json({ limit: '1mb' }))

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

  const rateBuckets = new Map<string, number[]>()
  function createRateLimiter(maxRequests: number, windowMs: number) {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const ip = String(req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64)
      const bucketKey = `${req.baseUrl}${req.path}:${ip}`
      const now = Date.now()
      const cutoff = now - windowMs
      const timestamps = (rateBuckets.get(bucketKey) || []).filter((t) => t > cutoff)
      if (timestamps.length >= maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000))
        res.setHeader('Retry-After', String(retryAfterSec))
        return res.status(429).json({
          error: 'Too many requests. Please wait a moment before trying again.',
        })
      }
      timestamps.push(now)
      rateBuckets.set(bucketKey, timestamps)
      if (rateBuckets.size > 5000) {
        for (const [k, list] of rateBuckets.entries()) {
          if (list.length === 0 || list[list.length - 1] <= cutoff) {
            rateBuckets.delete(k)
          }
        }
      }
      next()
    }
  }

  const aiRateLimit = createRateLimiter(25, 60_000)
  const billingRateLimit = createRateLimiter(10, 60_000)

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
    res.setHeader('X-DNS-Prefetch-Control', 'off')
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none')
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    }
    next()
  })

  // Strict allowlist CORS for Vercel frontend -> Render backend requests
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate')
    res.setHeader('Content-Security-Policy', "default-src 'none'; object-src 'none'; base-uri 'self'")

    const origin = typeof req.headers.origin === 'string' ? req.headers.origin : ''
    if (origin) {
      res.setHeader('Vary', 'Origin')
      if (isOriginAllowed(origin, allowedCorsOrigins)) {
        res.setHeader('Access-Control-Allow-Origin', origin)
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization')
        res.setHeader('Access-Control-Max-Age', '86400')
      } else if (req.method === 'OPTIONS') {
        return res.status(403).json({ error: 'Origin not allowed by CORS policy.' })
      }
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end()
    }

    next()
  })

  // Health endpoint (used by Render health check & monitoring)
  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(getConfiguredGeminiApiKey())
    const activeModel = getConfiguredGeminiModel()
    res.json({
      status: 'ok',
      aiConfigured: geminiConfigured,
      provider: geminiConfigured ? 'gemini' : 'none',
      geminiConfigured,
      corsOriginsCount: allowedCorsOrigins.size,
      models: {
        chat: activeModel,
        general: activeModel,
        deep: activeModel,
        fast: activeModel,
      },
      timestamp: new Date().toISOString(),
    })
  })

  async function forwardToGemini({
    systemInstruction,
    messages,
    wantsStream,
    res,
    role,
    includeRoleInJson,
    thinkingLevel = 'low',
  }: {
    systemInstruction: string
    messages: ChatMessageInput[]
    wantsStream: boolean
    res: express.Response
    role?: string
    includeRoleInJson?: boolean
    thinkingLevel?: ThinkingLevel
  }) {
    const ai = getGeminiClient()
    if (!ai) {
      return res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Please add GEMINI_API_KEY in Settings > Secrets or your Render environment variables.',
      })
    }

    const input = buildInteractionInput(messages)
    if (!input) {
      return res.status(400).json({ error: 'A non-empty user message is required.' })
    }

    const model = getConfiguredGeminiModel()
    const generationConfig: { thinking_level?: ThinkingLevel } = {}
    if (model.startsWith('gemini-helium') || model.startsWith('gemini-4-') || model.startsWith('gemini-3')) {
      generationConfig.thinking_level = thinkingLevel
    }

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
      res.setHeader('Cache-Control', 'no-cache, no-transform')
      res.setHeader('Connection', 'keep-alive')
      res.setHeader('X-Accel-Buffering', 'no')
      res.flushHeaders?.()

      res.write(`data: ${JSON.stringify({ type: 'meta', model, provider: 'gemini', role })}\n\n`)

      let closed = false
      const keepalive = setInterval(() => {
        if (!closed && !res.writableEnded) {
          res.write(': keepalive\n\n')
        }
      }, 8000)

      res.on('close', () => {
        if (!res.writableEnded) {
          closed = true
        }
        clearInterval(keepalive)
      })

      let fullText = ''
      try {
        const stream = await ai.interactions.create({
          model,
          input,
          system_instruction: systemInstruction,
          ...(Object.keys(generationConfig).length > 0 ? { generation_config: generationConfig } : {}),
          store: false,
          stream: true,
        })

        for await (const event of stream) {
          if (closed || res.writableEnded) break
          if (
            event.event_type === 'step.delta' &&
            event.delta?.type === 'text' &&
            typeof event.delta.text === 'string' &&
            event.delta.text.length > 0
          ) {
            fullText += event.delta.text
            res.write(`data: ${JSON.stringify({ type: 'chunk', text: event.delta.text })}\n\n`)
          }
        }
      } catch (err: any) {
        const errInfo = formatGeminiError(err)
        console.warn(`Gemini stream error (${errInfo.status}):`, errInfo.message)
        if (!closed && !res.writableEnded) {
          res.write(`data: ${JSON.stringify({ type: 'error', error: errInfo.message })}\n\n`)
          res.end()
        }
        return
      } finally {
        clearInterval(keepalive)
      }

      if (closed || res.writableEnded) return

      if (!fullText.trim()) {
        res.write(
          `data: ${JSON.stringify({ type: 'error', error: 'Gemini AI returned an empty response.' })}\n\n`
        )
      } else {
        res.write(
          `data: ${JSON.stringify({ type: 'done', model, provider: 'gemini', reply: fullText })}\n\n`
        )
      }
      res.end()
      return
    }

    const interaction = await ai.interactions.create({
      model,
      input,
      system_instruction: systemInstruction,
      ...(Object.keys(generationConfig).length > 0 ? { generation_config: generationConfig } : {}),
      store: false,
    })

    const reply = String(interaction.output_text ?? '').trim()
    if (!reply) {
      return res.status(502).json({ error: 'Gemini AI returned an empty response.' })
    }

    return res.json(
      includeRoleInJson
        ? { reply, model, provider: 'gemini', role }
        : { reply, model, provider: 'gemini' }
    )
  }

  // General Multi-Turn Sentinel Chatbot Endpoint (Gemini Flash / gemini-helium)
  const handleAssistantRequest = async (req: express.Request, res: express.Response) => {
    const payload = parseRequestPayload(req)
    const wantsStream =
      payload?.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream')

    try {
      const {
        messages,
        role = 'care_guide',
        pageContext = '',
        language = 'en',
      } = payload

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required.' })
      }

      const baseInstruction =
        ASSISTANT_ROLE_INSTRUCTIONS[role] || ASSISTANT_ROLE_INSTRUCTIONS.care_guide

      const languageNames: Record<string, string> = {
        en: 'English',
        bem: 'Bemba (Icibemba) with clear English medical terms where helpful',
        nya: 'Nyanja (Chinyanja) with clear English medical terms where helpful',
        toi: 'Tonga (Chitonga) with clear English medical terms where helpful',
        ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
        loz: 'Lozi (Silozi) with clear English medical terms where helpful',
      }

      let systemInstruction = `${baseInstruction}\n\nPreferred response language: ${
        languageNames[language] || 'English'
      }. Format clearly with short Markdown section headings (### Heading), concise bullet points, and numbered lists where helpful. Keep replies crisp (around 100–220 words unless asked for deeper detail).`

      if (pageContext && typeof pageContext === 'string') {
        systemInstruction += `\n\nCurrent screen context: ${pageContext.slice(0, 200)}`
      }

      await forwardToGemini({
        systemInstruction,
        messages,
        wantsStream,
        res,
        role,
        includeRoleInJson: true,
        thinkingLevel: 'minimal',
      })
    } catch (error: any) {
      const errInfo = formatGeminiError(error)
      console.error('AI Assistant Error:', errInfo.message)
      if (wantsStream && res.headersSent && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: errInfo.message })}\n\n`)
        res.end()
        return
      }
      if (!res.headersSent) {
        res.status(errInfo.status).json({ error: errInfo.message })
      }
    }
  }
  app.post('/api/ai/assistant', aiRateLimit, handleAssistantRequest)

  // AI Chat Endpoint (Epidemiology & Forecasting Assistant for Institutional Users)
  const handleChatRequest = async (req: express.Request, res: express.Response) => {
    const payload = parseRequestPayload(req)
    const wantsStream =
      payload?.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream')
    try {
      const {
        messages,
        role = 'epidemiologist',
        simulationContext,
      } = payload

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required' })
      }

      let systemInstruction = `You are Sentinel's expert Epidemiology & Disease Modeling Assistant.
You specialize in adaptive and predictive compartmental epidemiological modeling, outbreak response strategies for communities and health offices, basic reproduction number (R0), herd immunity, vaccination campaigns, and non-pharmaceutical interventions (NPIs).

Your tone is professional, insightful, scientifically rigorous, yet accessible to public health officers, NGOs, and researchers. Format clearly with short Markdown section headings (### Heading) and concise bullet points.`

      if (role === 'policy_advisor') {
        systemInstruction = `You are Sentinel's Senior Public Health Policy & Outbreak Strategy Advisor.
You guide health ministries, NGOs, school districts, and municipal authorities in evaluating quarantine protocols, targeted screening, localized closures, vaccination campaigns, and resource allocation based on adaptive outbreak projections. Format clearly with short Markdown headings and bullet points.`
      } else if (role === 'math_educator') {
        systemInstruction = `You are Sentinel's Epidemiological Planning & Forecasting Educator.
You explain transmission rates, incubation periods, recovery rates, fatality ratios, density adjustments, and forecast uncertainty clearly for analysts and planners. Format clearly with short Markdown headings and bullet points.`
      }

      if (simulationContext && typeof simulationContext === 'object') {
        systemInstruction += `\n\nCURRENT SIMULATION CONTEXT:\n${JSON.stringify(
          simulationContext
        ).slice(0, 4000)}`
      }

      await forwardToGemini({
        systemInstruction,
        messages,
        wantsStream,
        res,
        role,
        includeRoleInJson: false,
        thinkingLevel: 'low',
      })
    } catch (error: any) {
      const errInfo = formatGeminiError(error)
      console.error('AI Chat Error:', errInfo.message)
      if (wantsStream && res.headersSent && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: errInfo.message })}\n\n`)
        res.end()
        return
      }
      if (!res.headersSent) {
        res.status(errInfo.status).json({ error: errInfo.message })
      }
    }
  }
  app.post('/api/ai/chat', aiRateLimit, handleChatRequest)

  // AI Doctor Endpoint (E-Health Consultation for Individuals & All Users)
  const handleDoctorRequest = async (req: express.Request, res: express.Response) => {
    const payload = parseRequestPayload(req)
    const wantsStream =
      payload?.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream')
    try {
      const {
        messages,
        specialty = 'general_medicine',
        patientProfile,
        language = 'en',
      } = payload

      if (!messages || !Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ error: 'Messages array is required' })
      }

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
        toi: 'Tonga (Chitonga) with clear English medical terms where helpful',
        ton: 'Tonga (Chitonga) with clear English medical terms where helpful',
        loz: 'Lozi (Silozi) with clear English medical terms where helpful',
      }

      let systemInstruction = `You are Sentinel AI Doctor, a calm, thorough, and evidence-based virtual health guidance clinician inside the Sentinel E-Health platform.
Specialty focus: ${specialtyFocus[specialty] || specialtyFocus.general_medicine}
Preferred response language: ${languageNames[language] || 'English'}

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

      if (patientProfile && typeof patientProfile === 'object') {
        systemInstruction += `\n\nPATIENT SELF-REPORTED CONTEXT:\n${JSON.stringify(
          patientProfile
        ).slice(0, 3000)}`
      }

      await forwardToGemini({
        systemInstruction,
        messages,
        wantsStream,
        res,
        role: specialty,
        includeRoleInJson: false,
        thinkingLevel: 'low',
      })
    } catch (error: any) {
      const errInfo = formatGeminiError(error)
      console.error('AI Doctor Error:', errInfo.message)
      if (wantsStream && res.headersSent && !res.writableEnded) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: errInfo.message })}\n\n`)
        res.end()
        return
      }
      if (!res.headersSent) {
        res.status(errInfo.status).json({ error: errInfo.message })
      }
    }
  }
  app.post('/api/ai/doctor', aiRateLimit, handleDoctorRequest)

  // Payment Gateway Checkout API Simulation / Webhook Handler
  app.post('/api/billing/checkout', billingRateLimit, express.json({ limit: '64kb' }), (req, res) => {
    try {
      const { plan, cycle, amount, currency, userEmail, userId } = parseRequestPayload(req)
      const numericAmount = Number(amount)
      if (!plan || !Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 1_000_000) {
        return res.status(400).json({ success: false, error: 'Valid plan and positive transaction amount are required.' })
      }
      const cleanEmail = String(userEmail || '').trim().slice(0, 160)
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ success: false, error: 'Invalid email address format.' })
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
          amount: numericAmount.toFixed(2),
          currency: String(currency || 'ZMW').replace(/[^A-Z]/gi, '').slice(0, 10) || 'ZMW',
          userEmail: cleanEmail,
          userId: String(userId || '').slice(0, 128),
          timestamp: new Date().toISOString(),
        },
      })
    } catch {
      res.status(500).json({ success: false, error: 'Payment processor unavailable. Please try again.' })
    }
  })

  // Mobile Money Direct Push Prompt API (MTN / Airtel Zambia)
  app.post('/api/billing/momo-initiate', billingRateLimit, express.json({ limit: '64kb' }), (req, res) => {
    try {
      const { phone, provider, amount, reference } = parseRequestPayload(req)
      const cleanPhone = String(phone || '').replace(/[^\d+\s-]/g, '').trim().slice(0, 24)
      const digitsOnly = cleanPhone.replace(/\D/g, '')
      const numericAmount = Number(amount)
      if (digitsOnly.length < 9 || digitsOnly.length > 15 || !Number.isFinite(numericAmount) || numericAmount <= 0 || numericAmount > 1_000_000) {
        return res.status(400).json({ success: false, error: 'Valid phone number and positive amount are required.' })
      }

      const cleanProvider = String(provider || 'Mobile Money Gateway').slice(0, 40)
      const txId = String(reference || `MOMO-${Date.now().toString().slice(-6)}`).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60)
      res.json({
        success: true,
        transactionId: txId,
        status: 'prompt_sent',
        message: `Direct USSD push prompt dispatched to ${cleanPhone} via ${cleanProvider}.`,
        amount: numericAmount.toFixed(2),
        phone: cleanPhone,
      })
    } catch {
      res.status(500).json({ success: false, error: 'Mobile money gateway unavailable. Please try again.' })
    }
  })

  // Ensure unmatched /api/* routes always return JSON instead of SPA HTML
  app.use('/api', (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` })
  })

  function resolveRequestOrigin(req: express.Request): string {
    const configured = String(process.env.APP_URL || '').trim().replace(/\/+$/, '')
    if (configured && /^https?:\/\//i.test(configured)) {
      return configured
    }
    const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim()
    const hostHeader = String(req.headers['x-forwarded-host'] || req.get('host') || '').split(',')[0].trim()
    if (hostHeader) {
      return `${protoHeader === 'http' ? 'http' : 'https'}://${hostHeader}`
    }
    return 'https://sentihealth.seird.workers.dev'
  }

  // Dynamic host-aware SEO files (adapt automatically to whichever custom domain hosts Sentinel)
  app.get('/robots.txt', (req, res) => {
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt(resolveRequestOrigin(req)))
  })

  app.get('/sitemap.xml', (req, res) => {
    res.type('application/xml; charset=utf-8').send(buildSitemapXml(resolveRequestOrigin(req)))
  })

  // Serve frontend in dev (Vite middleware) or combined production builds.
  // When deployed API-only on Render (SERVE_STATIC=false or no dist/index.html), expose a JSON root status.
  const distPath = path.join(process.cwd(), 'dist')
  const indexHtmlPath = path.join(distPath, 'index.html')
  const serveStatic = process.env.SERVE_STATIC !== 'false'

  if (process.env.NODE_ENV !== 'production') {
    const publicPath = path.join(process.cwd(), 'public')
    app.use(express.static(publicPath))
    app.use('/assets/aistudio', express.static(path.join(publicPath, 'assets/aistudio')))

    const { createServer: createViteServer } = await import('vite')
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
      appType: 'spa',
    })
    app.use(vite.middlewares)
  } else if (serveStatic && fs.existsSync(indexHtmlPath)) {
    const publicPath = path.join(process.cwd(), 'public')
    const cachedIndexHtml = fs.readFileSync(indexHtmlPath, 'utf-8')
    app.use(express.static(publicPath, { dotfiles: 'ignore', index: false }))
    app.use('/assets/aistudio', express.static(path.join(publicPath, 'assets/aistudio'), { dotfiles: 'ignore' }))
    app.use(express.static(distPath, { dotfiles: 'ignore', index: false }))
    app.use((req, res) => {
      const origin = resolveRequestOrigin(req)
      const html = injectSeoIntoHtml(cachedIndexHtml, req.path, origin)
      res.type('text/html; charset=utf-8').send(html)
    })
  } else {
    app.get('/', (_req, res) => {
      res.json({
        service: 'sentinel-api',
        status: 'ok',
        provider: getConfiguredGeminiApiKey() ? 'gemini' : 'none',
        model: getConfiguredGeminiModel(),
        health: '/api/health',
      })
    })
    app.use((_req, res) => {
      res.status(404).json({ error: 'Not found. This service hosts the Sentinel API.' })
    })
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sentinel Server running on http://0.0.0.0:${PORT}`)
  })
}

startServer().catch((err) => {
  console.error('Failed to start server:', err)
})
