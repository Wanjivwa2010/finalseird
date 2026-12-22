import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Plus, Trash2 } from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { saveHealthRecord } from '../../lib/firestoreDb.js'
import { useLanguage } from '../../lib/i18n.jsx'

function classifyBP(sys, dia) {
  if (!sys || !dia) return { label: '—', tone: 'text-[var(--text-muted)]' }
  if (sys >= 180 || dia >= 120) return { label: 'Hypertensive crisis (urgent care)', tone: 'text-[var(--danger)]' }
  if (sys >= 140 || dia >= 90) return { label: 'High BP (Stage 2)', tone: 'text-[var(--danger)]' }
  if (sys >= 130 || dia >= 80) return { label: 'Elevated / Stage 1', tone: 'text-[var(--warning)]' }
  if (sys >= 120 && dia < 80) return { label: 'Elevated', tone: 'text-[var(--warning)]' }
  if (sys < 90 || dia < 60) return { label: 'Low BP (monitor symptoms)', tone: 'text-[var(--warning)]' }
  return { label: 'Normal range', tone: 'text-[var(--accent)]' }
}

function classifyBMI(bmi) {
  if (!bmi) return '—'
  if (bmi < 18.5) return 'Underweight'
  if (bmi < 25) return 'Healthy range'
  if (bmi < 30) return 'Overweight'
  return 'Obesity range'
}

export default function VitalsTab({
  user,
  activeMember,
  vitalLogs,
  onRecordAdded,
  onDeleteRecord,
  setStatusMsg,
  setErrorMsg,
}) {
  const { t } = useLanguage()
  const [systolic, setSystolic] = useState('120')
  const [diastolic, setDiastolic] = useState('78')
  const [heartRate, setHeartRate] = useState('74')
  const [tempC, setTempC] = useState('36.8')
  const [glucose, setGlucose] = useState('5.4')
  const [weightKg, setWeightKg] = useState('68')
  const [heightCm, setHeightCm] = useState('172')

  const computedBMI = useMemo(() => {
    const w = parseFloat(weightKg)
    const h = parseFloat(heightCm) / 100
    if (!w || !h || h <= 0) return null
    return Math.round((w / (h * h)) * 10) / 10
  }, [weightKg, heightCm])

  const bpChartData = useMemo(() => {
    return [...vitalLogs]
      .reverse()
      .slice(-12)
      .map((r) => ({
        date: new Date(r.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        systolic: Number(r.data?.systolic || 0),
        diastolic: Number(r.data?.diastolic || 0),
        heartRate: Number(r.data?.heartRate || 0),
      }))
  }, [vitalLogs])

  const handleSaveVitals = async (e) => {
    e.preventDefault()
    setStatusMsg('')
    setErrorMsg('')
    if (!user) {
      setErrorMsg('Sign in to save personal vitals readings to your account.')
      return
    }
    const sys = Number(systolic)
    const dia = Number(diastolic)
    const bpStatus = classifyBP(sys, dia).label
    try {
      const saved = await saveHealthRecord(user.uid, {
        record_type: 'vitals',
        title: `${activeMember?.name} · BP ${sys}/${dia} mmHg · HR ${heartRate} bpm`,
        summary: `${bpStatus} · Temp ${tempC}°C · Glucose ${glucose} mmol/L${
          computedBMI ? ` · BMI ${computedBMI}` : ''
        }`,
        data: {
          memberId: activeMember?.id,
          systolic: sys,
          diastolic: dia,
          heartRate: Number(heartRate),
          tempC: Number(tempC),
          glucose: Number(glucose),
          weightKg: Number(weightKg),
          heightCm: Number(heightCm),
          bmi: computedBMI,
        },
      })
      onRecordAdded(saved)
      setStatusMsg('Vitals reading logged to your account.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSaveVitals} className="lg:col-span-5 health-card p-6 space-y-4">
        <h2 className="font-display font-normal text-lg text-[var(--text)]">
          {t('vitals_heading')}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label">Systolic BP (mmHg)</label>
            <input type="number" min="50" max="260" value={systolic} onChange={(e) => setSystolic(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div>
            <label className="field-label">Diastolic BP (mmHg)</label>
            <input type="number" min="30" max="160" value={diastolic} onChange={(e) => setDiastolic(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div>
            <label className="field-label">Heart rate (bpm)</label>
            <input type="number" min="30" max="220" value={heartRate} onChange={(e) => setHeartRate(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div>
            <label className="field-label">Temperature (°C)</label>
            <input type="number" step="0.1" min="34" max="43" value={tempC} onChange={(e) => setTempC(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div>
            <label className="field-label">Blood glucose (mmol/L)</label>
            <input type="number" step="0.1" min="1" max="40" value={glucose} onChange={(e) => setGlucose(e.target.value)} className="field-input font-mono tabular-nums" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="field-label">Weight (kg)</label>
              <input type="number" step="0.1" min="2" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="field-input font-mono tabular-nums" />
            </div>
            <div>
              <label className="field-label">Height (cm)</label>
              <input type="number" min="40" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="field-input font-mono tabular-nums" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 border border-[var(--border)] rounded divide-x divide-[var(--border)] bg-[var(--bg)] text-xs">
          <div className="p-3">
            <span className="text-[var(--text-subtle)] font-mono block">BP status</span>
            <span className={`font-semibold block mt-0.5 ${classifyBP(Number(systolic), Number(diastolic)).tone}`}>
              {classifyBP(Number(systolic), Number(diastolic)).label}
            </span>
          </div>
          <div className="p-3">
            <span className="text-[var(--text-subtle)] font-mono block">Body Mass Index</span>
            <span className="font-semibold text-[var(--text)] block mt-0.5 tabular-nums">
              {computedBMI ? `${computedBMI} (${classifyBMI(computedBMI)})` : '—'}
            </span>
          </div>
        </div>

        {user ? (
          <button type="submit" className="btn-primary w-full text-xs">
            <Plus className="w-4 h-4" />
            <span>{t('vitals_save_btn')} {activeMember?.name}</span>
          </button>
        ) : (
          <Link to="/login" className="btn-secondary w-full text-xs">
            <Lock className="w-4 h-4 text-[var(--accent)]" />
            <span>{t('vitals_login_btn')}</span>
          </Link>
        )}
      </form>

      <div className="lg:col-span-7 space-y-5">
        {user ? (
          <>
            <div className="health-card p-5 space-y-3">
              <h3 className="font-display font-normal text-base text-[var(--text)]">
                {t('vitals_trend_title')}
              </h3>
              {bpChartData.length < 2 ? (
                <p className="text-xs text-[var(--text-subtle)] py-8 text-center border border-dashed border-[var(--border)] rounded">
                  Save at least 2 vitals entries to visualize trends over time.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={bpChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DCE3DF" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#4A5852' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#4A5852' }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="systolic" stroke="#B91C1C" strokeWidth={2} name="Systolic" />
                    <Line type="monotone" dataKey="diastolic" stroke="#83660A" strokeWidth={2} name="Diastolic" />
                    <Line type="monotone" dataKey="heartRate" stroke="#4A5852" strokeWidth={1.5} name="Heart rate" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="health-card p-5 space-y-3">
              <h3 className="font-display font-normal text-base text-[var(--text)]">{t('vitals_history_title')}</h3>
              {vitalLogs.length === 0 ? (
                <p className="text-xs text-[var(--text-subtle)]">No vitals readings recorded yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded">
                  {vitalLogs.slice(0, 8).map((v) => (
                    <div key={v.id} className="p-3 flex items-start justify-between gap-3 text-xs">
                      <div>
                        <p className="font-semibold text-[var(--text)] tabular-nums">{v.title}</p>
                        <p className="text-[var(--text-muted)] mt-0.5 tabular-nums">{v.summary}</p>
                        <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                          {new Date(v.created_at).toLocaleString()}
                        </span>
                      </div>
                      <button type="button" onClick={() => onDeleteRecord(v.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete vitals entry">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="health-card p-6 space-y-3 text-xs">
            <h3 className="font-display font-normal text-base text-[var(--text)]">
              Personal vitals trend &amp; cloud log
            </h3>
            <p className="text-[var(--text-muted)] leading-relaxed">
              Instant blood pressure and BMI calculation works above without an account. Sign
              in when you want to store personal vitals readings and track trends over time.
            </p>
            <Link to="/login" className="btn-primary w-fit text-xs">
              Log in to view personal history
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
