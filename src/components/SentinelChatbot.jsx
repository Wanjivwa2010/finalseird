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
import { fetchAiEndpoint } from '../lib/aiClient.js'

const STANDARD_ROLES = [
  {
    id: 'care_guide',
    label: 'Care Navigator',
    greeting:
      'Hello! I can help you navigate Sentinel tools, understand preventive health topics, or prepare for a clinic visit.',
    prompts: [
      'Which Sentinel tools help me track blood pressure and medicines?',
      'How do I prepare for a clinic visit in Lusaka?',
      'Explain how to store my family Under-5 records safely.',
    ],
  },
  {
    id: 'symptom_educator',
    label: 'Triage Educator',
    greeting:
      'Ask about symptom warning signs, normal blood pressure or fever ranges, and when urgent clinic care is recommended.',
    prompts: [
      'What blood pressure numbers count as elevated or urgent?',
      'What warning signs with fever require urgent clinic care?',
      'How do I check for dehydration in adults and children?',
    ],
  },
  {
    id: 'remedy_pharmacist',
    label: 'Remedies & Meds Advisor',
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
  greeting:
    'Ask about SEIRD compartment dynamics, R₀ thresholds, intervention timing, or regional preparedness metrics.',
  prompts: [
    'How does reducing contact rate β shift peak infected timing?',
    'Calculate the herd immunity threshold when R₀ = 4.5.',
    'Compare Euler vs RK4 stability for steep epidemic curves.',
  ],
}

const MODEL_OPTIONS = [
  { id: 'fast', label: 'Gemini Flash (Fast)' },
  { id: 'general', label: 'Balanced (Gemini 4 Hydrogen)' },
  { id: 'deep', label: 'Deep Reasoning (Hydrogen · XHigh)' },
]

function getStorageKey(uid, scope) {
  return `sentinel_gemini_chat_v1_${scope}_${uid || 'guest'}`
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
  const [modelType, setModelType] = useState('fast')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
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
  }, [messages, streamingText, loading, open])

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 140)
      fetch('/api/health', { credentials: 'same-origin', cache: 'no-store' }).catch(() => {})
    }
  }, [open])

  // Do not float over the full-screen AI Doctor consultation page
  if (location.pathname === '/doctor') {
    return null
  }

  function handleRoleChange(nextRoleId) {
    setRole(nextRoleId)
    setErrorMsg('')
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
    setStreamingText('')
    setErrorMsg('')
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

    setErrorMsg('')
    const userMsg = { role: 'user', content: text }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    if (!overridePrompt) setInput('')
    setLoading(true)
    setStreamingText('')

    try {
      const res = await fetchAiEndpoint(
        '/api/ai/assistant',
        {
          messages: nextHistory.filter((m) => !m.isError),
          role,
          modelType,
          language: lang,
          pageContext: location.pathname,
          stream: true,
        },
        { accept: 'text/event-stream' }
      )

      const contentType = res.headers.get('content-type') || ''

      if (!res.ok) {
        const errPayload = contentType.includes('application/json')
          ? await res.json().catch(() => ({}))
          : {}
        const msg =
          errPayload.error || `Assistant request failed (HTTP ${res.status}).`
        setErrorMsg(msg)
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: msg, isError: true },
        ])
        return
      }

      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let accumulated = ''
        let usedModel = modelType === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen'
        let streamError = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const events = buffer.split('\n\n')
          buffer = events.pop() || ''

          for (const evt of events) {
            const lines = evt.split('\n')
            for (const line of lines) {
              if (!line.startsWith('data:')) continue
              const rawJson = line.slice(5).trim()
              if (!rawJson) continue
              try {
                const payload = JSON.parse(rawJson)
                if (payload.type === 'meta' && payload.model) {
                  usedModel = payload.model
                } else if (payload.type === 'chunk' && payload.text) {
                  accumulated += payload.text
                  setStreamingText(accumulated)
                } else if (payload.type === 'done') {
                  if (payload.reply) accumulated = payload.reply
                  if (payload.model) usedModel = payload.model
                } else if (payload.type === 'error') {
                  streamError = payload.error || 'Assistant stream interrupted.'
                }
              } catch {
                // skip malformed SSE line
              }
            }
          }
        }

        if (streamError) {
          setErrorMsg(streamError)
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: streamError, isError: true },
          ])
        } else if (accumulated.trim()) {
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: accumulated.trim(),
              modelUsed: usedModel,
              roleLabel: activeRoleMeta.label,
            },
          ])
        }
      } else {
        const data = await res.json().catch(() => ({}))
        if (!data.reply) {
          throw new Error(data.error || 'Empty response from Sentinel Assistant.')
        }
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.reply,
            modelUsed: data.model,
            roleLabel: activeRoleMeta.label,
          },
        ])
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Network error reaching assistant.'
      setErrorMsg(msg)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: msg, isError: true },
      ])
    } finally {
      setLoading(false)
      setStreamingText('')
    }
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
                      Multi-turn health &amp; navigation guide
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

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  aria-label="Chatbot role"
                  className="text-[11px] bg-white/10 border border-white/15 text-white rounded-lg px-2.5 py-1.5 outline-none focus:border-emerald-400"
                >
                  {availableRoles.map((r) => (
                    <option key={r.id} value={r.id} className="text-neutral-900 bg-white">
                      Role: {r.label}
                    </option>
                  ))}
                </select>

                <select
                  value={modelType}
                  onChange={(e) => setModelType(e.target.value)}
                  aria-label="Reasoning speed"
                  className="text-[11px] bg-white/10 border border-white/15 text-white rounded-lg px-2.5 py-1.5 outline-none focus:border-emerald-400"
                >
                  {MODEL_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id} className="text-neutral-900 bg-white">
                      {m.label}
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
                          : m.isError
                          ? 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[rgba(185,28,28,0.2)]'
                          : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] shadow-xs'
                      }`}
                    >
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>

                      {!isUser && !m.isError && (
                        <div className="mt-2 pt-1.5 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-subtle)]">
                          <span className="truncate">
                            {m.roleLabel || activeRoleMeta.label}
                            {m.modelUsed ? ` · ${m.modelUsed}` : ''}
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
                    {streamingText ? (
                      <div className="whitespace-pre-wrap break-words">{streamingText}</div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent)]" />
                        <span>Thinking…</span>
                      </div>
                    )}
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

            {errorMsg && (
              <div
                role="alert"
                className="px-3 py-1.5 bg-[var(--danger-soft)] border-t border-[rgba(185,28,28,0.2)] text-[11px] text-[var(--danger)] shrink-0"
              >
                {errorMsg}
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
        className="inline-flex items-center gap-2 rounded-full bg-[#0F1714] hover:bg-[#1A2622] text-white px-4 py-3 text-xs font-medium shadow-lg border border-white/10 transition-all min-h-[46px]"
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
