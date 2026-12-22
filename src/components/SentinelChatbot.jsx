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
  Minimize2,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { generateLocalDoctorReply } from '../lib/localDoctorBot.js'
import { generateBuiltInAdvisory } from '../lib/builtinEpidemiologyAdvisory.ts'
import { streamSentinelAI } from '../lib/aiClient.js'
import { ChatMessageContent } from './ChatMessageContent.jsx'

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
    'Ask about outbreak forecast curves, R₀ thresholds, intervention timing, or district bed demand projections.',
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
  const abortRef = useRef(null)

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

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
    abortRef.current?.abort()
    setLoading(false)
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

  async function handleSend(e, overridePrompt) {
    if (e) e.preventDefault()
    const text = (overridePrompt ?? input).trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    const nextHistory = [...messages, userMsg]
    const placeholderId = `msg-${Date.now()}`
    setMessages(nextHistory)
    if (!overridePrompt) setInput('')
    setLoading(true)

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const { reply, model } = await streamSentinelAI({
        endpoint: '/api/ai/assistant',
        payload: {
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          role,
          pageContext: location.pathname,
          language: lang,
        },
        signal: controller.signal,
        onChunk: (partial) => {
          setMessages((prev) => {
            const exists = prev.some((m) => m.id === placeholderId)
            if (exists) {
              return prev.map((m) =>
                m.id === placeholderId ? { ...m, content: partial } : m
              )
            }
            return [
              ...prev,
              {
                id: placeholderId,
                role: 'assistant',
                content: partial,
                roleLabel: activeRoleMeta.label,
                engineLabel: 'AI',
              },
            ]
          })
        },
      })

      setMessages((prev) => {
        const exists = prev.some((m) => m.id === placeholderId)
        if (exists) {
          return prev.map((m) =>
            m.id === placeholderId
              ? { ...m, content: reply, engineLabel: model || 'AI' }
              : m
          )
        }
        return [
          ...prev,
          {
            id: placeholderId,
            role: 'assistant',
            content: reply,
            roleLabel: activeRoleMeta.label,
            engineLabel: model || 'AI',
          },
        ]
      })
    } catch (err) {
      if (err?.name === 'AbortError') return
      const fallbackReply =
        role === 'epidemiology_analyst'
          ? generateBuiltInAdvisory(text, null, 'epidemiologist')
          : generateLocalDoctorReply({
              messages: nextHistory,
              specialty: activeRoleMeta.specialty,
              role,
              language: lang,
            })

      setMessages((prev) => {
        const cleaned = prev.filter((m) => m.id !== placeholderId)
        return [
          ...cleaned,
          {
            id: placeholderId,
            role: 'assistant',
            content: fallbackReply,
            roleLabel: activeRoleMeta.label,
            engineLabel: 'Local Engine',
          },
        ]
      })
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setLoading(false)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2.5">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Sentinel Health Assistant"
            className="w-[min(410px,calc(100vw-2rem))] h-[min(590px,calc(100dvh-6.5rem))] rounded-md bg-[var(--bg)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header — minimal editorial bar */}
            <div className="px-4 py-3 bg-[#1F3D2B] dark:bg-[#0D1912] text-[#EDE6DB] border-b border-white/10 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base tracking-[0.06em] uppercase text-[#EDE6DB] truncate">
                  Sentinel Assistant
                </h2>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleClearHistory}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Start new conversation"
                    aria-label="Clear conversation history"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
                    title="Minimize chat"
                    aria-label="Minimize Sentinel Assistant"
                  >
                    <Minimize2 className="w-4 h-4" strokeWidth={1.6} />
                  </button>
                </div>
              </div>

              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                aria-label="Chatbot role"
                className="w-full text-[11px] tracking-[0.02em] bg-white/10 border border-white/15 text-[#EDE6DB] rounded px-2.5 py-1.5 outline-none focus:border-[#C9A227]"
              >
                {availableRoles.map((r) => (
                  <option key={r.id} value={r.id} className="text-[var(--text)] bg-[var(--surface)]">
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Scrollable message thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[var(--bg)]">
              {messages.map((m, idx) => {
                const isUser = m.role === 'user'
                return (
                  <div
                    key={idx}
                    className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        isUser
                          ? 'bg-[#1F3D2B] text-[#EDE6DB] dark:bg-[#C9A227] dark:text-[#EDE6DB]'
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                      }`}
                    >
                      {isUser ? (
                        <div className="whitespace-pre-wrap break-words">{m.content}</div>
                      ) : (
                        <ChatMessageContent content={m.content} compact />
                      )}

                      {!isUser && (
                        <div className="mt-2 pt-1.5 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-subtle)]">
                          <span className="truncate">
                            {m.roleLabel || activeRoleMeta.label} · {m.engineLabel || 'Local Engine'}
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

                  </div>
                )
              })}

              {loading && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex gap-2.5 justify-start">
                  <div className="max-w-[85%] rounded px-3.5 py-2.5 text-[13px] leading-relaxed bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]">
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                      <span>Replying…</span>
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
                    className="shrink-0 bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text)] px-2.5 py-1.5 rounded text-[11px] transition-colors max-w-[230px] truncate text-left"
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

      {/* Minimalistic floating launcher button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close Sentinel Assistant' : 'Ask Sentinel'}
        title={open ? 'Close chat' : 'Ask Sentinel'}
        className="w-11 h-11 rounded-full flex items-center justify-center bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text)] hover:text-[var(--accent)] hover:border-[var(--accent)] shadow-[var(--shadow-sm)] transition-colors"
      >
        {open ? (
          <X className="w-[18px] h-[18px]" strokeWidth={1.75} />
        ) : (
          <MessageSquare className="w-[18px] h-[18px]" strokeWidth={1.75} />
        )}
      </button>
    </div>
  )
}
