import React, { useState, useEffect, useCallback } from 'react'
import {
  Shield,
  Lock,
  Wifi,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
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
  createDefaultPatientProfile,
  sanitizePatientProfile,
  readCachedEnvelope,
  writeCachedProfile,
  clearCachedProfile,
  decryptProfileWithPassphrase,
  isWebCryptoAvailable,
} from '../lib/securePatientStorage.js'
import { exportVisitSummaryPdf } from '../lib/pdfExport.js'
import {
  STATUS_BADGE_CLASS,
  VaultAuthGate,
  VaultLockScreen,
  PinEncryptionModal,
} from './profile/VaultLockView.jsx'
import { DemographicsForm } from './profile/DemographicsForm.jsx'
import { MedicalHistoryLists } from './profile/MedicalHistoryLists.jsx'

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

  const handleLockNow = () => {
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
          ? 'Offline mode — medical history cached locally and queued for cloud sync.'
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
    setPatient(createDefaultPatientProfile({ fullName: authProfile?.username || '' }))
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

  if (!user) return <VaultAuthGate />

  if (isLocked) {
    return (
      <VaultLockScreen
        lockedEnvelope={lockedEnvelope}
        errorMsg={errorMsg}
        unlockInput={unlockInput}
        setUnlockInput={setUnlockInput}
        onUnlock={handleUnlock}
        onPurge={handlePurgeLocalCache}
      />
    )
  }

  return (
    <div className="space-y-6">
      <div className="health-card p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display font-normal text-lg text-[var(--text)]">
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

        <div className="grid sm:grid-cols-4 border border-[var(--border)] rounded divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--bg)] text-xs">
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
              {cacheMeta.pendingSync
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
          <div className="p-3 rounded bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.25)] text-xs text-[var(--accent-hover)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {errorMsg && (
          <div
            className="p-3 rounded bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] text-xs text-[var(--danger)] flex items-center gap-2"
            role="alert"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <DemographicsForm
          patient={patient}
          setPatient={setPatient}
          saving={saving}
          onSubmit={handleSaveForm}
        />
        <MedicalHistoryLists
          patient={patient}
          persistOfflineAndSync={persistOfflineAndSync}
        />
      </div>

      <PinEncryptionModal
        open={pinModalOpen}
        encrypted={cacheMeta.encrypted}
        newPin={newPin}
        setNewPin={setNewPin}
        confirmPin={confirmPin}
        setConfirmPin={setConfirmPin}
        onSave={handleSavePassphrase}
        onClose={() => setPinModalOpen(false)}
        onDisable={handleDisableEncryption}
      />
    </div>
  )
}
