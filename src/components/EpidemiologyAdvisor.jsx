import React, { useState, useRef, useEffect } from 'react'
import { Bot, User, Send, RefreshCw, Trash2 } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { generateBuiltInAdvisory } from '../lib/builtinEpidemiologyAdvisory.ts'
import { streamSentinelAI } from '../lib/aiClient.js'
import { ChatMessageContent } from './ChatMessageContent.jsx'

const INITIAL_EPI_MESSAGE = {
  role: 'assistant',
  content:
    'Ask about disease transmission speed (R₀, incubation windows), intervention strategies (closures, masks, vaccination thresholds), or how to tune your adaptive forecasting parameters.',
}

export function EpidemiologyAdvisor({ simulationContext }) {
  const { user, isAdmin } = useAuth()
  const storageKey = `sentinel_institutional_local_chat_v1_${user?.uid || 'admin'}`
  const [messages, setMessages] = useState(() => {
    if (!isAdmin) return [INITIAL_EPI_MESSAGE]
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length > 0) return parsed
      }
    } catch {
      // ignore storage errors
    }
    return [INITIAL_EPI_MESSAGE]
  })
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState('epidemiologist')
  const messagesEndRef = useRef(null)
  const abortRef = useRef(null)

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!isAdmin) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)))
    } catch {
      // ignore storage errors
    }
  }, [messages, storageKey, isAdmin])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSend(e) {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = { role: 'user', content: input.trim() }
    const nextMessages = [...messages, userMessage]
    const placeholderId = `epi-${Date.now()}`
    setMessages(nextMessages)
    setInput('')
    setLoading(true)

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const { reply, model } = await streamSentinelAI({
        endpoint: '/api/ai/chat',
        payload: {
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          role,
          simulationContext: simulationContext || null,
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
                modelUsed: 'Sentinel AI',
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
              ? { ...m, content: reply, modelUsed: model ? `Sentinel AI (${model})` : 'Sentinel AI' }
              : m
          )
        }
        return [
          ...prev,
          {
            id: placeholderId,
            role: 'assistant',
            content: reply,
            modelUsed: model ? `Sentinel AI (${model})` : 'Sentinel AI',
          },
        ]
      })
    } catch (err) {
      if (err?.name === 'AbortError') return
      const reply = generateBuiltInAdvisory(userMessage.content, simulationContext, role)
      setMessages((prev) => {
        const cleaned = prev.filter((m) => m.id !== placeholderId)
        return [
          ...cleaned,
          { id: placeholderId, role: 'assistant', content: reply, modelUsed: 'Offline Forecasting Advisor' },
        ]
      })
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setLoading(false)
    }
  }

  const promptSuggestions = [
    'How do I estimate effective R₀ from transmission and recovery rates?',
    'What vaccination threshold helps prevent a Measles outbreak?',
    'Compare fast vs high-precision forecasting methods.',
    'Analyze my current outbreak curve and response options.',
  ]

  return (
    <div className="field-card overflow-hidden flex flex-col h-[640px]">
      <div className="p-4 border-b border-neutral-800 bg-neutral-950 text-neutral-50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-normal text-sm text-neutral-50">
            Forecasting advisor
          </h3>
          <p className="text-xs text-neutral-400">
            Built-in outbreak dynamics &amp; planning guidance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Advisor role"
            className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-[#C9A227]"
          >
            <option value="epidemiologist">Role: Epidemiologist</option>
            <option value="policy_advisor">Role: Policy advisor</option>
            <option value="math_educator">Role: Planner / Analyst</option>
          </select>

          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort()
              setLoading(false)
              setMessages([INITIAL_EPI_MESSAGE])
            }}
            title="Clear conversation history"
            aria-label="Clear forecasting advisor chat history"
            className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white rounded-md p-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--surface-muted)]">
        {messages.map((m, idx) => {
          const isUser = m.role === 'user'
          return (
            <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[86%] rounded-md px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-[#1F3D2B] text-neutral-50 rounded-br-md'
                    : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] rounded-bl-md'
                }`}
              >
                {isUser ? (
                  <div className="whitespace-pre-wrap font-body text-sm max-w-prose">
                    {m.content}
                  </div>
                ) : (
                  <ChatMessageContent content={m.content} />
                )}
                {m.modelUsed && (
                  <div className="mt-2.5 pt-1.5 border-t border-[var(--border)] text-[11px] font-mono text-[var(--text-subtle)]">
                    {m.modelUsed}
                  </div>
                )}
              </div>
              {isUser && (
                <div className="w-7 h-7 rounded-full bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          )
        })}

        {loading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex gap-3 justify-start items-center text-[var(--text-muted)] text-xs">
            <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg px-4 py-2.5 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent-text)]" />
              <span>Analyzing outbreak forecast…</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {messages.length <= 2 && (
        <div className="px-4 py-2.5 bg-[var(--surface-muted)] border-t border-[var(--border)] flex gap-2 overflow-x-auto text-xs">
          {promptSuggestions.map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setInput(prompt)}
              className="shrink-0 bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] text-[var(--text-muted)] px-3 py-1.5 rounded-md transition-colors truncate max-w-xs text-left"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSend}
        className="p-3 bg-[var(--surface)] border-t border-[var(--border)] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about outbreak forecasts, R₀, or response planning…"
          className="flex-1 field-input py-2 text-sm"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="btn-primary py-2 px-4 text-xs"
        >
          <span>Send</span>
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  )
}
