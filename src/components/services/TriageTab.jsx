import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Activity, AlertTriangle, Building2, Stethoscope, Trash2 } from 'lucide-react'
import { saveHealthRecord } from '../../lib/firestoreDb.js'
import { useLanguage } from '../../lib/i18n.jsx'

const RED_FLAGS = [
  'Severe chest pain or pressure',
  'Difficulty breathing or bluish lips',
  'Confusion, seizures, or inability to wake up',
  'Heavy bleeding that will not stop',
  'Stiff neck with high fever or rash',
  'Infant under 3 months with fever ≥ 38.0°C',
]

export default function TriageTab({
  user,
  activeMember,
  triageLogs,
  loadingRecords,
  onRecordAdded,
  onDeleteRecord,
  setStatusMsg,
  setErrorMsg,
}) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [triageFocus, setTriageFocus] = useState('Fever / Infection')
  const [triageTemp, setTriageTemp] = useState('37.8')
  const [triageDays, setTriageDays] = useState('2')
  const [triageSeverity, setTriageSeverity] = useState('moderate')
  const [triageNotes, setTriageNotes] = useState('')
  const [checkedFlags, setCheckedFlags] = useState([])
  const [triageResult, setTriageResult] = useState(null)

  const toggleFlag = (flag) => {
    setCheckedFlags((prev) => (prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]))
  }

  const runTriageAssessment = async (e) => {
    e.preventDefault()
    setStatusMsg('')
    setErrorMsg('')
    const tempVal = parseFloat(triageTemp) || 37.0
    const daysVal = parseInt(triageDays, 10) || 1

    let urgency = 'Home supportive care & monitoring'
    let tier = 'low'
    let guidance =
      'Stay hydrated, rest, monitor temperature twice daily, and re-assess if symptoms persist past 48–72 hours.'

    if (checkedFlags.length > 0 || tempVal >= 40.0) {
      urgency = 'Immediate emergency care required'
      tier = 'emergency'
      guidance =
        'One or more emergency red flags or dangerously high fever detected. Go to the nearest 24/7 hospital emergency department immediately or call emergency services (991 / 992 / 112).'
    } else if (
      triageSeverity === 'severe' ||
      tempVal >= 38.5 ||
      daysVal >= 3 ||
      triageFocus === 'Fever / Infection'
    ) {
      urgency = 'Prompt clinic or doctor visit within 24 hours'
      tier = 'clinic'
      guidance =
        'Schedule a same-day or 24-hour clinic evaluation (including malaria RDT / targeted screening if fever is present).'
    }

    const assessment = {
      memberId: user ? activeMember?.id : null,
      memberName: user ? activeMember?.name : 'Session check',
      urgency,
      tier,
      guidance,
      focus: triageFocus,
      tempC: tempVal,
      days: daysVal,
      redFlags: checkedFlags,
      notes: user ? triageNotes.trim() : '',
    }
    setTriageResult(assessment)

    if (user) {
      try {
        const saved = await saveHealthRecord(user.uid, {
          record_type: 'triage',
          title: `${activeMember?.name}: ${triageFocus} — ${urgency}`,
          summary: `Temp ${tempVal}°C · ${daysVal} day(s) · Severity: ${triageSeverity}`,
          data: assessment,
        })
        onRecordAdded(saved)
        setStatusMsg('Triage assessment saved to your account health log.')
      } catch (err) {
        setErrorMsg(err.message)
      }
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={runTriageAssessment} className="lg:col-span-6 health-card p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[var(--text)]">
          {t('triage_heading')}
        </h2>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="field-label">{t('triage_symptom_group')}</label>
            <select value={triageFocus} onChange={(e) => setTriageFocus(e.target.value)} className="field-input">
              <option>Fever / Infection</option>
              <option>Cough / Respiratory</option>
              <option>Stomach / Diarrhea / Nausea</option>
              <option>Headache / Body aches</option>
              <option>Skin rash or wound</option>
              <option>Blood pressure / Chest discomfort</option>
            </select>
          </div>
          <div>
            <label className="field-label">{t('triage_severity')}</label>
            <select value={triageSeverity} onChange={(e) => setTriageSeverity(e.target.value)} className="field-input">
              <option value="mild">Mild (able to eat, drink, walk)</option>
              <option value="moderate">Moderate (limits daily activity)</option>
              <option value="severe">Severe (marked distress or weakness)</option>
            </select>
          </div>
          <div>
            <label className="field-label">{t('triage_temp')}</label>
            <input type="number" step="0.1" min="34" max="43" value={triageTemp} onChange={(e) => setTriageTemp(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div>
            <label className="field-label">{t('triage_days')}</label>
            <input type="number" min="1" max="90" value={triageDays} onChange={(e) => setTriageDays(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="field-label">{t('triage_flags_label')}</span>
          <div className="grid sm:grid-cols-2 gap-2">
            {RED_FLAGS.map((flag) => {
              const checked = checkedFlags.includes(flag)
              return (
                <label
                  key={flag}
                  className={`flex items-start gap-2 p-2.5 min-h-[44px] rounded-xl border text-xs cursor-pointer transition-colors ${
                    checked
                      ? 'bg-[var(--danger-soft)] border-[var(--danger)] text-[var(--danger)] font-medium'
                      : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text-muted)]'
                  }`}
                >
                  <input type="checkbox" checked={checked} onChange={() => toggleFlag(flag)} className="accent-red-700 mt-0.5" />
                  <span>{flag}</span>
                </label>
              )
            })}
          </div>
        </div>

        {user && (
          <div>
            <label className="field-label">Personal notes (optional)</label>
            <textarea rows={2} value={triageNotes} onChange={(e) => setTriageNotes(e.target.value)} placeholder="Any recent travel, known exposure, or medications already taken…" className="field-input" />
          </div>
        )}

        <button type="submit" className="btn-primary w-full text-xs">
          <Activity className="w-4 h-4" />
          <span>{user ? t('triage_submit') : t('triage_submit_guest')}</span>
        </button>
      </form>

      <div className="lg:col-span-6 space-y-5">
        {triageResult && (
          <div
            className={`health-card p-6 space-y-3 ${
              triageResult.tier === 'emergency'
                ? '!bg-[var(--danger-soft)] !border-[var(--danger)]'
                : triageResult.tier === 'clinic'
                ? '!bg-[var(--warning-soft)] !border-[var(--warning)]'
                : '!bg-[var(--accent-soft)] !border-[var(--accent)]'
            }`}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={`w-5 h-5 shrink-0 ${
                  triageResult.tier === 'emergency'
                    ? 'text-[var(--danger)]'
                    : triageResult.tier === 'clinic'
                    ? 'text-[var(--warning)]'
                    : 'text-[var(--accent)]'
                }`}
              />
              <h3 className="font-display font-bold text-lg text-[var(--text)]">
                {triageResult.urgency}
              </h3>
            </div>
            <p className="text-sm text-[var(--text)] leading-relaxed max-w-prose">
              {triageResult.guidance}
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  navigate('/doctor', {
                    state: {
                      prefillPrompt: `Symptom triage (${triageResult.focus}, Temp ${triageResult.tempC}°C, ${triageResult.days} days). Result: ${triageResult.urgency}. What should I ask my doctor or monitor?`,
                    },
                  })
                }
                className="btn-primary text-xs"
              >
                <Stethoscope className="w-4 h-4" />
                <span>{t('triage_discuss_btn')}</span>
              </button>
              <Link to="/hospitals" className="btn-secondary text-xs">
                <Building2 className="w-4 h-4" />
                <span>{t('triage_find_clinic_btn')}</span>
              </Link>
            </div>
          </div>
        )}

        <div className="health-card p-5 space-y-3">
          <h3 className="font-display font-bold text-base text-[var(--text)]">
            {t('triage_history_title')}
          </h3>
          {!user ? (
            <p className="text-xs text-[var(--text-muted)]">
              <Link to="/login" className="text-[var(--accent)] font-medium underline">Log in</Link> to save and view personal triage history.
            </p>
          ) : loadingRecords ? (
            <p className="text-xs font-mono text-[var(--text-subtle)]">Loading records…</p>
          ) : triageLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-subtle)]">No saved triage assessments yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
              {triageLogs.slice(0, 6).map((item) => (
                <div key={item.id} className="p-3 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{item.title}</p>
                    <p className="text-[var(--text-muted)] mt-0.5 tabular-nums">{item.summary}</p>
                    <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>
                  <button type="button" onClick={() => onDeleteRecord(item.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete record">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
