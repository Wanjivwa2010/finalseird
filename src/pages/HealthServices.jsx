import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity,
  ClipboardCheck,
  HeartPulse,
  Pill,
  ShieldAlert,
  Stethoscope,
  Trash2,
  Plus,
  CheckCircle,
  AlertTriangle,
  Building2,
  FileDown,
  Bell,
  Lock,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import { useAuth } from '../lib/AuthContext.jsx'
import {
  saveHealthRecord,
  getUserHealthRecords,
  deleteHealthRecord,
} from '../lib/firestoreDb.js'
import {
  getFamilyProfiles,
  getVaultItems,
  getReminders,
  addReminder,
  toggleReminder,
  deleteReminder,
  triggerBrowserReminder,
} from '../lib/offlineStores.js'
import { exportVisitSummaryPdf } from '../lib/pdfExport.js'

const TABS = [
  { id: 'triage', label: 'Symptom triage', icon: ClipboardCheck },
  { id: 'vitals', label: 'Vitals & BMI', icon: HeartPulse },
  { id: 'meds', label: 'Meds & reminders', icon: Pill },
  { id: 'guides', label: 'ORS, Maternal & First Aid', icon: ShieldAlert },
]

const RED_FLAGS = [
  'Severe chest pain or pressure',
  'Difficulty breathing or bluish lips',
  'Confusion, seizures, or inability to wake up',
  'Heavy bleeding that will not stop',
  'Stiff neck with high fever or rash',
  'Infant under 3 months with fever ≥ 38.0°C',
]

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

export default function HealthServices() {
  const { user, profile } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('triage')
  const [records, setRecords] = useState([])
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [familyMembers, setFamilyMembers] = useState(() => getFamilyProfiles(user?.uid || null))
  const [activeMemberId, setActiveMemberId] = useState(() => getFamilyProfiles(user?.uid || null)[0]?.id || 'self')
  const [reminders, setReminders] = useState(() => getReminders(user?.uid || null))
  const [remTitle, setRemTitle] = useState('')
  const [remTime, setRemTime] = useState('08:00')

  // 1. Symptom Triage State
  const [triageFocus, setTriageFocus] = useState('Fever / Infection')
  const [triageTemp, setTriageTemp] = useState('37.8')
  const [triageDays, setTriageDays] = useState('2')
  const [triageSeverity, setTriageSeverity] = useState('moderate')
  const [triageNotes, setTriageNotes] = useState('')
  const [checkedFlags, setCheckedFlags] = useState([])
  const [triageResult, setTriageResult] = useState(null)

  // 2. Vitals State
  const [systolic, setSystolic] = useState('120')
  const [diastolic, setDiastolic] = useState('78')
  const [heartRate, setHeartRate] = useState('74')
  const [tempC, setTempC] = useState('36.8')
  const [glucose, setGlucose] = useState('5.4')
  const [weightKg, setWeightKg] = useState('68')
  const [heightCm, setHeightCm] = useState('172')

  // 3. Meds & Vaccines State
  const [medType, setMedType] = useState('medication')
  const [medName, setMedName] = useState('')
  const [medDosage, setMedDosage] = useState('')
  const [medSchedule, setMedSchedule] = useState('Once daily with food')

  // 4. Maternal, ORS & Wellness State
  const [orsWeightKg, setOrsWeightKg] = useState('18')
  const [lmpDate, setLmpDate] = useState('')
  const [wellnessScores, setWellnessScores] = useState([0, 0, 0, 0])

  useEffect(() => {
    const members = getFamilyProfiles(user?.uid || null)
    setFamilyMembers(members)
    setActiveMemberId(members[0]?.id || 'self')
    setReminders(getReminders(user?.uid || null))
  }, [user?.uid])

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeMemberId) || familyMembers[0] || { id: 'self', name: profile?.username || 'Self' },
    [familyMembers, activeMemberId, profile?.username]
  )

  useEffect(() => {
    if (!user) {
      setRecords([])
      return
    }
    let mounted = true
    setLoadingRecords(true)
    getUserHealthRecords(user.uid)
      .then((list) => {
        if (mounted) setRecords(list || [])
      })
      .catch((err) => {
        if (mounted) setErrorMsg(err.message || 'Unable to load saved health records.')
      })
      .finally(() => {
        if (mounted) setLoadingRecords(false)
      })
    return () => {
      mounted = false
    }
  }, [user?.uid])

  const vitalLogs = useMemo(() => records.filter((r) => r.record_type === 'vitals'), [records])
  const triageLogs = useMemo(() => records.filter((r) => r.record_type === 'triage'), [records])
  const medLogs = useMemo(() => records.filter((r) => r.record_type === 'medication'), [records])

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
        setRecords((prev) => [saved, ...prev])
        setStatusMsg('Triage assessment saved to your account health log.')
      } catch (err) {
        setErrorMsg(err.message)
      }
    }
  }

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
      setRecords((prev) => [saved, ...prev])
      setStatusMsg('Vitals reading logged to your account.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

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
      setRecords((prev) => [saved, ...prev])
      setMedName('')
      setMedDosage('')
      setStatusMsg('Schedule entry saved.')
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  const handleDeleteRecord = async (id) => {
    try {
      await deleteHealthRecord(id)
      setRecords((prev) => prev.filter((r) => r.id !== id))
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
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Clinical checks &amp; health tools
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            Run symptom urgency triage, check blood pressure &amp; BMI, manage reminders, and review
            ORS &amp; emergency first-aid guidance.
          </p>
        </div>

        {user && (
          <button
            type="button"
            onClick={() =>
              exportVisitSummaryPdf({
                member: activeMember,
                vitals: vitalLogs,
                triage: triageLogs,
                meds: medLogs,
                vaultCount: getVaultItems(user.uid).length,
              })
            }
            className="btn-secondary text-xs"
          >
            <FileDown className="w-4 h-4 text-[var(--accent)]" />
            <span>Visit Summary PDF</span>
          </button>
        )}
      </div>

      {/* Active Member Selector — Shown strictly when signed in */}
      {user && familyMembers.length > 0 && (
        <div className="health-card !p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Active member:</span>
            {familyMembers.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveMemberId(m.id)}
                className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                  activeMemberId === m.id
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                {m.name} ({m.relation})
              </button>
            ))}
          </div>
          <Link to="/profile" className="text-xs font-medium text-[var(--accent)] hover:underline px-2">
            Manage personal &amp; family profiles
          </Link>
        </div>
      )}

      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded-xl w-fit max-w-full">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id)
                setStatusMsg('')
                setErrorMsg('')
              }}
              className={`relative flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive ? 'text-[var(--text)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="health-services-tab"
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-xs"
                />
              )}
              <Icon className="relative z-10 w-4 h-4 text-[var(--accent)]" />
              <span className="relative z-10">{label}</span>
            </button>
          )
        })}
      </div>

      {statusMsg && (
        <div className="p-3.5 bg-[var(--accent-soft)] border border-[rgba(4,120,87,0.25)] rounded-xl text-xs text-[var(--accent-hover)] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.25)] rounded-xl text-xs text-[var(--danger)]" role="alert">
          {errorMsg}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* TAB 1: SYMPTOM TRIAGE */}
          {activeTab === 'triage' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={runTriageAssessment} className="lg:col-span-6 health-card p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-[var(--text)]">
                  Symptom &amp; urgency triage checker
                </h2>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Primary symptom group</label>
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
                    <label className="field-label">Overall severity</label>
                    <select value={triageSeverity} onChange={(e) => setTriageSeverity(e.target.value)} className="field-input">
                      <option value="mild">Mild (able to eat, drink, walk)</option>
                      <option value="moderate">Moderate (limits daily activity)</option>
                      <option value="severe">Severe (marked distress or weakness)</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Temperature (°C)</label>
                    <input type="number" step="0.1" min="34" max="43" value={triageTemp} onChange={(e) => setTriageTemp(e.target.value)} className="field-input font-mono tabular-nums" />
                  </div>
                  <div>
                    <label className="field-label">Duration (days)</label>
                    <input type="number" min="1" max="90" value={triageDays} onChange={(e) => setTriageDays(e.target.value)} className="field-input font-mono tabular-nums" />
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="field-label">Check any emergency warning signs present:</span>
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
                  <span>{user ? 'Evaluate urgency & save to account' : 'Evaluate urgency'}</span>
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
                        <span>Discuss with AI Doctor</span>
                      </button>
                      <Link to="/hospitals" className="btn-secondary text-xs">
                        <Building2 className="w-4 h-4" />
                        <span>Locate nearest hospital</span>
                      </Link>
                    </div>
                  </div>
                )}

                <div className="health-card p-5 space-y-3">
                  <h3 className="font-display font-bold text-base text-[var(--text)]">
                    Saved triage history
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
                          <button type="button" onClick={() => handleDeleteRecord(item.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete record">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VITALS & BMI TRACKER */}
          {activeTab === 'vitals' && (
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleSaveVitals} className="lg:col-span-5 health-card p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-[var(--text)]">
                  Blood pressure &amp; BMI check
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

                <div className="grid grid-cols-2 border border-[var(--border)] rounded-xl divide-x divide-[var(--border)] bg-[var(--bg)] text-xs">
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
                    <span>Save reading to {activeMember?.name}</span>
                  </button>
                ) : (
                  <Link to="/login" className="btn-secondary w-full text-xs">
                    <Lock className="w-4 h-4 text-[var(--accent)]" />
                    <span>Log in to save personal vitals history</span>
                  </Link>
                )}
              </form>

              <div className="lg:col-span-7 space-y-5">
                {user ? (
                  <>
                    <div className="health-card p-5 space-y-3">
                      <h3 className="font-display font-bold text-base text-[var(--text)]">
                        Blood pressure &amp; heart rate trend
                      </h3>
                      {bpChartData.length < 2 ? (
                        <p className="text-xs text-[var(--text-subtle)] py-8 text-center border border-dashed border-[var(--border)] rounded-xl">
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
                            <Line type="monotone" dataKey="diastolic" stroke="#047857" strokeWidth={2} name="Diastolic" />
                            <Line type="monotone" dataKey="heartRate" stroke="#4A5852" strokeWidth={1.5} name="Heart rate" />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>

                    <div className="health-card p-5 space-y-3">
                      <h3 className="font-display font-bold text-base text-[var(--text)]">Saved vitals readings</h3>
                      {vitalLogs.length === 0 ? (
                        <p className="text-xs text-[var(--text-subtle)]">No vitals readings recorded yet.</p>
                      ) : (
                        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
                          {vitalLogs.slice(0, 8).map((v) => (
                            <div key={v.id} className="p-3 flex items-start justify-between gap-3 text-xs">
                              <div>
                                <p className="font-semibold text-[var(--text)] tabular-nums">{v.title}</p>
                                <p className="text-[var(--text-muted)] mt-0.5 tabular-nums">{v.summary}</p>
                                <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                                  {new Date(v.created_at).toLocaleString()}
                                </span>
                              </div>
                              <button type="button" onClick={() => handleDeleteRecord(v.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete vitals entry">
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
                    <h3 className="font-display font-bold text-base text-[var(--text)]">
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
          )}

          {/* TAB 3: MEDICATIONS & REMINDERS (Account Required) */}
          {activeTab === 'meds' && (
            !user ? (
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
            ) : (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 space-y-5">
                  <form onSubmit={handleSaveMedication} className="health-card p-6 space-y-4">
                    <h2 className="font-display font-bold text-lg text-[var(--text)]">
                      Medications &amp; vaccination tracker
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
                        Medication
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
                        Immunization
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
                      <span>Save to schedule</span>
                    </button>
                  </form>

                  <form onSubmit={handleAddReminder} className="health-card p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-bold text-base text-[var(--text)]">
                        Dose &amp; clinic alert scheduler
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
                      <span>Add daily alert</span>
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-7 space-y-5">
                  <div className="health-card p-6 space-y-4">
                    <h3 className="font-display font-bold text-base text-[var(--text)]">
                      Scheduled dose &amp; clinic reminders ({reminders.length})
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
                        Active medications &amp; immunizations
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
                            <button type="button" onClick={() => handleDeleteRecord(m.id)} className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Delete schedule item">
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
          )}

          {/* TAB 4: ORS, MATERNAL, WELLNESS & FIRST AID */}
          {activeTab === 'guides' && (
            <div className="space-y-6">
              <div className="grid md:grid-cols-3 gap-6">
                <div className="health-card p-6 space-y-4">
                  <h2 className="font-display font-bold text-base text-[var(--text)]">
                    WHO ORS hydration calculator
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
                    Antenatal &amp; due date estimator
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
                    Mental wellness quick check (PHQ/GAD)
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">Over the last 2 weeks, how often have you felt bothered by:</p>
                  <div className="space-y-3 text-xs">
                    {[
                      'Little interest or pleasure in doing things',
                      'Feeling down, depressed, or hopeless',
                      'Feeling nervous, anxious, or on edge',
                      'Unable to stop or control worrying',
                    ].map((q, idx) => (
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
                  Emergency first-aid guides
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
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
