import React, { useState } from 'react'
import {
  Thermometer,
  Droplets,
  Wind,
  HeartPulse,
  Baby,
  Heart,
  Leaf,
  AlertOctagon,
  ArrowLeft,
  Send,
  X,
} from 'lucide-react'
import { useLanguage } from '../lib/i18n.jsx'

const SYMPTOM_CARDS = [
  {
    id: 'fever',
    icon: Thermometer,
    specialty: 'infectious_disease',
    danger: false,
    labels: {
      en: 'Fever & Malaria',
      bem: 'Impepo & Malaria',
      nya: 'Malungo & Malaria',
      toi: 'Impeyo & Malaria',
      loz: 'Malungo & Malaria',
    },
    sub: {
      en: 'Chills, body ache, headache',
      bem: 'Ukutenta, ukukalipa umubili',
      nya: 'Kuzizira, kupweteka thupi',
      toi: 'Kutenta, kucisa mubili',
      loz: 'Cisa, butuku mwa mubili',
    },
    basePrompt: 'fever, chills, and headache (possible malaria warning signs)',
  },
  {
    id: 'diarrhea',
    icon: Droplets,
    specialty: 'general_medicine',
    danger: false,
    labels: {
      en: 'Diarrhea & ORS',
      bem: 'Ukupolomya & ORS',
      nya: 'Kutsegula m’mimba & ORS',
      toi: 'Kuzwa mwida & ORS',
      loz: 'Musululo & ORS',
    },
    sub: {
      en: 'Fluid loss & safe mixing',
      bem: 'Amenshi ya ORS',
      nya: 'Kusakaniza ORS',
      toi: 'Maanzi a ORS',
      loz: 'Mezi a ORS',
    },
    basePrompt: 'watery diarrhea and oral rehydration (WHO ORS mixing and dosing)',
  },
  {
    id: 'cough',
    icon: Wind,
    specialty: 'general_medicine',
    danger: false,
    labels: {
      en: 'Cough & Breathing',
      bem: 'Icikohola & Umweo',
      nya: 'Chifuwa & Kupuma',
      toi: 'Kukosola & Kuyooya',
      loz: 'Sifuba & Ku buyela',
    },
    sub: {
      en: 'Flu, chest, TB screen',
      bem: 'Icikohola, cifuba, TB',
      nya: 'Chifuwa, TB',
      toi: 'Kukosola, TB',
      loz: 'Sifuba, TB',
    },
    basePrompt: 'cough and respiratory symptoms (flu, asthma, or TB screening guidance)',
  },
  {
    id: 'bp',
    icon: HeartPulse,
    specialty: 'chronic_care',
    danger: false,
    labels: {
      en: 'Blood Pressure',
      bem: 'Blood Pressure (BP)',
      nya: 'Blood Pressure (BP)',
      toi: 'Blood Pressure (BP)',
      loz: 'Blood Pressure (BP)',
    },
    sub: {
      en: 'Check reading or dizziness',
      bem: 'Pimeniko BP',
      nya: 'Yesani BP',
      toi: 'Langa BP',
      loz: 'Tatuba BP',
    },
    basePrompt: 'high blood pressure / hypertension reading guidance (e.g. 146/92 mmHg)',
  },
  {
    id: 'child',
    icon: Baby,
    specialty: 'pediatrics',
    danger: false,
    labels: {
      en: 'Child Under-5',
      bem: 'Umwana Under-5',
      nya: 'Mwana Under-5',
      toi: 'Mwana Under-5',
      loz: 'Mwana Under-5',
    },
    sub: {
      en: 'Vaccines & infant fever',
      bem: 'Amafoni ya bana & impepo',
      nya: 'Katemera & malungo',
      toi: 'Majekiseni & impeyo',
      loz: 'Likatemera & malungo',
    },
    basePrompt: 'Under-5 child health, immunization schedule, and infant fever warning signs',
  },
  {
    id: 'maternal',
    icon: Heart,
    specialty: 'maternal_health',
    danger: false,
    labels: {
      en: 'Pregnancy Care',
      bem: 'Ukusunga Ifumo',
      nya: 'Uchembere / Mimba',
      toi: 'Kulanga Bamakaintu',
      loz: 'Pabalelo ya Ba Ba Itwezi',
    },
    sub: {
      en: 'Antenatal danger signs',
      bem: 'Ifishibilo fya bwangu',
      nya: 'Zizindikiro zoopsa',
      toi: 'Zitondezyo zyakufwambaana',
      loz: 'Lisupo za ka putako',
    },
    basePrompt: 'pregnancy and antenatal warning signs requiring clinic review',
  },
  {
    id: 'herbal',
    icon: Leaf,
    specialty: 'herbal_safety',
    danger: false,
    labels: {
      en: 'Herbal Safety',
      bem: 'Imiti ya Fimenwa',
      nya: 'Mankhwala Azitsamba',
      toi: 'Misamu ya Cisiko',
      loz: 'Milyani ya Sizo',
    },
    sub: {
      en: 'Ginger, moringa & meds',
      bem: 'Ginger, moringa & imiti',
      nya: 'Ginger, moringa & mankhwala',
      toi: 'Ginger, moringa & misamu',
      loz: 'Ginger, moringa & milyani',
    },
    basePrompt: 'Is ginger, garlic, turmeric, or moringa safe alongside daily blood pressure, malaria, or aspirin medicine?',
  },
  {
    id: 'emergency',
    icon: AlertOctagon,
    specialty: 'general_medicine',
    danger: true,
    labels: {
      en: 'Emergency Signs',
      bem: 'Ubusanso bwa Bwangu',
      nya: 'Zizindikiro Zachangu',
      toi: 'Ntenda Yakufwambaana',
      loz: 'Kozi ya Ka Putako',
    },
    sub: {
      en: 'Chest pain, bleeding, faint',
      bem: 'Cifuba, mulopa, ukufwa',
      nya: 'Chifuwa, magazi, kukomoka',
      toi: 'Camba, bulowa, kukomoka',
      loz: 'Sifuba, mali, ku wa',
    },
    basePrompt: 'chest pain, difficulty breathing, severe bleeding, or seizure emergency warning steps',
  },
]

const DURATIONS = [
  { id: 'today', label: 'Started today' },
  { id: '2-3', label: '2–3 days' },
  { id: 'week', label: '4–7 days' },
  { id: 'long', label: 'Over 1 week' },
]

const SEVERITIES = [
  { id: 'mild', label: 'Mild' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'severe', label: 'Severe' },
]

export function SymptomQuickCards({ onSubmitPrompt, onClose }) {
  const { lang, t } = useLanguage()
  const [selectedCard, setSelectedCard] = useState(null)
  const [duration, setDuration] = useState('2-3')
  const [severity, setSeverity] = useState('moderate')

  const handleCardClick = (card) => {
    if (card.id === 'emergency' || card.id === 'herbal' || card.id === 'child') {
      onSubmitPrompt(card.basePrompt, card.specialty)
      setSelectedCard(null)
      return
    }
    setSelectedCard(card)
  }

  const handleConfirm = () => {
    if (!selectedCard) return
    const durLabel = DURATIONS.find((d) => d.id === duration)?.label || '2–3 days'
    const sevLabel = SEVERITIES.find((s) => s.id === severity)?.label || 'Moderate'
    const prompt = `I need guidance about ${selectedCard.basePrompt}. Duration: ${durLabel}. Severity: ${sevLabel}. What should I check and when should I visit a Zambian clinic?`
    onSubmitPrompt(prompt, selectedCard.specialty)
    setSelectedCard(null)
  }

  if (selectedCard) {
    const Icon = selectedCard.icon
    const label = selectedCard.labels[lang] || selectedCard.labels.en
    return (
      <div className="p-3 sm:p-4 bg-[var(--surface-muted)] border-t border-[var(--border)] space-y-3 max-h-[42dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text)] min-w-0">
            <button
              type="button"
              onClick={() => setSelectedCard(null)}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md hover:bg-[var(--surface)] text-[var(--text-muted)] shrink-0"
              aria-label="Back to symptom cards"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Icon className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate">{label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-mono text-[var(--text-subtle)]">Step 2 of 2</span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-md text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--surface)]"
                aria-label="Hide symptom cards"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              How long?
            </span>
            <div className="flex flex-wrap gap-1.5">
              {DURATIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDuration(d.id)}
                  className={`px-2.5 py-1.5 min-h-[34px] rounded-md border text-[11px] font-medium transition-colors ${
                    duration === d.id
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              How severe?
            </span>
            <div className="flex flex-wrap gap-1.5">
              {SEVERITIES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSeverity(s.id)}
                  className={`px-2.5 py-1.5 min-h-[34px] rounded-md border text-[11px] font-medium transition-colors ${
                    severity === s.id
                      ? s.id === 'severe'
                        ? 'bg-[var(--danger)] text-white border-[var(--danger)]'
                        : 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setSelectedCard(null)}
            className="btn-secondary !min-h-[36px] text-xs !py-1.5 !px-3"
          >
            Back
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="btn-primary !min-h-[36px] text-xs !py-1.5 !px-3.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Check guidance</span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="px-3 sm:px-6 py-2.5 sm:py-3 bg-[var(--surface-muted)] border-t border-[var(--border)] max-h-[38dvh] overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono text-[var(--text-subtle)]">
            {t('doctor_cards_heading')}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-md text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors"
              aria-label="Hide symptom cards"
            >
              <span>Hide</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {SYMPTOM_CARDS.map((card) => {
            const Icon = card.icon
            const label = card.labels[lang] || card.labels.en
            const sub = card.sub[lang] || card.sub.en
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(card)}
                className={`text-left p-2.5 rounded-lg border transition-colors min-h-[44px] flex items-start gap-2 ${
                  card.danger
                    ? 'bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.25)] hover:border-[var(--danger)] text-[var(--danger)]'
                    : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    card.danger ? 'text-[var(--danger)]' : 'text-[var(--accent)]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold leading-tight truncate">{label}</div>
                  <div
                    className={`text-[11px] leading-tight mt-0.5 truncate ${
                      card.danger ? 'text-[var(--danger)]/80' : 'text-[var(--text-subtle)]'
                    }`}
                  >
                    {sub}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
