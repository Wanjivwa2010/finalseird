import React, { useMemo, useState } from 'react'
import { useLanguage } from '../../lib/i18n.jsx'

const FIRST_AID_GUIDES = [
  {
    title: 'Severe bleeding',
    urgency: 'Call emergency / go to hospital',
    steps: [
      'Apply firm, continuous direct pressure on the wound using a clean cloth or sterile gauze.',
      'Do not remove the first soaked cloth; layer fresh cloth firmly on top.',
      'Keep the person lying flat and warm while arranging immediate transport to an emergency department.',
    ],
  },
  {
    title: 'Suspected malaria danger signs',
    urgency: 'Immediate clinic or hospital test & treatment',
    steps: [
      'Watch for repeated vomiting, inability to drink, severe weakness, dark urine, yellowing eyes, or convulsions.',
      'Obtain a malaria rapid diagnostic test (RDT) or microscopy immediately—never rely on unverified herbal teas.',
      'Ensure prescribed Artemisinin-based Combination Therapy (ACT) is completed as directed.',
    ],
  },
  {
    title: 'Acute watery diarrhea & dehydration',
    urgency: 'Start ORS immediately; hospital if lethargic',
    steps: [
      'Begin small, frequent sips of Oral Rehydration Solution (ORS) immediately after every loose stool.',
      'Continue breastfeeding infants and offering soft, clean foods once vomiting settles.',
      'Seek urgent IV care if eyes look sunken, no tears when crying, dry mouth, or unable to keep fluids down.',
    ],
  },
  {
    title: 'Minor thermal burns',
    urgency: 'Cool immediately; seek care for blisters/face/hands',
    steps: [
      'Hold the burned area under cool (not ice-cold) running clean water for 15–20 minutes.',
      'Remove rings or tight clothing gently before swelling begins; never apply butter, oil, or toothpaste.',
      'Cover loosely with clean cling film or sterile non-stick dressing; seek hospital care for deep or large burns.',
    ],
  },
  {
    title: 'Choking (conscious adult or child > 1 yr)',
    urgency: 'Immediate airway action',
    steps: [
      'Encourage forceful coughing if the person can breathe or speak weakly.',
      'If unable to breathe or cough, deliver 5 firm back blows between the shoulder blades followed by 5 abdominal thrusts.',
      'Repeat cycles until the object clears or emergency responders take over.',
    ],
  },
  {
    title: 'Febrile convulsions (high fever seizure)',
    urgency: 'Protect airway & bring to clinic immediately',
    steps: [
      'Place the child gently on their side on a soft surface away from hard objects; do NOT restrain limbs or put anything in their mouth.',
      'Time the seizure; if it lasts longer than 5 minutes, rush to the nearest emergency hospital.',
      'Remove excess heavy blankets and seek prompt clinical evaluation for the underlying fever cause.',
    ],
  },
]

const WELLNESS_QUESTIONS = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Feeling nervous, anxious, or on edge',
  'Unable to stop or control worrying',
]

export default function GuidesTab() {
  const { t } = useLanguage()
  const [orsWeightKg, setOrsWeightKg] = useState('18')
  const [lmpDate, setLmpDate] = useState('')
  const [wellnessScores, setWellnessScores] = useState([0, 0, 0, 0])

  const pregnancyCalc = useMemo(() => {
    if (!lmpDate) return null
    const lmp = new Date(lmpDate)
    if (Number.isNaN(lmp.getTime())) return null
    const diffDays = Math.floor((Date.now() - lmp.getTime()) / 86400000)
    if (diffDays < 0 || diffDays > 310) return null
    const weeks = Math.floor(diffDays / 7)
    const remDays = diffDays % 7
    const edd = new Date(lmp.getTime() + 280 * 86400000)
    const trimester = weeks < 13 ? '1st Trimester' : weeks < 28 ? '2nd Trimester' : '3rd Trimester'
    return { weeks, remDays, edd: edd.toLocaleDateString(), trimester }
  }, [lmpDate])

  const wellnessTotal = wellnessScores.reduce((a, b) => a + b, 0)
  const orsMinMl = Math.round((parseFloat(orsWeightKg) || 15) * 75)

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-6">
        <div className="health-card p-6 space-y-4">
          <h2 className="font-display font-bold text-base text-[var(--text)]">
            {t('guides_ors_title')}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Estimate mild-to-moderate dehydration Oral Rehydration Solution (ORS) volume over the
            first 4 hours (~75 mL/kg).
          </p>
          <div>
            <label className="field-label">Body weight (kg)</label>
            <input type="number" min="3" max="150" value={orsWeightKg} onChange={(e) => setOrsWeightKg(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-1">
            <span className="text-[11px] font-mono text-[var(--text-subtle)] block">4-hour target volume</span>
            <span className="font-display font-bold text-2xl text-[var(--accent)] tabular-nums">
              {orsMinMl.toLocaleString()} mL
            </span>
            <p className="text-xs text-[var(--text-muted)] pt-1">
              Give in small frequent sips or teaspoons every 2–3 minutes. Seek emergency IV fluids if vomiting persistently or drowsy.
            </p>
          </div>
        </div>

        <div className="health-card p-6 space-y-4">
          <h2 className="font-display font-bold text-base text-[var(--text)]">
            {t('guides_antenatal_title')}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Enter the first day of the last menstrual period (LMP) to estimate gestational age and antenatal check-up timing.
          </p>
          <div>
            <label className="field-label">Last menstrual period (LMP)</label>
            <input type="date" value={lmpDate} onChange={(e) => setLmpDate(e.target.value)} className="field-input font-mono" />
          </div>
          {pregnancyCalc ? (
            <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl space-y-1.5 text-xs">
              <div className="font-display font-bold text-xl text-[var(--text)] tabular-nums">
                {pregnancyCalc.weeks} weeks, {pregnancyCalc.remDays} days
              </div>
              <p className="font-medium text-[var(--accent)]">{pregnancyCalc.trimester}</p>
              <p className="text-[var(--text-muted)] tabular-nums">
                Estimated due date: <strong>{pregnancyCalc.edd}</strong>
              </p>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-subtle)]">
              Select a valid LMP date within the last 44 weeks to calculate gestational progress.
            </p>
          )}
        </div>

        <div className="health-card p-6 space-y-4">
          <h2 className="font-display font-bold text-base text-[var(--text)]">
            {t('guides_wellness_title')}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">Over the last 2 weeks, how often have you felt bothered by:</p>
          <div className="space-y-3 text-xs">
            {WELLNESS_QUESTIONS.map((q, idx) => (
              <div key={q} className="space-y-1">
                <label className="text-[var(--text)] font-medium block">{q}</label>
                <select
                  value={wellnessScores[idx]}
                  onChange={(e) => {
                    const val = Number(e.target.value)
                    setWellnessScores((prev) => prev.map((v, i) => (i === idx ? val : v)))
                  }}
                  className="field-input text-xs py-1.5"
                >
                  <option value={0}>0 — Not at all</option>
                  <option value={1}>1 — Several days</option>
                  <option value={2}>2 — More than half the days</option>
                  <option value={3}>3 — Nearly every day</option>
                </select>
              </div>
            ))}
          </div>
          <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl text-xs space-y-1">
            <div className="font-semibold text-[var(--text)] tabular-nums">Score: {wellnessTotal} / 12</div>
            <p className="text-[var(--text-muted)]">
              {wellnessTotal >= 6
                ? 'Elevated stress/mood score — consider speaking with a clinician or counselor at a nearby clinic.'
                : 'Low screening score — continue supportive rest, movement, and social connection.'}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-display font-bold text-lg text-[var(--text)]">
          {t('guides_firstaid_title')}
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FIRST_AID_GUIDES.map((g) => (
            <article key={g.title} className="health-card p-5 space-y-3">
              <div className="space-y-1">
                <span className="status-badge status-badge--danger">{g.urgency}</span>
                <h3 className="font-display font-bold text-base text-[var(--text)] pt-1">
                  {g.title}
                </h3>
              </div>
              <ol className="space-y-2 text-xs text-[var(--text-muted)] list-decimal pl-4 leading-relaxed">
                {g.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
