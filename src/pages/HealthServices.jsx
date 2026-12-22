import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ClipboardCheck,
  HeartPulse,
  Pill,
  ShieldAlert,
  CheckCircle,
  FileDown,
  QrCode,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import {
  getUserHealthRecords,
  deleteHealthRecord,
} from '../lib/firestoreDb.js'
import {
  getFamilyProfiles,
  getVaultItems,
  getReminders,
} from '../lib/offlineStores.js'
import { exportVisitSummaryPdf } from '../lib/pdfExport.js'
import TriageTab from '../components/services/TriageTab.jsx'
import VitalsTab from '../components/services/VitalsTab.jsx'
import MedsRemindersTab from '../components/services/MedsRemindersTab.jsx'
import GuidesTab from '../components/services/GuidesTab.jsx'

const TAB_DEFS = [
  { id: 'triage', labelKey: 'tab_triage', icon: ClipboardCheck },
  { id: 'vitals', labelKey: 'tab_vitals', icon: HeartPulse },
  { id: 'meds', labelKey: 'tab_meds', icon: Pill },
  { id: 'guides', labelKey: 'tab_guides', icon: ShieldAlert },
]

export default function HealthServices() {
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const TABS = TAB_DEFS.map((tab) => ({ ...tab, label: t(tab.labelKey) }))
  const [activeTab, setActiveTab] = useState('triage')
  const [records, setRecords] = useState([])
  const [loadingRecords, setLoadingRecords] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [familyMembers, setFamilyMembers] = useState(() => getFamilyProfiles(user?.uid || null))
  const [activeMemberId, setActiveMemberId] = useState(
    () => getFamilyProfiles(user?.uid || null)[0]?.id || 'self'
  )
  const [reminders, setReminders] = useState(() => getReminders(user?.uid || null))

  useEffect(() => {
    const members = getFamilyProfiles(user?.uid || null)
    setFamilyMembers(members)
    setActiveMemberId(members[0]?.id || 'self')
    setReminders(getReminders(user?.uid || null))
  }, [user?.uid])

  const activeMember = useMemo(
    () =>
      familyMembers.find((m) => m.id === activeMemberId) ||
      familyMembers[0] || { id: 'self', name: profile?.username || 'Self' },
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

  const handleRecordAdded = (saved) => {
    setRecords((prev) => [saved, ...prev])
  }

  const handleDeleteRecord = async (id) => {
    try {
      await deleteHealthRecord(id)
      setRecords((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setErrorMsg(err.message)
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            {t('services_title')}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            {t('services_subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/visit-card" className="btn-secondary text-xs">
            <QrCode className="w-4 h-4 text-[var(--accent)]" />
            <span>Clinic QR Card</span>
          </Link>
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
      </div>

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

      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded w-fit max-w-full">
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
        <div className="p-3.5 bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.25)] rounded text-xs text-[var(--accent-hover)] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] rounded text-xs text-[var(--danger)]" role="alert">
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
          {activeTab === 'triage' && (
            <TriageTab
              user={user}
              activeMember={activeMember}
              triageLogs={triageLogs}
              loadingRecords={loadingRecords}
              onRecordAdded={handleRecordAdded}
              onDeleteRecord={handleDeleteRecord}
              setStatusMsg={setStatusMsg}
              setErrorMsg={setErrorMsg}
            />
          )}
          {activeTab === 'vitals' && (
            <VitalsTab
              user={user}
              activeMember={activeMember}
              vitalLogs={vitalLogs}
              onRecordAdded={handleRecordAdded}
              onDeleteRecord={handleDeleteRecord}
              setStatusMsg={setStatusMsg}
              setErrorMsg={setErrorMsg}
            />
          )}
          {activeTab === 'meds' && (
            <MedsRemindersTab
              user={user}
              activeMember={activeMember}
              medLogs={medLogs}
              reminders={reminders}
              setReminders={setReminders}
              onRecordAdded={handleRecordAdded}
              onDeleteRecord={handleDeleteRecord}
              setStatusMsg={setStatusMsg}
              setErrorMsg={setErrorMsg}
            />
          )}
          {activeTab === 'guides' && <GuidesTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
