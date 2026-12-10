import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  MessageSquare,
  X,
  Send,
  Trash2,
  RefreshCw,
  Copy,
  Check,
  User,
  Bot,
  Minimize2,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { generateLocalDoctorReply } from '../lib/localDoctorBot.js'
import { generateBuiltInAdvisory } from '../lib/builtinEpidemiologyAdvisory.ts'

const STANDARD_ROLES = [
  {
    id: 'care_guide',
    label: 'Care Navigator',
    specialty: 'general_medicine',
    greeting:
      'Hello! I am your offline-ready Sentinel Assistant. Ask me about Sentinel tools, symptoms, blood pressure readings, Under-5 clinics, or Zambian hospitals.',
    prompts: [
      'Which Sentinel tools help me track blood pressure and medicines?',
      'How do I prepare for a clinic visit in Lusaka?',
      'Explain how to store my family Under-5 records safely.',
    ],
  },
  {
    id: 'symptom_educator',
    label: 'Triage Educator',
    specialty: 'infectious_disease',
    greeting:
      'Ask about symptom warning signs, normal blood pressure or fever ranges, and when urgent clinic care is recommended.',
    prompts: [
      'My blood pressure reading today is 146/92 mmHg',
      'What warning signs with fever require urgent clinic care?',
      'How do I check for dehydration in adults and children?',
    ],
  },
  {
    id: 'remedy_pharmacist',
    label: 'Remedies & Meds Advisor',
    specialty: 'herbal_safety',
    greeting:
      'Ask about safe medicine adherence, Oral Rehydration Salts (ORS), or potential interactions between herbs and prescriptions.',
    prompts: [
      'How do I mix safe ORS solution at home?',
      'Does ginger or garlic interact with blood thinners?',
      'What precautions apply to moringa with diabetes medicine?',
    ],
  },
  {
    id: 'maternal_peds',
    label: 'Maternal & Child Coach',
    specialty: 'maternal_health',
    greeting:
      'Ask about antenatal wellness, pregnancy warning signs, Under-5 fever care, or routine childhood immunization milestones.',
    prompts: [
      'What pregnancy symptoms require same-day clinic review?',
      'When is fever in a baby an emergency?',
      'Summarize routine Under-5 immunization checkpoints.',
    ],
  },
]

const ADMIN_ROLE = {
  id: 'epidemiology_analyst',
  label: 'Epidemiology Analyst',
  specialty: 'general_medicine',
  greeting:
    'Ask about SEIRD compartment dynamics, R₀ thresholds, intervention timing, or numerical integration stability.',
  prompts: [
    'How does reducing contact rate beta shift peak infected timing?',
    'Calculate the vaccination threshold when R₀ = 4.5.',
    'Compare Euler vs RK4 stability for steep epidemic curves.',
  ],
}

function getStorageKey(uid, scope) {
  return `sentinel_local_chat_v1_${scope}_${uid || 'guest'}`
}

export function SentinelChatbot({ isInstitutionalScope = false }) {
  const location = useLocation()
  const { user, isAdmin } = useAuth()
  const { lang } = useLanguage()

  const scope = isInstitutionalScope && isAdmin ? 'institutional' : 'standard'
  const availableRoles = useMemo(() => {
    return scope === 'institutional'
      ? [ADMIN_ROLE, ...STANDARD_ROLES]
      : STANDARD_ROLES
  }, [scope])

  const [open, setOpen] = useState(false)
  const [role, setRole] = useState(availableRoles[0].id)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [copiedIdx, setCopiedIdx] = useState(null)

  const endRef = useRef(null)
  const inputRef = useRef(null)

  // Ensure role belongs to current scope
  useEffect(() => {
    if (!availableRoles.some((r) => r.id === role)) {
      setRole(availableRoles[0].id)
    }
  }, [availableRoles, role])

  const activeRoleMeta =
    availableRoles.find((r) => r.id === role) || availableRoles[0]

  // Load isolated conversation history per user + scope
  useEffect(() => {
    try {
      const raw = localStorage.getItem(getStorageKey(user?.uid, scope))
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed)
          return
        }
      }
    } catch {
      // ignore storage read failures
    }
    setMessages([
      {
        role: 'assistant',
        content: activeRoleMeta.greeting,
        roleLabel: activeRoleMeta.label,
      },
    ])
  }, [user?.uid, scope])

  // Persist conversation history cleanly
  useEffect(() => {
    if (!messages.length) return
    try {
      localStorage.setItem(
        getStorageKey(user?.uid, scope),
        JSON.stringify(messages.slice(-40))
      )
    } catch {
      // ignore storage quota errors
    }
  }, [messages, user?.uid, scope])

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, loading, open])

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 140)
    }
  }, [open])

  // Do not float over the full-screen Local Doctor consultation page
  if (location.pathname === '/doctor') {
    return null
  }

  function handleRoleChange(nextRoleId) {
    setRole(nextRoleId)
  }

  function handleClearHistory() {
    const fresh = [
      {
        role: 'assistant',
        content: activeRoleMeta.greeting,
        roleLabel: activeRoleMeta.label,
      },
    ]
    setMessages(fresh)
    try {
      localStorage.setItem(getStorageKey(user?.uid, scope), JSON.stringify(fresh))
    } catch {
      // ignore
    }
  }

  async function handleCopy(text, idx) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIdx(idx)
      setTimeout(() => setCopiedIdx(null), 1600)
    } catch {
      // ignore clipboard errors
    }
  }

  function handleSend(e, overridePrompt) {
    if (e) e.preventDefault()
    const text = (overridePrompt ?? input).trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    if (!overridePrompt) setInput('')
    setLoading(true)

    setTimeout(() => {
      const reply =
        role === 'epidemiology_analyst'
          ? generateBuiltInAdvisory(text, null, 'epidemiologist')
          : generateLocalDoctorReply({
              messages: nextHistory,
              specialty: activeRoleMeta.specialty,
              role,
              language: lang,
            })

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          roleLabel: activeRoleMeta.label,
        },
      ])
      setLoading(false)
    }, 140)
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Sentinel Health Assistant"
            className="w-[min(410px,calc(100vw-2rem))] h-[min(590px,calc(100dvh-6.5rem))] rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 bg-[#0F1714] text-white border-b border-white/10 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-semibold text-sm text-white truncate">
                      Sentinel Assistant
                    </h2>
                    <p className="text-[11px] text-neutral-300 truncate">
                      Offline-ready health &amp; navigation guide
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Start new conversation"
                    aria-label="Clear conversation history"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Minimize chat"
                    aria-label="Close Sentinel Assistant"
                  >
                    <Minimize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <select
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  aria-label="Chatbot role"
                  className="w-full text-[11px] bg-white/10 border border-white/15 text-white rounded-lg px-2.5 py-1.5 outline-none focus:border-emerald-400"
                >
                  {availableRoles.map((r) => (
                    <option key={r.id} value={r.id} className="text-neutral-900 bg-white">
                      Role: {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Scrollable message thread */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--bg)]">
              {messages.map((m, idx) => {
                const isUser = m.role === 'user'
                return (
                  <div
                    key={idx}
                    className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-7 h-7 rounded-full bg-[#0F1714] text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-xs'
                      }`}
                    >
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>

                      {!isUser && (
                        <div className="mt-2 pt-1.5 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-subtle)]">
                          <span className="truncate">
                            {m.roleLabel || activeRoleMeta.label} · Local Engine
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(m.content, idx)}
                            className="inline-flex items-center gap-1 hover:text-[var(--text)] shrink-0"
                            aria-label="Copy response"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check className="w-3 h-3 text-[var(--accent)]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-7 h-7 rounded-full bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>
                )
              })}

              {loading && (
                <div className="flex gap-2.5 justify-start">
                  <div className="w-7 h-7 rounded-full bg-[#0F1714] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="max-w-[82%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                      <span>Checking clinical guide…</span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Suggested quick prompts on new thread */}
            {messages.length <= 2 && !loading && (
              <div className="px-3 py-2 bg-[var(--surface-muted)] border-t border-[var(--border)] flex gap-1.5 overflow-x-auto shrink-0">
                {activeRoleMeta.prompts.map((prompt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(null, prompt)}
                    className="shrink-0 bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text)] px-2.5 py-1.5 rounded-lg text-[11px] transition-colors max-w-[230px] truncate text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => handleSend(e)}
              className="p-2.5 bg-[var(--surface)] border-t border-[var(--border)] flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a health or Sentinel question…"
                disabled={loading}
                className="flex-1 field-input !min-h-[40px] !py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="btn-primary !min-h-[40px] !px-3.5 !py-1.5 text-xs shrink-0"
                aria-label="Send message"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating launcher button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Sentinel Assistant' : 'Open Sentinel Assistant'}
        className="inline-flex items-center gap-2 rounded-xl bg-[#0F1714] hover:bg-[#1A2622] text-white px-4 py-2.5 text-xs font-medium shadow-md border border-white/10 transition-colors min-h-[44px]"
      >
        {open ? (
          <>
            <X className="w-4 h-4" />
            <span>Close chat</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4 text-emerald-400" />
            <span>Ask Sentinel</span>
          </>
        )}
      </button>
    </div>
  )
}
