import React, { useState, useRef, useEffect } from 'react'
import { Bot, User, Send, RefreshCw, Trash2 } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { generateBuiltInAdvisory } from '../lib/builtinEpidemiologyAdvisory.ts'

const INITIAL_EPI_MESSAGE = {
  role: 'assistant',
  content:
    'Ask about disease transmission dynamics (R₀, incubation periods), intervention strategies (closures, masks, vaccination thresholds), or how to calibrate your SEIRD parameters.',
}

export function GeminiChat({ simulationContext }) {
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
      // ignore
    }
    return [INITIAL_EPI_MESSAGE]
  })
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [role, setRole] = useState('epidemiologist')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (!isAdmin) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)))
    } catch {
      // ignore
    }
  }, [messages, storageKey, isAdmin])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  function handleSend(e) {
    if (e) e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage = { role: 'user', content: input.trim() }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    setTimeout(() => {
      const reply = generateBuiltInAdvisory(userMessage.content, simulationContext, role)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: reply, modelUsed: 'Local Epidemiology Advisor' },
      ])
      setLoading(false)
    }, 120)
  }

  const promptSuggestions = [
    'How do I calculate effective R₀ from beta and gamma?',
    'What vaccination threshold prevents a Measles outbreak?',
    'Compare Euler and RK4 numerical methods.',
    'Analyze my current outbreak curve and interventions.',
  ]

  return (
    <div className="field-card overflow-hidden flex flex-col h-[640px]">
      <div className="p-4 border-b border-neutral-800 bg-neutral-950 text-neutral-50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-sm text-neutral-50">
            Epidemiology assistant
          </h3>
          <p className="text-xs text-neutral-400">
            Built-in SEIRD dynamics &amp; policy advisor
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Assistant role"
            className="text-xs bg-neutral-900 border border-neutral-700 text-neutral-100 rounded-md px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
          >
            <option value="epidemiologist">Role: Epidemiologist</option>
            <option value="policy_advisor">Role: Policy advisor</option>
            <option value="math_educator">Role: Math educator</option>
          </select>

          <button
            type="button"
            onClick={() => setMessages([INITIAL_EPI_MESSAGE])}
            title="Clear conversation history"
            aria-label="Clear epidemiology chat history"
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
            <div
              key={idx}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-neutral-900 text-neutral-50'
                    : 'bg-white border border-neutral-200 text-neutral-950'
                }`}
              >
                <div className="whitespace-pre-wrap font-body text-sm max-w-prose">
                  {m.content}
                </div>
                {m.modelUsed && (
                  <div className="mt-2 pt-1.5 border-t border-neutral-200 text-[11px] font-mono text-neutral-500">
                    {m.modelUsed}
                  </div>
                )}
              </div>
              {isUser && (
                <div className="w-7 h-7 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          )
        })}

        {loading && (
          <div className="flex gap-3 justify-start items-center text-neutral-600 text-xs">
            <div className="w-7 h-7 rounded-full bg-neutral-900 text-neutral-50 flex items-center justify-center">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-neutral-200 rounded-lg px-4 py-2.5 flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-700" />
              <span>Analyzing SEIRD dynamics…</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {messages.length <= 2 && (
        <div className="px-4 py-2.5 bg-neutral-100 border-t border-neutral-200 flex gap-2 overflow-x-auto text-xs">
          {promptSuggestions.map((prompt, i) => (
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

      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-neutral-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about epidemiology, R₀, or outbreak interventions…"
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
