import React, { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Stethoscope,
  Send,
  RefreshCw,
  AlertTriangle,
  User,
  ClipboardList,
  PhoneCall,
  Trash2,
  PanelLeft,
  SlidersHorizontal,
  X,
  LayoutGrid,
  Square,
  Copy,
  Check,
} from 'lucide-react'
import { generateLocalDoctorReply } from '../lib/localDoctorBot.js'
import { streamSentinelAI } from '../lib/aiClient.js'
import { useLanguage } from '../lib/i18n.jsx'
import { useAuth } from '../lib/AuthContext.jsx'
import { getFamilyProfiles } from '../lib/offlineStores.js'
import { SymptomQuickCards } from '../components/SymptomQuickCards.jsx'
import { ChatMessageContent } from '../components/ChatMessageContent.jsx'

const SPECIALTIES = [
  { id: 'general_medicine', label: 'General medicine' },
  { id: 'pediatrics', label: 'Pediatrics & child care' },
  { id: 'maternal_health', label: 'Maternal & antenatal' },
  { id: 'infectious_disease', label: 'Fever & infectious care' },
  { id: 'chronic_care', label: 'Blood pressure & diabetes' },
  { id: 'herbal_safety', label: 'Herbal & remedy safety' },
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

  const greetingMessage = {
    role: 'assistant',
    content: t('doctor_greeting'),
  }
  const historyStorageKey = `sentinel_local_doctor_history_v1_${user?.uid || 'guest'}`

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
    return [greetingMessage]
  })
  const [input, setInput] = useState(prefill)
  const [loading, setLoading] = useState(false)
  const [streamingMsgId, setStreamingMsgId] = useState(null)
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [showCards, setShowCards] = useState(() => messages.length <= 1)
  const [copiedIdx, setCopiedIdx] = useState(null)
  const endRef = useRef(null)
  const abortRef = useRef(null)
  const textareaRef = useRef(null)

  const handleCopy = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIdx(idx)
      setTimeout(() => setCopiedIdx(null), 1600)
    } catch {
      // ignore clipboard errors
    }
  }

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [input])

  useEffect(() => {
    if (!mobileDrawerOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mobileDrawerOpen])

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
    setMessages([{ role: 'assistant', content: t('doctor_greeting') }])
  }, [historyStorageKey])

  // Refresh greeting text if language changes and user hasn't started chatting yet
  useEffect(() => {
    if (messages.length === 1 && messages[0].role === 'assistant') {
      setMessages([{ role: 'assistant', content: t('doctor_greeting') }])
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(historyStorageKey, JSON.stringify(messages.slice(-40)))
    } catch {
      // ignore
    }
  }, [messages, historyStorageKey])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function submitText(text, overrideSpecialty) {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    const activeSpecialty = overrideSpecialty || specialty
    if (overrideSpecialty) setSpecialty(overrideSpecialty)

    const userMessage = { role: 'user', content: trimmed }
    const nextMessages = [...messages, userMessage]
    const placeholderId = `doc-${Date.now()}`
    setMessages(nextMessages)
    setInput('')
    setShowCards(false)
    setLoading(true)
    setStreamingMsgId(null)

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

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const { reply, model } = await streamSentinelAI({
        endpoint: '/api/ai/doctor',
        payload: {
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          specialty: activeSpecialty,
          patientProfile,
          language: lang,
        },
        signal: controller.signal,
        onChunk: (partial) => {
          setStreamingMsgId(placeholderId)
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
                modelUsed: 'Sentinel AI Doctor',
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
              ? {
                  ...m,
                  content: reply,
                  modelUsed: model ? `Sentinel AI (${model})` : 'Sentinel AI Doctor',
                }
              : m
          )
        }
        return [
          ...prev,
          {
            id: placeholderId,
            role: 'assistant',
            content: reply,
            modelUsed: model ? `Sentinel AI (${model})` : 'Sentinel AI Doctor',
          },
        ]
      })
    } catch (err) {
      if (err?.name === 'AbortError') return
      const reply = generateLocalDoctorReply({
        messages: nextMessages,
        specialty: activeSpecialty,
        patientProfile,
        language: lang,
      })
      setMessages((prev) => {
        const cleaned = prev.filter((m) => m.id !== placeholderId)
        return [
          ...cleaned,
          {
            id: placeholderId,
            role: 'assistant',
            content: reply,
            modelUsed: 'Local Health Chatbot (Built-in Offline Engine)',
          },
        ]
      })
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      setStreamingMsgId(null)
      setLoading(false)
    }
  }

  function handleStop() {
    abortRef.current?.abort()
    abortRef.current = null
    setStreamingMsgId(null)
    setLoading(false)
  }

  function handleSend(e) {
    if (e) e.preventDefault()
    submitText(input)
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submitText(input)
    }
  }

  function handleClearChat() {
    abortRef.current?.abort()
    abortRef.current = null
    setStreamingMsgId(null)
    setLoading(false)
    setMessages([{ role: 'assistant', content: t('doctor_greeting') }])
    setShowCards(true)
  }

  const sidebarContent = (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-normal text-lg tracking-tight text-[var(--text)]">
          {t('doctor_title')}
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
          {t('doctor_subtitle')}
        </p>
      </div>

      <div className="bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] rounded p-3.5 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
          <p className="text-xs text-[var(--danger)] leading-relaxed">
            {t('emergency_banner')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['991', '992', '112'].map((num) => (
            <a
              key={num}
              href={`tel:${num}`}
              className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg bg-[var(--surface)] border border-[rgba(var(--danger-rgb),0.28)] text-[var(--danger)] text-xs font-mono font-semibold hover:bg-[var(--danger-soft)] transition-colors"
            >
              <PhoneCall className="w-3 h-3" />
              <span>{num}</span>
            </a>
          ))}
          <Link
            to="/hospitals"
            className="btn-secondary !min-h-[38px] !py-1.5 !px-3 text-xs !text-[var(--danger)]"
          >
            {t('nav_hospitals')}
          </Link>
        </div>
      </div>

      {user ? (
        <div className="space-y-3.5 pt-2 border-t border-[var(--border)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-normal text-sm text-[var(--text)]">
              Patient context
            </h2>
            <span className="text-[11px] font-mono text-[var(--text-subtle)]">Optional</span>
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
              onClick={() => setMobileDrawerOpen(false)}
              className="text-xs text-[var(--accent)] hover:underline inline-flex items-center gap-1.5 font-medium"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Edit medical &amp; family profile</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-[var(--border)] space-y-2.5">
          <h2 className="font-display font-normal text-sm text-[var(--text)]">
            Personal patient context
          </h2>
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            Ask general symptom questions right away or tap a quick symptom card. Sign in to attach saved allergies, medications, or family profiles.
          </p>
          <Link
            to="/login"
            onClick={() => setMobileDrawerOpen(false)}
            className="btn-secondary w-full text-xs"
          >
            Log in to use saved profile
          </Link>
        </div>
      )}
    </div>
  )

  const showWaitingSpinner = loading && !streamingMsgId

  return (
    <div className="flex-1 min-h-0 w-full flex bg-[var(--bg)] overflow-hidden relative">
      {/* Desktop collapsible sidebar */}
      {desktopSidebarOpen && (
        <aside className="hidden lg:flex w-[300px] xl:w-[320px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] flex-col min-h-0 overflow-y-auto p-5">
          {sidebarContent}
        </aside>
      )}

      {/* Mobile / tablet slide-over drawer */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close patient context drawer"
              className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              aria-label="Patient context and emergency info"
              className="relative z-10 w-[min(340px,88vw)] h-full bg-[var(--surface)] border-r border-[var(--border)] shadow-xl flex flex-col"
            >
              <div className="h-14 px-4 border-b border-[var(--border)] flex items-center justify-between shrink-0">
                <span className="font-display font-normal text-sm text-[var(--text)]">
                  Context &amp; Emergency
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]"
                  aria-label="Close drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{sidebarContent}</div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Full-screen chat pane */}
      <section className="flex-1 min-w-0 min-h-0 flex flex-col bg-[var(--bg)]">
        {/* Slim single-row chat toolbar */}
        <header className="min-h-[52px] px-3 sm:px-5 py-1.5 border-b border-white/10 bg-[#1F3D2B] dark:bg-[#0D1912] text-[#EDE6DB] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen((v) => !v)}
              title={desktopSidebarOpen ? 'Expand chat full width' : 'Show patient context sidebar'}
              aria-label={desktopSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden lg:inline-flex min-w-[38px] min-h-[38px] items-center justify-center rounded-lg text-neutral-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open patient context and emergency info"
              className="lg:hidden inline-flex min-w-[42px] min-h-[42px] items-center justify-center rounded-lg text-neutral-200 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>

            <div className="w-8 h-8 rounded bg-[var(--accent)] text-[#EDE6DB] flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-normal text-sm text-neutral-50 truncate leading-tight">
                {t('doctor_title')}
              </h2>
              <p className="text-[11px] text-neutral-300 truncate hidden sm:block leading-tight">
                Offline-ready triage, blood pressure, remedies &amp; clinic guidance
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              aria-label="Clinical focus"
              className="text-xs bg-white/10 border border-white/15 text-[#EDE6DB] rounded px-2 py-2 min-h-[40px] max-w-[138px] sm:max-w-[200px] truncate focus:outline-none focus:border-[#C9A227]"
            >
              {SPECIALTIES.map((s) => (
                <option key={s.id} value={s.id} className="text-[var(--text)] bg-[var(--surface)]">
                  {s.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleClearChat}
              title={t('doctor_clear')}
              aria-label={t('doctor_clear')}
              className="inline-flex items-center justify-center gap-1.5 min-w-[40px] min-h-[40px] px-2.5 text-xs bg-white/10 border border-white/15 text-neutral-200 hover:text-white hover:bg-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">{t('doctor_clear')}</span>
            </button>
          </div>
        </header>

        {/* Compact single-line emergency strip when sidebar is hidden */}
        <div
          className={`${
            desktopSidebarOpen ? 'lg:hidden' : ''
          } shrink-0 px-3 sm:px-5 py-1.5 bg-[var(--danger-soft)] border-b border-[rgba(185,28,28,0.18)] flex items-center justify-between gap-2 text-xs`}
        >
          <div className="flex items-center gap-1.5 text-[var(--danger)] min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate font-medium">
              {t('doctor_emergency_dial')}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {['991', '992', '112'].map((num) => (
              <a
                key={num}
                href={`tel:${num}`}
                className="inline-flex items-center gap-1 min-h-[30px] px-2 rounded-md bg-[var(--surface)] border border-[rgba(var(--danger-rgb),0.25)] text-[var(--danger)] text-[11px] font-mono font-semibold hover:bg-[var(--danger-soft)] transition-colors"
              >
                <PhoneCall className="w-2.5 h-2.5" />
                <span>{num}</span>
              </a>
            ))}
            <Link
              to="/hospitals"
              className="hidden sm:inline-flex items-center min-h-[30px] px-2 rounded-md text-[11px] font-medium text-[var(--danger)] hover:underline whitespace-nowrap"
            >
              {t('nav_hospitals')}
            </Link>
          </div>
        </div>

        {/* Scrollable full-bleed message canvas */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
          <div className="max-w-3xl lg:max-w-4xl mx-auto w-full px-3.5 sm:px-6 py-4 sm:py-6 space-y-4">
            {messages.map((m, idx) => {
              const isUser = m.role === 'user'
              return (
                <motion.div
                  key={m.id || idx}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className={`flex gap-2.5 sm:gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1F3D2B] dark:bg-[var(--surface-muted)] dark:border dark:border-[var(--border-strong)] text-[#EDE6DB] flex items-center justify-center shrink-0 mt-0.5">
                      <Stethoscope className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[90%] sm:max-w-[80%] rounded-md px-4 sm:px-5 py-3 sm:py-3.5 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-[#1F3D2B] dark:bg-[var(--accent)] text-[#EDE6DB]'
                        : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]'
                    }`}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-wrap break-words font-body text-sm">
                        {m.content}
                      </div>
                    ) : (
                      <ChatMessageContent content={m.content} />
                    )}
                    {!isUser && (m.modelUsed || idx > 0) && (
                      <div className="mt-3 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-subtle)]">
                        <span className="truncate">{m.modelUsed || 'Sentinel AI Doctor'}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(m.content, idx)}
                          className="inline-flex items-center gap-1 font-body font-medium hover:text-[var(--text)] shrink-0 transition-colors"
                          aria-label="Copy response"
                        >
                          {copiedIdx === idx ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  )}
                </motion.div>
              )
            })}

            {showWaitingSpinner && (
              <div className="flex gap-2.5 sm:gap-3 justify-start items-center text-[var(--text-muted)] text-xs">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#1F3D2B] dark:bg-[var(--surface-muted)] dark:border dark:border-[var(--border-strong)] text-[#EDE6DB] flex items-center justify-center shrink-0">
                  <Stethoscope className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </div>
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-md rounded-bl-md px-4 py-2.5 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--accent)] shrink-0" />
                  <span>Reviewing symptoms and clinical guidance…</span>
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>
        </div>

        {/* Toggleable guided symptom tap-cards */}
        {showCards && (
          <div className="shrink-0">
            <SymptomQuickCards
              onSubmitPrompt={(promptText, nextSpecialty) => submitText(promptText, nextSpecialty)}
              onClose={() => setShowCards(false)}
            />
          </div>
        )}

        {/* Full-width pinned bottom composer */}
        <form
          onSubmit={handleSend}
          className="shrink-0 bg-[var(--surface)] border-t border-[var(--border)] px-3 sm:px-6 py-2.5 sm:py-3"
        >
          <div className="max-w-3xl lg:max-w-4xl mx-auto flex items-end gap-2">
            <button
              type="button"
              onClick={() => setShowCards((v) => !v)}
              title="Toggle symptom quick cards"
              aria-label="Toggle symptom quick cards"
              aria-expanded={showCards}
              className={`min-w-[44px] min-h-[44px] px-2.5 rounded border inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors shrink-0 ${
                showCards
                  ? 'bg-[var(--accent-soft)] border-[rgba(var(--accent-rgb),0.3)] text-[var(--accent-hover)]'
                  : 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">Symptoms</span>
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('doctor_placeholder')}
              aria-label={t('doctor_placeholder')}
              className="flex-1 min-w-0 field-input !min-h-[44px] max-h-32 py-2.5 px-3.5 text-sm resize-none leading-snug"
              disabled={loading}
            />

            {loading ? (
              <button
                type="button"
                onClick={handleStop}
                aria-label="Stop response"
                className="btn-secondary !min-w-[44px] !min-h-[44px] !px-3 sm:!px-4 text-xs shrink-0 !text-[var(--danger)]"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label={t('doctor_send')}
                className="btn-primary !min-w-[44px] !min-h-[44px] !px-3 sm:!px-4 text-xs shrink-0"
              >
                <span className="hidden sm:inline">{t('doctor_send')}</span>
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  )
}
