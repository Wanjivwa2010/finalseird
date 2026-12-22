import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Lock, Plus, Trash2 } from 'lucide-react'
import { saveHealthRecord } from '../../lib/firestoreDb.js'
import {
  addReminder,
  toggleReminder,
  deleteReminder,
  triggerBrowserReminder,
} from '../../lib/offlineStores.js'
import { useLanguage } from '../../lib/i18n.jsx'

const VACCINE_PRESETS = [
  'BCG (Birth tuberculosis)',
  'OPV / Polio booster',
  'Pentavalent (DTP-HepB-Hib)',
  'Measles-Rubella (MR)',
  'Tetanus Toxoid (Td / Maternal)',
  'Yellow Fever',
  'Hepatitis B adult series',
  'Seasonal Influenza',
]

export default function MedsRemindersTab({
  user,
  activeMember,
  medLogs,
  reminders,
  setReminders,
  onRecordAdded,
  onDeleteRecord,
  setStatusMsg,
  setErrorMsg,
}) {
  const { t } = useLanguage()
  const [medType, setMedType] = useState('medication')
  const [medName, setMedName] = useState('')
  const [medDosage, setMedDosage] = useState('')
  const [medSchedule, setMedSchedule] = useState('Once daily with food')
  const [remTitle, setRemTitle] = useState('')
  const [remTime, setRemTime] = useState('08:00')

  const handleSaveMedication = async (e) => {
    e.preventDefault()
    setStatusMsg('')
    setErrorMsg('')
    if (!user) {
      setErrorMsg('Please sign in to save personal medication schedules.')
      return
    }
    if (!medName.trim()) return
    try {
      const saved = await saveHealthRecord(user.uid, {
        record_type: 'medication',
        title: `${medName.trim()} (${activeMember?.name})`,
        summary: `${medType === 'vaccine' ? 'Immunization' : 'Medication'} · ${
          medDosage.trim() || 'Standard dose'
        } · ${medSchedule}`,
        data: {
          memberId: activeMember?.id,
          entryType: medType,
          dosage: medDosage.trim(),
          schedule: medSchedule,
        },
      })
      onRecordAdded(saved)
      setMedName('')
      setMedDosage('')
      setStatusMsg('Schedule entry saved.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  const handleAddReminder = (e) => {
    e.preventDefault()
    if (!user?.uid || !remTitle.trim()) return
    const next = addReminder(user.uid, {
      title: remTitle,
      time: remTime,
      memberName: activeMember?.name,
    })
    setReminders(next)
    setRemTitle('')
    setStatusMsg('Medication / clinic reminder added.')
  }

  const handleTestBrowserNotification = async () => {
    const res = await triggerBrowserReminder(
      'Sentinel Health Reminder',
      `Reminder active for ${activeMember?.name || 'Primary Member'}. Check your scheduled dose or clinic visit.`
    )
    if (res.ok) setStatusMsg('Test notification dispatched to your browser.')
    else setErrorMsg(res.reason)
  }

  if (!user) {
    return (
      <div className="health-card p-6 sm:p-8 max-w-lg mx-auto space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-[var(--text)]">
              Account required for medications &amp; reminders
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Personal medication schedules, immunization logs, and dose reminders are only
              accessible when signed in to an account.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/login" className="btn-primary text-xs">
            Log in
          </Link>
          <Link to="/signup" className="btn-secondary text-xs">
            Create free account
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-5">
        <form onSubmit={handleSaveMedication} className="health-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[var(--text)]">
            {t('meds_heading')}
          </h2>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMedType('medication')}
              className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-medium border ${
                medType === 'medication'
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
              }`}
            >
              {t('meds_type_med')}
            </button>
            <button
              type="button"
              onClick={() => setMedType('vaccine')}
              className={`min-h-[44px] py-2 px-3 rounded-xl text-xs font-medium border ${
                medType === 'vaccine'
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)]'
              }`}
            >
              {t('meds_type_vaccine')}
            </button>
          </div>

          {medType === 'vaccine' && (
            <div>
              <label className="field-label">Quick vaccine preset</label>
              <select onChange={(e) => setMedName(e.target.value)} value="" className="field-input text-xs">
                <option value="">Choose standard vaccine…</option>
                {VACCINE_PRESETS.map((vp) => (
                  <option key={vp} value={vp}>{vp}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="field-label">{medType === 'vaccine' ? 'Vaccine name' : 'Medication name'}</label>
            <input type="text" required value={medName} onChange={(e) => setMedName(e.target.value)} placeholder={medType === 'vaccine' ? 'e.g. Measles-Rubella Dose 2' : 'e.g. Metformin 500mg'} className="field-input" />
          </div>

          <div>
            <label className="field-label">{medType === 'vaccine' ? 'Dose number / clinic' : 'Dosage'}</label>
            <input type="text" value={medDosage} onChange={(e) => setMedDosage(e.target.value)} placeholder={medType === 'vaccine' ? 'e.g. Dose 1 — Under-5 clinic' : 'e.g. 1 tablet'} className="field-input" />
          </div>

          <div>
            <label className="field-label">Schedule / Due date</label>
            <input type="text" value={medSchedule} onChange={(e) => setMedSchedule(e.target.value)} className="field-input" />
          </div>

          <button type="submit" className="btn-primary w-full text-xs">
            <Plus className="w-4 h-4" />
            <span>{t('meds_save_btn')}</span>
          </button>
        </form>

        <form onSubmit={handleAddReminder} className="health-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              {t('meds_alert_heading')}
            </h3>
            <button type="button" onClick={handleTestBrowserNotification} className="text-xs font-medium text-[var(--accent)] hover:underline">
              Test browser alert
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="field-label">Alert label</label>
              <input className="field-input" required value={remTitle} onChange={(e) => setRemTitle(e.target.value)} placeholder="e.g. Coartem evening dose" />
            </div>
            <div>
              <label className="field-label">Time</label>
              <input type="time" className="field-input font-mono" value={remTime} onChange={(e) => setRemTime(e.target.value)} />
            </div>
          </div>
          <button type="submit" className="btn-secondary w-full text-xs">
            <Bell className="w-4 h-4 text-[var(--accent)]" />
            <span>{t('meds_add_alert_btn')}</span>
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-5">
        <div className="health-card p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[var(--text)]">
            {t('meds_reminders_title')} ({reminders.length})
          </h3>
          {reminders.length === 0 ? (
            <p className="text-xs text-[var(--text-subtle)]">No reminders configured yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
              {reminders.map((rem) => (
                <div key={rem.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{rem.title}</p>
                    <p className="font-mono text-[var(--text-subtle)] tabular-nums">
                      {rem.time} · {rem.memberName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReminders(toggleReminder(user.uid, rem.id))}
                      className={`status-badge cursor-pointer ${rem.active ? 'status-badge--accent' : ''}`}
                    >
                      {rem.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReminders(deleteReminder(user.uid, rem.id))}
                      className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                      aria-label="Delete reminder"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="health-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              {t('meds_active_title')}
            </h3>
            <Link to="/remedies" className="text-xs text-[var(--accent)] hover:underline font-medium">
              Check herb interactions
            </Link>
          </div>
          {medLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-subtle)]">No medications or immunizations logged yet.</p>
          ) : (
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
              {medLogs.map((m) => (
                <div key={m.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[var(--text)] text-sm">{m.title}</p>
                    <p className="text-[var(--text-muted)] mt-0.5">{m.summary}</p>
                    <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                      Added {new Date(m.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <button type="button" onClick={() => onDeleteRecord(m.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete schedule item">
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
