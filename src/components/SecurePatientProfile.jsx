import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import {
  Shield,
  Lock,
  Unlock,
  Wifi,
  WifiOff,
  RefreshCw,
  Trash2,
  Plus,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Save,
  FileDown,
  HardDrive,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useOnlineStatus } from '../hooks/usePWAInstall.js'
import {
  getPatientMedicalProfile,
  savePatientMedicalProfile,
} from '../lib/firestoreDb.js'
import {
  CLINICAL_STATUS_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  createDefaultPatientProfile,
  sanitizePatientProfile,
  readCachedEnvelope,
  writeCachedProfile,
  clearCachedProfile,
  decryptProfileWithPassphrase,
  isWebCryptoAvailable,
} from '../lib/securePatientStorage.js'
import { exportVisitSummaryPdf } from '../lib/pdfExport.js'

const STATUS_BADGE_CLASS = {
  Stable: 'status-badge status-badge--accent',
  Monitoring: 'status-badge',
  'Active Treatment': 'status-badge !bg-[var(--warning-soft)] !text-[var(--warning)] !border-[rgba(180,83,9,0.28)]',
  'Urgent Follow-up': 'status-badge status-badge--danger',
}

export function SecurePatientProfile({ onProfileChange }) {
  const { user, profile: authProfile } = useAuth()
  const isOnline = useOnlineStatus()
  const scopeId = user?.uid || null

  const [patient, setPatient] = useState(() =>
    createDefaultPatientProfile({
      fullName: authProfile?.username || '',
    })
  )
  const [cacheMeta, setCacheMeta] = useState({
    encrypted: false,
    cipher: 'Device LocalStorage Cache',
    pendingSync: false,
    lastSyncedAt: null,
    cachedAt: null,
    bytes: 0,
  })

  // Passphrase lives strictly in memory; never persisted in storage
  const [activePassphrase, setActivePassphrase] = useState('')
  const [isLocked, setIsLocked] = useState(false)
  const [lockedEnvelope, setLockedEnvelope] = useState(null)
  const [unlockInput, setUnlockInput] = useState('')
  const [failedUnlockCount, setFailedUnlockCount] = useState(0)
  const [unlockBlockedUntil, setUnlockBlockedUntil] = useState(0)
  const [pinModalOpen, setPinModalOpen] = useState(false)
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')

  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Sub-item draft inputs
  const [algSub, setAlgSub] = useState('')
  const [algSev, setAlgSev] = useState('Moderate')
  const [algReact, setAlgReact] = useState('')

  const [condName, setCondName] = useState('')
  const [condYear, setCondYear] = useState('')
  const [condStatus, setCondStatus] = useState('Monitoring')

  const [histEvent, setHistEvent] = useState('')
  const [histYear, setHistYear] = useState('')
  const [histFacility, setHistFacility] = useState('')

  const [medName, setMedName] = useState('')
  const [medDose, setMedDose] = useState('')
  const [medFreq, setMedFreq] = useState('Once daily')

  const persistOfflineAndSync = useCallback(
    async (nextData, passphraseOverride = activePassphrase) => {
      if (!user || !scopeId) {
        throw new Error('Please sign in to store personal medical information.')
      }
      const clean = sanitizePatientProfile({
        ...nextData,
        updatedAt: new Date().toISOString(),
      })
      setPatient(clean)
      if (onProfileChange) onProfileChange(clean)

      let pending = true
      let syncedAt = cacheMeta.lastSyncedAt

      if (isOnline) {
        try {
          const cloudRes = await savePatientMedicalProfile(user.uid, clean)
          pending = false
          syncedAt = cloudRes?.syncedAt || new Date().toISOString()
        } catch {
          pending = true
        }
      }

      const written = await writeCachedProfile(scopeId, clean, {
        passphrase: passphraseOverride,
        pendingSync: pending,
        lastSyncedAt: syncedAt,
      })

      setCacheMeta({
        encrypted: written.encrypted,
        cipher: written.cipher,
        pendingSync: written.pendingSync,
        lastSyncedAt: written.lastSyncedAt,
        cachedAt: written.cachedAt,
        bytes: written.bytes,
      })

      return { pending, syncedAt }
    },
    [activePassphrase, cacheMeta.lastSyncedAt, isOnline, onProfileChange, scopeId, user]
  )

  // Hydrate from user-scoped localStorage cache first (works 100% offline), then reconcile cloud
  useEffect(() => {
    let active = true
    setActivePassphrase('')
    setUnlockInput('')
    setErrorMsg('')
    setNotice('')

    if (!user || !scopeId) {
      setIsLocked(false)
      setLockedEnvelope(null)
      setPatient(createDefaultPatientProfile())
      return () => {
        active = false
      }
    }

    async function hydrate() {
      const env = readCachedEnvelope(scopeId)
      if (env) {
        if (!active) return
        setCacheMeta({
          encrypted: Boolean(env.encrypted),
          cipher: env.cipher || 'Device LocalStorage Cache',
          pendingSync: Boolean(env.pendingSync),
          lastSyncedAt: env.lastSyncedAt || null,
          cachedAt: env.cachedAt || null,
          bytes: env.bytes || 0,
        })

        if (env.encrypted) {
          setLockedEnvelope(env)
          setIsLocked(true)
          return
        }

        const cachedProfile = sanitizePatientProfile(env.profile)
        setIsLocked(false)
        setLockedEnvelope(null)
        setPatient(cachedProfile)
        if (onProfileChange) onProfileChange(cachedProfile)

        // Flush pending offline edits if back online & authenticated
        if (env.pendingSync && isOnline) {
          try {
            const res = await savePatientMedicalProfile(user.uid, cachedProfile)
            const updatedEnv = await writeCachedProfile(scopeId, cachedProfile, {
              passphrase: '',
              pendingSync: false,
              lastSyncedAt: res?.syncedAt || new Date().toISOString(),
            })
            if (active) {
              setCacheMeta((prev) => ({
                ...prev,
                pendingSync: false,
                lastSyncedAt: updatedEnv.lastSyncedAt,
                bytes: updatedEnv.bytes,
              }))
            }
          } catch {
            // keep pendingSync true until next online sync
          }
          return
        }
      } else {
        const starter = createDefaultPatientProfile({
          fullName: authProfile?.username || '',
        })
        if (active) {
          setIsLocked(false)
          setLockedEnvelope(null)
          setPatient(starter)
        }
      }

      // If not locked and online + logged in, pull fresher cloud medical_profile if local has no pending edits
      if (isOnline && (!env || (!env.encrypted && !env.pendingSync))) {
        try {
          const remote = await getPatientMedicalProfile(user.uid)
          if (remote && active) {
            const cleanRemote = sanitizePatientProfile(remote)
            const localUpdated = env?.profile?.updatedAt ? new Date(env.profile.updatedAt).getTime() : 0
            const remoteUpdated = cleanRemote.updatedAt ? new Date(cleanRemote.updatedAt).getTime() : 0
            if (!env || remoteUpdated >= localUpdated) {
              setPatient(cleanRemote)
              if (onProfileChange) onProfileChange(cleanRemote)
              const written = await writeCachedProfile(scopeId, cleanRemote, {
                passphrase: '',
                pendingSync: false,
                lastSyncedAt: new Date().toISOString(),
              })
              if (active) {
                setCacheMeta({
                  encrypted: written.encrypted,
                  cipher: written.cipher,
                  pendingSync: false,
                  lastSyncedAt: written.lastSyncedAt,
                  cachedAt: written.cachedAt,
                  bytes: written.bytes,
                })
              }
            }
          }
        } catch {
          // offline / firestore fallback already loaded
        }
      }
    }

    hydrate()
    return () => {
      active = false
    }
  }, [scopeId, user?.uid, authProfile?.username])

  // Auto-sync when connectivity returns if profile is unlocked and pendingSync is true
  useEffect(() => {
    if (!isOnline || !user || isLocked || !cacheMeta.pendingSync) return
    let cancelled = false
    savePatientMedicalProfile(user.uid, patient)
      .then(async (res) => {
        if (cancelled) return
        const written = await writeCachedProfile(scopeId, patient, {
          passphrase: activePassphrase,
          pendingSync: false,
          lastSyncedAt: res?.syncedAt || new Date().toISOString(),
        })
        if (!cancelled) {
          setCacheMeta((prev) => ({
            ...prev,
            pendingSync: false,
            lastSyncedAt: written.lastSyncedAt,
            bytes: written.bytes,
          }))
          setNotice('Offline profile changes synced to your cloud record.')
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [isOnline, user, isLocked, cacheMeta.pendingSync])

  const handleUnlock = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (Date.now() < unlockBlockedUntil) {
      const secs = Math.ceil((unlockBlockedUntil - Date.now()) / 1000)
      setErrorMsg(`Too many failed unlock attempts. Please wait ${secs}s before trying again.`)
      return
    }
    if (!lockedEnvelope || !unlockInput.trim()) return
    try {
      const decrypted = await decryptProfileWithPassphrase(lockedEnvelope, unlockInput.trim())
      setFailedUnlockCount(0)
      setUnlockBlockedUntil(0)
      setActivePassphrase(unlockInput.trim())
      setUnlockInput('')
      setIsLocked(false)
      setLockedEnvelope(null)
      setPatient(decrypted)
      if (onProfileChange) onProfileChange(decrypted)
      setNotice('Encrypted patient profile unlocked in session memory.')

      if (lockedEnvelope.pendingSync && user && isOnline) {
        try {
          const res = await savePatientMedicalProfile(user.uid, decrypted)
          const written = await writeCachedProfile(scopeId, decrypted, {
            passphrase: unlockInput.trim(),
            pendingSync: false,
            lastSyncedAt: res?.syncedAt || new Date().toISOString(),
          })
          setCacheMeta((prev) => ({
            ...prev,
            pendingSync: false,
            lastSyncedAt: written.lastSyncedAt,
            bytes: written.bytes,
          }))
        } catch {
          // keep queued
        }
      }
    } catch (err) {
      const nextCount = failedUnlockCount + 1
      setFailedUnlockCount(nextCount)
      if (nextCount >= 5) {
        setUnlockBlockedUntil(Date.now() + 30000)
        setFailedUnlockCount(0)
        setErrorMsg('Too many incorrect passphrase attempts. Unlock paused for 30 seconds.')
      } else {
        setErrorMsg(err.message || 'Incorrect passphrase.')
      }
    }
  }

  const handleLockNow = async () => {
    if (!activePassphrase && !cacheMeta.encrypted) {
      setPinModalOpen(true)
      return
    }
    const env = readCachedEnvelope(scopeId)
    setActivePassphrase('')
    setPatient(createDefaultPatientProfile())
    setLockedEnvelope(env)
    setIsLocked(true)
    setNotice('Profile locked and sensitive history cleared from active memory.')
  }

  const handleSavePassphrase = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    if (newPin.trim().length < 4) {
      setErrorMsg('Please enter at least 4 characters for your local cache lock.')
      return
    }
    if (newPin !== confirmPin) {
      setErrorMsg('Passphrases do not match.')
      return
    }
    try {
      const pass = newPin.trim()
      setActivePassphrase(pass)
      const written = await writeCachedProfile(scopeId, patient, {
        passphrase: pass,
        pendingSync: cacheMeta.pendingSync,
        lastSyncedAt: cacheMeta.lastSyncedAt,
      })
      setCacheMeta({
        encrypted: written.encrypted,
        cipher: written.cipher,
        pendingSync: written.pendingSync,
        lastSyncedAt: written.lastSyncedAt,
        cachedAt: written.cachedAt,
        bytes: written.bytes,
      })
      setNewPin('')
      setConfirmPin('')
      setPinModalOpen(false)
      setNotice('Offline localStorage cache is now encrypted with AES-256-GCM.')
    } catch (err) {
      setErrorMsg(err.message || 'Could not enable local encryption.')
    }
  }

  const handleDisableEncryption = async () => {
    setActivePassphrase('')
    const written = await writeCachedProfile(scopeId, patient, {
      passphrase: '',
      pendingSync: cacheMeta.pendingSync,
      lastSyncedAt: cacheMeta.lastSyncedAt,
    })
    setCacheMeta({
      encrypted: written.encrypted,
      cipher: written.cipher,
      pendingSync: written.pendingSync,
      lastSyncedAt: written.lastSyncedAt,
      cachedAt: written.cachedAt,
      bytes: written.bytes,
    })
    setPinModalOpen(false)
    setNotice('PIN lock removed. Profile remains cached locally for quick offline access.')
  }

  const handleSaveForm = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrorMsg('')
    setNotice('')
    try {
      const res = await persistOfflineAndSync(patient)
      setNotice(
        res.pending
          ? isOnline && !user
            ? 'Saved securely to local offline cache. Log in anytime to sync across devices.'
            : 'Offline mode — medical history cached locally and queued for cloud sync.'
          : 'Medical profile saved locally and synced to cloud.'
      )
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save patient profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleManualSync = async () => {
    if (!user) {
      setErrorMsg('Log in to sync your cached medical profile to cloud storage.')
      return
    }
    if (!isOnline) {
      setErrorMsg('You are currently offline. Your changes are safely cached locally.')
      return
    }
    setSyncing(true)
    setErrorMsg('')
    try {
      const res = await savePatientMedicalProfile(user.uid, patient)
      const written = await writeCachedProfile(scopeId, patient, {
        passphrase: activePassphrase,
        pendingSync: false,
        lastSyncedAt: res?.syncedAt || new Date().toISOString(),
      })
      setCacheMeta((prev) => ({
        ...prev,
        pendingSync: false,
        lastSyncedAt: written.lastSyncedAt,
        bytes: written.bytes,
      }))
      setNotice('Patient profile synced with cloud storage.')
    } catch (err) {
      setErrorMsg(err.message || 'Cloud sync failed; local cache preserved.')
    } finally {
      setSyncing(false)
    }
  }

  const handlePurgeLocalCache = () => {
    clearCachedProfile(scopeId)
    setActivePassphrase('')
    setIsLocked(false)
    setLockedEnvelope(null)
    const fresh = createDefaultPatientProfile({ fullName: authProfile?.username || '' })
    setPatient(fresh)
    setCacheMeta({
      encrypted: false,
      cipher: 'Cleared',
      pendingSync: false,
      lastSyncedAt: null,
      cachedAt: null,
      bytes: 0,
    })
    setNotice('Local offline cache purged from this browser.')
  }

  // Sub-list mutators (persist immediately to offline cache)
  const addAllergy = async () => {
    if (!algSub.trim()) return
    const next = {
      ...patient,
      allergies: [
        ...patient.allergies,
        { id: `alg-${Date.now()}`, substance: algSub.trim(), severity: algSev, reaction: algReact.trim() },
      ],
    }
    setAlgSub('')
    setAlgReact('')
    await persistOfflineAndSync(next)
  }

  const removeAllergy = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      allergies: patient.allergies.filter((a) => a.id !== id),
    })
  }

  const addCondition = async () => {
    if (!condName.trim()) return
    const next = {
      ...patient,
      chronicConditions: [
        ...patient.chronicConditions,
        { id: `cond-${Date.now()}`, name: condName.trim(), diagnosedYear: condYear.trim(), status: condStatus },
      ],
    }
    setCondName('')
    setCondYear('')
    await persistOfflineAndSync(next)
  }

  const removeCondition = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      chronicConditions: patient.chronicConditions.filter((c) => c.id !== id),
    })
  }

  const addPastEvent = async () => {
    if (!histEvent.trim()) return
    const next = {
      ...patient,
      pastHistory: [
        ...patient.pastHistory,
        { id: `hist-${Date.now()}`, event: histEvent.trim(), year: histYear.trim(), facility: histFacility.trim() },
      ],
    }
    setHistEvent('')
    setHistYear('')
    setHistFacility('')
    await persistOfflineAndSync(next)
  }

  const removePastEvent = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      pastHistory: patient.pastHistory.filter((h) => h.id !== id),
    })
  }

  const addMedication = async () => {
    if (!medName.trim()) return
    const next = {
      ...patient,
      medications: [
        ...patient.medications,
        { id: `med-${Date.now()}`, name: medName.trim(), dosage: medDose.trim(), frequency: medFreq.trim() },
      ],
    }
    setMedName('')
    setMedDose('')
    await persistOfflineAndSync(next)
  }

  const removeMedication = async (id) => {
    await persistOfflineAndSync({
      ...patient,
      medications: patient.medications.filter((m) => m.id !== id),
    })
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
              Account required for personal medical information
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              Personal demographics, medical history, allergies, and encrypted offline records are
              only accessible when you are signed in to an account.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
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

  // LOCKED VIEW (when localStorage cache is AES-256-GCM encrypted)
  if (isLocked) {
    return (
      <div className="health-card p-6 sm:p-8 max-w-lg mx-auto space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-bold text-lg text-[var(--text)]">
              Encrypted patient profile locked
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Your medical history and status are stored offline using AES-256-GCM encryption. Enter
              your PIN or passphrase to decrypt in memory.
            </p>
          </div>
        </div>

        {lockedEnvelope?.clinicalStatusPreview && (
          <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Cached clinical status</span>
            <span className={STATUS_BADGE_CLASS[lockedEnvelope.clinicalStatusPreview] || 'status-badge'}>
              {lockedEnvelope.clinicalStatusPreview}
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-xs text-[var(--danger)]" role="alert">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleUnlock} className="space-y-3">
          <div>
            <label className="field-label" htmlFor="unlock-pass">
              Passphrase or PIN
            </label>
            <input
              id="unlock-pass"
              type="password"
              autoComplete="current-password"
              required
              value={unlockInput}
              onChange={(e) => setUnlockInput(e.target.value)}
              placeholder="Enter passphrase to unlock…"
              className="field-input"
            />
          </div>
          <button type="submit" className="btn-primary w-full text-xs">
            <Unlock className="w-4 h-4" />
            <span>Unlock patient profile</span>
          </button>
        </form>

        <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--text-subtle)]">Forgot passphrase?</span>
          <button
            type="button"
            onClick={handlePurgeLocalCache}
            className="text-[var(--danger)] font-medium hover:underline"
          >
            Purge local encrypted cache
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Security, Offline Cache & Status Strip */}
      <div className="health-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-bold text-lg text-[var(--text)]">
                Secure patient profile &amp; medical history
              </h2>
              <span className={STATUS_BADGE_CLASS[patient.clinicalStatus] || 'status-badge'}>
                Status: {patient.clinicalStatus}
              </span>
              <span className={`status-badge ${cacheMeta.encrypted ? 'status-badge--accent' : ''}`}>
                <Shield className="w-3 h-3" />
                <span>{cacheMeta.encrypted ? 'AES-256-GCM Locked' : 'Local Cache Active'}</span>
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] max-w-prose">
              Stores clinical status, allergies, chronic conditions, past procedures, and emergency
              contacts. Cached offline per account in local storage with optional PIN encryption.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportVisitSummaryPdf({
                  member: {
                    name: patient.fullName || authProfile?.username || 'Patient',
                    relation: 'Self',
                    ageGroup: patient.dateOfBirth ? `DOB ${patient.dateOfBirth}` : 'Adult',
                    bloodGroup: patient.bloodGroup,
                    allergies:
                      patient.allergies.map((a) => `${a.substance} (${a.severity})`).join(', ') ||
                      'None recorded',
                  },
                  vitals: [],
                  triage: patient.pastHistory.map((h) => ({
                    title: h.event,
                    summary: `${h.year || 'Date N/A'} · ${h.facility || 'Facility N/A'}`,
                  })),
                  meds: patient.medications.map((m) => ({
                    title: m.name,
                    summary: `${m.dosage} · ${m.frequency}`,
                  })),
                })
              }
              className="btn-secondary !min-h-[40px] text-xs"
            >
              <FileDown className="w-4 h-4 text-[var(--accent)]" />
              <span>Export PDF</span>
            </button>

            {isWebCryptoAvailable() && (
              <button
                type="button"
                onClick={() => setPinModalOpen(true)}
                className="btn-secondary !min-h-[40px] text-xs"
              >
                <KeyRound className="w-4 h-4 text-[var(--accent)]" />
                <span>{cacheMeta.encrypted ? 'Manage PIN lock' : 'Enable PIN encryption'}</span>
              </button>
            )}

            {cacheMeta.encrypted && (
              <button
                type="button"
                onClick={handleLockNow}
                className="btn-secondary !min-h-[40px] text-xs"
              >
                <Lock className="w-4 h-4" />
                <span>Lock now</span>
              </button>
            )}
          </div>
        </div>

        {/* Connectivity & Offline Cache Telemetry */}
        <div className="grid sm:grid-cols-4 border border-[var(--border)] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--bg)] text-xs">
          <div className="p-3 flex items-center gap-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-[var(--accent)] shrink-0" />
            ) : (
              <WifiOff className="w-4 h-4 text-[var(--warning)] shrink-0" />
            )}
            <div>
              <span className="font-mono text-[11px] text-[var(--text-subtle)] block">Connectivity</span>
              <span className="font-semibold text-[var(--text)]">
                {isOnline ? 'Online' : 'Offline (Local cache)'}
              </span>
            </div>
          </div>

          <div className="p-3 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <div>
              <span className="font-mono text-[11px] text-[var(--text-subtle)] block">Offline cache</span>
              <span className="font-semibold text-[var(--text)] tabular-nums">
                {cacheMeta.bytes > 0 ? `${(cacheMeta.bytes / 1024).toFixed(1)} KB cached` : 'Not cached yet'}
              </span>
            </div>
          </div>

          <div className="p-3">
            <span className="font-mono text-[11px] text-[var(--text-subtle)] block">Sync status</span>
            <span className="font-semibold text-[var(--text)]">
              {!user
                ? 'Device-only (Sign in to sync)'
                : cacheMeta.pendingSync
                ? 'Pending cloud sync'
                : cacheMeta.lastSyncedAt
                ? `Synced ${new Date(cacheMeta.lastSyncedAt).toLocaleTimeString()}`
                : 'Ready to sync'}
            </span>
          </div>

          <div className="p-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing || !user || !isOnline}
              className="btn-secondary !min-h-[36px] !px-2.5 text-xs"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
            <button
              type="button"
              onClick={handlePurgeLocalCache}
              className="text-xs text-[var(--danger)] hover:underline px-2 min-h-[36px]"
            >
              Purge cache
            </button>
          </div>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[rgba(4,120,87,0.25)] text-xs text-[var(--accent-hover)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.25)] text-xs text-[var(--danger)] flex items-center gap-2" role="alert">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!user && (
          <div className="text-xs text-[var(--text-muted)]">
            <Link to="/login" className="text-[var(--accent)] font-medium underline">
              Sign in
            </Link>{' '}
            to back up your encrypted medical history across devices; offline edits work immediately
            without signing in.
          </div>
        )}
      </div>

      {/* Main Grid: Demographics & Clinical Status + Structured Medical History */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSaveForm} className="lg:col-span-5 health-card p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[var(--text)]">
            Demographics &amp; clinical status
          </h3>

          <div>
            <label className="field-label">Patient full name</label>
            <input
              className="field-input"
              maxLength={100}
              value={patient.fullName}
              onChange={(e) => setPatient((p) => ({ ...p, fullName: e.target.value }))}
              placeholder="e.g. Chanda Mwansa"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Date of birth</label>
              <input
                type="date"
                className="field-input font-mono"
                value={patient.dateOfBirth}
                onChange={(e) => setPatient((p) => ({ ...p, dateOfBirth: e.target.value }))}
              />
            </div>
            <div>
              <label className="field-label">Blood group</label>
              <select
                className="field-input"
                value={patient.bloodGroup}
                onChange={(e) => setPatient((p) => ({ ...p, bloodGroup: e.target.value }))}
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">Current clinical status</label>
            <select
              className="field-input font-medium"
              value={patient.clinicalStatus}
              onChange={(e) => setPatient((p) => ({ ...p, clinicalStatus: e.target.value }))}
            >
              {CLINICAL_STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Primary clinician</label>
              <input
                className="field-input"
                maxLength={120}
                value={patient.primaryPhysician}
                onChange={(e) => setPatient((p) => ({ ...p, primaryPhysician: e.target.value }))}
                placeholder="Dr. Banda"
              />
            </div>
            <div>
              <label className="field-label">Primary hospital / clinic</label>
              <input
                className="field-input"
                maxLength={140}
                value={patient.primaryFacility}
                onChange={(e) => setPatient((p) => ({ ...p, primaryFacility: e.target.value }))}
                placeholder="UTH Lusaka"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="field-label">Emergency contact</label>
              <input
                className="field-input"
                maxLength={100}
                value={patient.emergencyContactName}
                onChange={(e) => setPatient((p) => ({ ...p, emergencyContactName: e.target.value }))}
                placeholder="Next of kin name"
              />
            </div>
            <div>
              <label className="field-label">Emergency phone</label>
              <input
                className="field-input font-mono"
                maxLength={40}
                value={patient.emergencyContactPhone}
                onChange={(e) => setPatient((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
                placeholder="+260 97..."
              />
            </div>
          </div>

          <div>
            <label className="field-label">Clinical summary notes</label>
            <textarea
              rows={3}
              maxLength={1500}
              className="field-input"
              value={patient.clinicalNotes}
              onChange={(e) => setPatient((p) => ({ ...p, clinicalNotes: e.target.value }))}
              placeholder="Ongoing care plan, dietary restrictions, or clinic follow-up dates…"
            />
          </div>

          <button type="submit" disabled={saving} className="btn-primary w-full text-xs">
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving offline & syncing…' : 'Save profile & offline cache'}</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-5">
          {/* Allergies & Adverse Reactions */}
          <section className="health-card p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              Allergies &amp; adverse reactions ({patient.allergies.length})
            </h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <input
                className="field-input sm:col-span-2"
                placeholder="Allergen (e.g. Penicillin, Peanuts)"
                value={algSub}
                onChange={(e) => setAlgSub(e.target.value)}
              />
              <select className="field-input" value={algSev} onChange={(e) => setAlgSev(e.target.value)}>
                <option>Mild</option>
                <option>Moderate</option>
                <option>Severe</option>
              </select>
              <button type="button" onClick={addAllergy} className="btn-secondary text-xs">
                <Plus className="w-4 h-4 text-[var(--accent)]" />
                <span>Add</span>
              </button>
            </div>
            <input
              className="field-input text-xs"
              placeholder="Reaction details (optional, e.g. Rash or swelling)"
              value={algReact}
              onChange={(e) => setAlgReact(e.target.value)}
            />
            {patient.allergies.length > 0 && (
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
                {patient.allergies.map((a) => (
                  <div key={a.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--text)]">{a.substance}</span>
                      {a.reaction && <span className="text-[var(--text-muted)]"> · {a.reaction}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`status-badge ${a.severity === 'Severe' ? 'status-badge--danger' : ''}`}>
                        {a.severity}
                      </span>
                      <button type="button" onClick={() => removeAllergy(a.id)} className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Remove allergy">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Chronic Conditions */}
          <section className="health-card p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              Chronic conditions ({patient.chronicConditions.length})
            </h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <input
                className="field-input sm:col-span-2"
                placeholder="Condition (e.g. Hypertension, Asthma)"
                value={condName}
                onChange={(e) => setCondName(e.target.value)}
              />
              <input
                className="field-input font-mono"
                placeholder="Year (e.g. 2021)"
                maxLength={10}
                value={condYear}
                onChange={(e) => setCondYear(e.target.value)}
              />
              <button type="button" onClick={addCondition} className="btn-secondary text-xs">
                <Plus className="w-4 h-4 text-[var(--accent)]" />
                <span>Add</span>
              </button>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-muted)]">Status:</span>
              <select className="field-input !w-auto text-xs" value={condStatus} onChange={(e) => setCondStatus(e.target.value)}>
                <option>Controlled</option>
                <option>Monitoring</option>
                <option>Active</option>
              </select>
            </div>
            {patient.chronicConditions.length > 0 && (
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
                {patient.chronicConditions.map((c) => (
                  <div key={c.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--text)]">{c.name}</span>
                      {c.diagnosedYear && (
                        <span className="font-mono text-[var(--text-subtle)]"> · Diagnosed {c.diagnosedYear}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="status-badge status-badge--accent">{c.status}</span>
                      <button type="button" onClick={() => removeCondition(c.id)} className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Remove condition">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Past Surgeries & Hospitalizations */}
          <section className="health-card p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              Past surgeries, hospitalizations &amp; events ({patient.pastHistory.length})
            </h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <input
                className="field-input sm:col-span-2"
                placeholder="Procedure or event (e.g. Appendectomy)"
                value={histEvent}
                onChange={(e) => setHistEvent(e.target.value)}
              />
              <input
                className="field-input font-mono"
                placeholder="Year"
                maxLength={10}
                value={histYear}
                onChange={(e) => setHistYear(e.target.value)}
              />
              <button type="button" onClick={addPastEvent} className="btn-secondary text-xs">
                <Plus className="w-4 h-4 text-[var(--accent)]" />
                <span>Add</span>
              </button>
            </div>
            <input
              className="field-input text-xs"
              placeholder="Hospital / clinic where treated (optional)"
              value={histFacility}
              onChange={(e) => setHistFacility(e.target.value)}
            />
            {patient.pastHistory.length > 0 && (
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
                {patient.pastHistory.map((h) => (
                  <div key={h.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--text)]">{h.event}</span>
                      <span className="text-[var(--text-muted)]">
                        {h.year ? ` · ${h.year}` : ''}
                        {h.facility ? ` · ${h.facility}` : ''}
                      </span>
                    </div>
                    <button type="button" onClick={() => removePastEvent(h.id)} className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Remove medical event">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Medications */}
          <section className="health-card p-5 space-y-3">
            <h3 className="font-display font-bold text-base text-[var(--text)]">
              Active medications ({patient.medications.length})
            </h3>
            <div className="grid sm:grid-cols-4 gap-2">
              <input
                className="field-input sm:col-span-2"
                placeholder="Medication (e.g. Amlodipine)"
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
              />
              <input
                className="field-input"
                placeholder="Dosage (5 mg)"
                value={medDose}
                onChange={(e) => setMedDose(e.target.value)}
              />
              <button type="button" onClick={addMedication} className="btn-secondary text-xs">
                <Plus className="w-4 h-4 text-[var(--accent)]" />
                <span>Add</span>
              </button>
            </div>
            <input
              className="field-input text-xs"
              placeholder="Frequency (e.g. Once daily in morning)"
              value={medFreq}
              onChange={(e) => setMedFreq(e.target.value)}
            />
            {patient.medications.length > 0 && (
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
                {patient.medications.map((m) => (
                  <div key={m.id} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-[var(--text)]">{m.name}</span>
                      <span className="text-[var(--text-muted)]">
                        {m.dosage ? ` · ${m.dosage}` : ''}
                        {m.frequency ? ` · ${m.frequency}` : ''}
                      </span>
                    </div>
                    <button type="button" onClick={() => removeMedication(m.id)} className="p-1.5 text-[var(--text-subtle)] hover:text-[var(--danger)]" aria-label="Remove medication">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* PIN / Passphrase Encryption Modal */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleSavePassphrase} className="health-card w-full max-w-md space-y-4">
            <h3 className="font-display font-bold text-lg text-[var(--text)]">
              {cacheMeta.encrypted ? 'Update offline encryption passphrase' : 'Encrypt offline patient cache'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Your passphrase derives an AES-256-GCM encryption key inside browser memory using
              PBKDF2 (310,000 SHA-256 rounds). The passphrase itself is never stored on disk.
            </p>
            <div>
              <label className="field-label">New passphrase or PIN (min 4 characters)</label>
              <input
                type="password"
                required
                minLength={4}
                className="field-input"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Enter passphrase…"
              />
            </div>
            <div>
              <label className="field-label">Confirm passphrase</label>
              <input
                type="password"
                required
                minLength={4}
                className="field-input"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Re-enter passphrase…"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="submit" className="btn-primary flex-1 text-xs">
                Encrypt &amp; cache locally
              </button>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
            </div>
            {cacheMeta.encrypted && (
              <div className="pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={handleDisableEncryption}
                  className="text-xs text-[var(--danger)] hover:underline"
                >
                  Disable PIN lock on this device
                </button>
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  )
}
