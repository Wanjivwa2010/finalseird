import React, { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Stethoscope,
  Send,
  RefreshCw,
  AlertTriangle,
  User,
  Building2,
  Leaf,
  ClipboardList,
  PhoneCall,
  Trash2,
} from 'lucide-react'
import { generateLocalDoctorReply } from '../lib/localDoctorBot.js'
import { useLanguage } from '../lib/i18n.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { getFamilyProfiles } from '../lib/offlineStores.js'
import { fetchAiEndpoint } from '../lib/aiClient.js'

const SPECIALTIES = [
  { id: 'general_medicine', label: 'General medicine' },
  { id: 'pediatrics', label: 'Pediatrics & child care' },
  { id: 'maternal_health', label: 'Maternal & antenatal' },
  { id: 'infectious_disease', label: 'Fever & infectious care' },
  { id: 'chronic_care', label: 'Blood pressure & diabetes' },
  { id: 'herbal_safety', label: 'Herbal & remedy safety' },
]

const STARTER_PROMPTS = [
  'I have had a fever, chills, and headache for 2 days. What should I check?',
  'My 4-year-old has mild watery diarrhea. How do I mix and give ORS safely?',
  'My blood pressure reading today was 146/92 mmHg. What steps should I take?',
  'Is ginger or turmeric safe to take alongside daily aspirin or blood thinners?',
]

export default function AiDoctor() {
  const location = useLocation()
  const { user } = useAuth()
  const { lang, t } = useLanguage()
  const prefill = location.state?.prefillPrompt || ''
  const prefillSpecialty = location.state?.specialty || 'general_medicine'

  const familyProfiles = user ? getFamilyProfiles(user.uid) : []
  const [selectedMemberId, setSelectedMemberId] = useState(familyProfiles[0]?.id || 'self')
  const [specialty, setSpecialty] = useState(prefillSpecialty)
  const [chatMode, setChatMode] = useState('cloud') // 'cloud' | 'local'
  const [cloudAvailable, setCloudAvailable] = useState(true)
  const [modelType, setModelType] = useState('fast')
  const [ageGroup, setAgeGroup] = useState(familyProfiles[0]?.ageGroup || 'Adult (18–64)')
  const [conditions, setConditions] = useState('')
  const [medications, setMedications] = useState('')

  useEffect(() => {
    if (!user) {
      setConditions('')
      setMedications('')
      return
    }
    const list = getFamilyProfiles(user.uid)
    if (list[0]) {
      setSelectedMemberId(list[0].id)
      setAgeGroup(list[0].ageGroup || 'Adult (18–64)')
      setConditions(list[0].allergies && list[0].allergies !== 'None recorded' ? list[0].allergies : '')
    }
  }, [user?.uid])

  const handleSelectFamilyMember = (memberId) => {
    setSelectedMemberId(memberId)
    const found = familyProfiles.find((m) => m.id === memberId)
    if (found) {
      setAgeGroup(found.ageGroup || 'Adult (18–64)')
      setConditions(found.allergies && found.allergies !== 'None recorded' ? found.allergies : '')
    }
  }

  const DOCTOR_GREETING = {
    role: 'assistant',
    content:
      'Hello, I am the Sentinel AI Doctor. Describe your symptoms, blood pressure readings, medications, natural remedy questions, or ask for nearby Zambian hospitals and clinics.\n\nNote: This consultation provides educational health guidance and does not replace an in-person clinician or emergency care.',
  }
  const historyStorageKey = `sentinel_ai_doctor_history_v1_${user?.uid || 'guest'}`

  const [messages, setMessages] = useState(() => {
    try {
      const raw = localStorage.getItem(historyStorageKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // ignore storage error
    }
    return [DOCTOR_GREETING]
  })
  const [input, setInput] = useState(prefill)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(historyStorageKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed)
          return
        }
      }
    } catch {
      // ignore
    }
    setMessages([DOCTOR_GREETING])
  }, [historyStorageKey])

  useEffect(() => {
    try {
      localStorage.setItem(historyStorageKey, JSON.stringify(messages.slice(-40)))
    } catch {
      // ignore
    }
  }, [messages, historyStorageKey])

  useEffect(() => {
    let active = true
    fetch('/api/health', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (!active || !info) return
        const configured = Boolean(info.aiConfigured)
        setCloudAvailable(configured)
        if (configured) {
          setChatMode('cloud')
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSend(e) {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return

    setErrorMsg('')
    const userMessage = { role: 'user', content: input.trim() }
    const nextMessages = [...messages, userMessage]
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    const patientProfile = user
      ? {
          ageGroup,
          knownConditionsOrAllergies: conditions.trim() || 'None reported',
          currentMedicationsOrRemedies: medications.trim() || 'None reported',
        }
      : {
          ageGroup: 'Not provided',
          knownConditionsOrAllergies: 'Not provided',
          currentMedicationsOrRemedies: 'Not provided',
        }

    if (chatMode === 'local') {
      setTimeout(() => {
        const reply = generateLocalDoctorReply({
          messages: nextMessages,
          specialty,
          patientProfile,
          language: lang,
        })
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: reply,
            modelUsed: 'Local Health Chatbot (Built-in Clinical Engine)',
          },
        ])
        setLoading(false)
      }, 180)
      return
    }

    try {
      const res = await fetchAiEndpoint('/api/ai/doctor', {
        messages: nextMessages.filter((m) => !m.isError),
        specialty,
        modelType,
        language: lang,
        patientProfile,
      })

      const contentType = res.headers.get('content-type') || ''
      const rawText = await res.text()
      let data = {}
      if (contentType.includes('application/json') || rawText.trim().startsWith('{')) {
        try {
          data = JSON.parse(rawText)
        } catch {
          data = {}
        }
      }

      if (!res.ok || !data.reply) {
        const msg =
          data.error ||
          (!contentType.includes('application/json') && res.ok
            ? 'AI endpoint returned an HTML page instead of JSON. Ensure the backend server is active and GEMINI_API_KEY is configured in Settings > Secrets.'
            : `Consultation request failed (HTTP ${res.status}).`)
        setErrorMsg(msg)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: `Unable to complete AI Doctor response: ${msg}`,
            isError: true,
          },
        ])
        return
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          modelUsed: data.model,
        },
      ])
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error reaching AI Doctor.'
      setErrorMsg(msg)
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Connection error: ${msg}`,
          isError: true,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
          AI Doctor consultation
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
          {t('doctor_subtitle')}
        </p>
      </div>

      <div className="bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[var(--danger)] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-[var(--danger)] max-w-prose">
            {t('emergency_banner')}
          </p>
        </div>
        <Link
          to="/hospitals"
          className="btn-secondary !min-h-[40px] text-xs !text-[var(--danger)] shrink-0"
        >
          <PhoneCall className="w-3.5 h-3.5" />
          <span>Emergency directory</span>
        </Link>
      </div>

      <div className="grid md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr] gap-5 lg:gap-6 items-start">
        <aside className="space-y-4">
          {user ? (
            <div className="health-card p-5 space-y-4">
              <div className="pb-2 border-b border-[var(--border)] flex items-center justify-between">
                <h2 className="font-display font-bold text-sm text-[var(--text)]">
                  Patient context (optional)
                </h2>
                <span className="status-badge">Account</span>
              </div>

              <div>
                <label className="field-label" htmlFor="doc-member">
                  Family profile
                </label>
                <select
                  id="doc-member"
                  value={selectedMemberId}
                  onChange={(e) => handleSelectFamilyMember(e.target.value)}
                  className="field-input text-xs"
                >
                  {familyProfiles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.relation})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="doc-age">
                  Age group
                </label>
                <select
                  id="doc-age"
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="field-input text-xs"
                >
                  <option>Infant / Toddler (0–4 yrs)</option>
                  <option>Child (5–12 yrs)</option>
                  <option>Adolescent (13–17 yrs)</option>
                  <option>Adult (18–64)</option>
                  <option>Older adult (65+)</option>
                  <option>Pregnant / Postpartum</option>
                </select>
              </div>

              <div>
                <label className="field-label" htmlFor="doc-cond">
                  Known conditions or allergies
                </label>
                <input
                  id="doc-cond"
                  type="text"
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                  placeholder="e.g. Asthma, hypertension, penicillin allergy"
                  className="field-input text-xs"
                />
              </div>

              <div>
                <label className="field-label" htmlFor="doc-meds">
                  Current medications or herbs
                </label>
                <input
                  id="doc-meds"
                  type="text"
                  value={medications}
                  onChange={(e) => setMedications(e.target.value)}
                  placeholder="e.g. Metformin, Coartem, ginger tea"
                  className="field-input text-xs"
                />
              </div>

              <div className="pt-2 border-t border-[var(--border)]">
                <Link
                  to="/profile"
                  className="text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1.5 font-medium"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  <span>Edit medical &amp; family profile</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="health-card p-5 space-y-3">
              <h2 className="font-display font-bold text-sm text-[var(--text)]">
                Personal patient context
              </h2>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                You can ask general symptom questions right away. Sign in to attach saved personal
                allergies, medications, or family profiles.
              </p>
              <Link to="/login" className="btn-secondary w-full text-xs">
                Log in to use saved profile
              </Link>
            </div>
          )}
        </aside>

        <section className="field-card overflow-hidden flex flex-col h-[min(640px,calc(100dvh-11rem))] min-h-[340px] landscape-compact-chat">
          <div className="p-4 border-b border-neutral-800 bg-neutral-950 text-neutral-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-display font-bold text-sm text-neutral-50">
                  Sentinel AI Doctor
                </h2>
                <p className="text-xs text-neutral-400">
                  Structured triage, self-care & interaction guidance
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={chatMode}
                onChange={(e) => {
                  setChatMode(e.target.value)
                  setErrorMsg('')
                }}
                aria-label="Assistant engine"
                className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
              >
                <option value="local">Local Health Chatbot</option>
                <option value="cloud">
                  {cloudAvailable ? 'Cloud AI (Gemini)' : 'Cloud AI (Requires Key)'}
                </option>
              </select>

              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                aria-label="Clinical focus"
                className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
              >
                {SPECIALTIES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Focus: {s.label}
                  </option>
                ))}
              </select>

              {chatMode === 'cloud' && (
                <select
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value)}
                  aria-label="Response speed"
                  className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
                >
                  <option value="fast">Gemini Flash (Fast)</option>
                  <option value="general">Standard (Gemini 4 Hydrogen)</option>
                  <option value="deep">Deep Reasoning (XHigh)</option>
                </select>
              )}

              <button
                type="button"
                onClick={() => {
                  setMessages([DOCTOR_GREETING])
                  setErrorMsg('')
                }}
                title="Start a fresh consultation"
                aria-label="Clear consultation history"
                className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white rounded-md p-1.5 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-neutral-50">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user'
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center shrink-0 mt-0.5">
                      <Stethoscope className="w-3.5 h-3.5" />
                    </div>
                  )}
                  <div
                    className={`max-w-[84%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-neutral-900 text-neutral-50'
                        : m.isError
                        ? 'bg-red-50 text-red-800 border border-red-200'
                        : 'bg-white border border-neutral-200 text-neutral-950'
                    }`}
                  >
                    <div className="whitespace-pre-wrap font-body text-sm max-w-prose">
                      {m.content}
                    </div>
                    {m.modelUsed && (
                      <div className="mt-2 pt-1.5 border-t border-neutral-200 text-[11px] font-mono text-neutral-500">
                        Clinical model: {m.modelUsed}
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5" />
                    </div>
                  )}
                </motion.div>
              )
            })}

            {loading && (
              <div className="flex gap-3 justify-start items-center text-neutral-600 text-xs">
                <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center">
                  <Stethoscope className="w-3.5 h-3.5" />
                </div>
                <div className="bg-white border border-neutral-200 rounded-lg px-4 py-2.5 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                  <span>Reviewing symptoms and clinical guidance…</span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {messages.length <= 2 && (
            <div className="px-4 py-2.5 bg-neutral-100 border-t border-neutral-200 flex gap-2 overflow-x-auto text-xs">
              {STARTER_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setInput(prompt)}
                  className="shrink-0 bg-white border border-neutral-200 hover:bg-neutral-50 hover:border-neutral-300 text-neutral-700 px-3 py-1.5 rounded-md transition-colors truncate max-w-xs text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {errorMsg && (
            <div className="px-4 py-2 bg-red-50 border-t border-red-200 text-xs text-red-700" role="alert">
              {errorMsg}
            </div>
          )}

          <form
            onSubmit={handleSend}
            className="p-3 bg-white border-t border-neutral-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe symptoms, duration, or ask about a medication or natural remedy…"
              className="flex-1 field-input py-2 text-sm"
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="btn-primary py-2 px-4 text-xs"
            >
              <span>Consult</span>
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
