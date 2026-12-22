import React, { useState, useMemo, useEffect } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import {
  ShieldCheck,
  Users,
  Plus,
  Camera,
  Trash2,
  CheckCircle,
  UserX,
  Lock,
  AlertTriangle,
  FileText,
  Bell,
  Download,
  Upload,
  QrCode,
  Megaphone,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { SecurePatientProfile } from '../components/SecurePatientProfile.jsx'
import { ClinicVisitSummaryCard } from '../components/ClinicVisitSummaryCard.jsx'
import { assertNoScriptInjection, sanitizeImageDataUrl } from '../lib/security.js'
import {
  EPI_UNDER5_SCHEDULE,
  getFamilyProfiles,
  saveFamilyMember,
  toggleMemberVaccine,
  addMemberGrowthEntry,
  deleteFamilyMember,
  getVaultItems,
  addVaultItem,
  deleteVaultItem,
  compressImageFile,
  computeUnder5DueStatus,
  addReminder,
  exportOfflineBackup,
  importOfflineBackup,
} from '../lib/offlineStores.js'

const PROFILE_TAB_IDS = ['medical', 'family', 'summary', 'account']

export default function PatientProfile() {
  const { user, profile, roleLabel, optOutAndDeleteAccount } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    PROFILE_TAB_IDS.includes(requestedTab) ? requestedTab : 'medical'
  )

  const profileTabs = [
    { id: 'medical', label: t('profile_tab_medical'), icon: ShieldCheck },
    { id: 'family', label: t('profile_tab_family'), icon: Users },
    { id: 'summary', label: t('profile_tab_summary'), icon: FileText },
    { id: 'account', label: t('profile_tab_account'), icon: UserX },
  ]
  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteAck, setDeleteAck] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    if (requestedTab && PROFILE_TAB_IDS.includes(requestedTab)) {
      setActiveTab(requestedTab)
    }
  }, [requestedTab])

  useEffect(() => {
    if (location.hash === '#opt-out-section' && activeTab === 'account') {
      const el = document.getElementById('opt-out-section')
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
      }
    }
  }, [location.hash, activeTab])

  const [familyMembers, setFamilyMembers] = useState(() => getFamilyProfiles(user?.uid || null))
  const [activeMemberId, setActiveMemberId] = useState(() => getFamilyProfiles(user?.uid || null)[0]?.id || 'self')
  const [newFamName, setNewFamName] = useState('')
  const [newFamRelation, setNewFamRelation] = useState('Child (Under-5)')
  const [newFamAgeGroup, setNewFamAgeGroup] = useState('Infant / Toddler (0–4 yrs)')
  const [newFamDob, setNewFamDob] = useState('')
  const [newFamBlood, setNewFamBlood] = useState('O+')
  const [newFamAllergies, setNewFamAllergies] = useState('')

  const [growthMonths, setGrowthMonths] = useState('12')
  const [growthWeight, setGrowthWeight] = useState('9.5')
  const [growthHeight, setGrowthHeight] = useState('75')

  const [vaultItems, setVaultItems] = useState(() => getVaultItems(user?.uid || null))
  const [vaultTitle, setVaultTitle] = useState('')
  const [vaultCategory, setVaultCategory] = useState('Prescription')
  const [vaultFacility, setVaultFacility] = useState('')
  const [vaultNotes, setVaultNotes] = useState('')
  const [vaultImage, setVaultImage] = useState('')

  useEffect(() => {
    const members = getFamilyProfiles(user?.uid || null)
    setFamilyMembers(members)
    setActiveMemberId(members[0]?.id || 'self')
    setVaultItems(getVaultItems(user?.uid || null))
  }, [user?.uid])

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeMemberId) || familyMembers[0],
    [familyMembers, activeMemberId]
  )

  const under5Status = useMemo(() => computeUnder5DueStatus(activeMember), [activeMember])

  const handleAddFamilyMember = (e) => {
    e.preventDefault()
    if (!user?.uid || !newFamName.trim()) return
    setErrorMsg('')
    try {
      assertNoScriptInjection({ name: newFamName, allergies: newFamAllergies })
    } catch (secErr) {
      setErrorMsg(secErr.message)
      return
    }
    const next = saveFamilyMember(user.uid, {
      name: newFamName,
      relation: newFamRelation,
      ageGroup: newFamAgeGroup,
      dob: newFamDob,
      bloodGroup: newFamBlood,
      allergies: newFamAllergies || 'None recorded',
    })
    setFamilyMembers(next)
    setActiveMemberId(next[next.length - 1].id)
    setNewFamName('')
    setNewFamDob('')
    setNewFamAllergies('')
    setNotice('Family profile saved to your account offline cache.')
  }

  const handleAddGrowth = (e) => {
    e.preventDefault()
    if (!user?.uid || !activeMember) return
    const next = addMemberGrowthEntry(user.uid, activeMember.id, {
      ageMonths: growthMonths,
      weightKg: growthWeight,
      heightCm: growthHeight,
    })
    setFamilyMembers(next)
    setNotice('Under-5 growth measurement logged.')
  }

  const handleVaultPhotoSelect = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageFile(file)
      setVaultImage(sanitizeImageDataUrl(dataUrl))
    } catch (err) {
      setErrorMsg(err.message || 'Unable to process image.')
    }
  }

  const handleAddVaultItem = (e) => {
    e.preventDefault()
    if (!user?.uid || !vaultTitle.trim()) return
    setErrorMsg('')
    try {
      assertNoScriptInjection({
        title: vaultTitle,
        facility: vaultFacility,
        notes: vaultNotes,
      })
    } catch (secErr) {
      setErrorMsg(secErr.message)
      return
    }
    const next = addVaultItem(user.uid, {
      memberId: activeMember?.id,
      memberName: activeMember?.name,
      title: vaultTitle,
      category: vaultCategory,
      facility: vaultFacility,
      notes: vaultNotes,
      imageDataUrl: sanitizeImageDataUrl(vaultImage),
    })
    setVaultItems(next)
    setVaultTitle('')
    setVaultFacility('')
    setVaultNotes('')
    setVaultImage('')
    setNotice('Document saved offline in Prescription & Lab Vault.')
  }

  const handleAddUnder5Reminder = () => {
    if (!user?.uid || !activeMember || !under5Status?.nextDue) return
    setErrorMsg('')
    addReminder(user.uid, {
      title: `${activeMember.name}: ${under5Status.nextDue.label} (${under5Status.nextDue.dueAge})`,
      time: '09:00',
      memberName: activeMember.name,
      channel: 'Browser notification',
    })
    setNotice(`Clinic reminder added for ${under5Status.nextDue.label} under Health Services → Meds & reminders.`)
  }

  const handleUpdateMemberDob = (nextDob) => {
    if (!user?.uid || !activeMember) return
    const next = saveFamilyMember(user.uid, {
      ...activeMember,
      dob: nextDob,
    })
    setFamilyMembers(next)
    setNotice('Date of birth updated for Under-5 immunization timing.')
  }

  const handleExportBackup = () => {
    setErrorMsg('')
    try {
      exportOfflineBackup(user?.uid || null)
      setNotice('Offline family & clinic backup downloaded (.json). Keep it in a safe place.')
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to export offline backup.')
    }
  }

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setErrorMsg('')
    setNotice('')
    const reader = new FileReader()
    reader.onerror = () => setErrorMsg('Could not read the selected backup file.')
    reader.onload = () => {
      try {
        const counts = importOfflineBackup(user?.uid || null, String(reader.result || ''))
        const members = getFamilyProfiles(user?.uid || null)
        setFamilyMembers(members)
        setActiveMemberId(members[0]?.id || 'self')
        setVaultItems(getVaultItems(user?.uid || null))
        setNotice(
          `Restored ${counts.family} family profile(s), ${counts.vault} vault document(s), ${counts.reminders} reminder(s), and ${counts.favorites} saved clinic(s).`
        )
      } catch (err) {
        setErrorMsg(err?.message || 'Invalid backup file.')
      }
    }
    reader.readAsText(file)
  }

  const usesPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  )

  const handleOptOutDelete = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setNotice('')

    if (!deleteAck || deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      setErrorMsg('Please check the confirmation box and type DELETE to confirm permanent account removal.')
      return
    }
    if (usesPasswordProvider && !deletePassword) {
      setErrorMsg('Please enter your current password to verify ownership before deleting your account.')
      return
    }

    setDeletingAccount(true)
    try {
      await optOutAndDeleteAccount({ currentPassword: deletePassword })
      navigate('/', { replace: true })
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to delete account. Please sign out, sign back in, and try again.')
      setDeletingAccount(false)
    }
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            {t('profile_title')}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            {t('profile_subtitle')}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/bulletins"
            className="btn-secondary !min-h-[44px] text-xs shrink-0"
          >
            <Megaphone className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>Health Alerts &amp; Articles</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setActiveTab('summary')
              setSearchParams({ tab: 'summary' })
              setNotice('')
              setErrorMsg('')
            }}
            className="btn-primary !min-h-[44px] text-xs shrink-0"
          >
            <QrCode className="w-4 h-4" aria-hidden="true" />
            <span>Clinic Visit QR Card</span>
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Profile sections"
        className="no-print flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded w-fit"
      >
        {profileTabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(id)
                setSearchParams(id === 'medical' ? {} : { tab: id })
                setNotice('')
                setErrorMsg('')
              }}
              className={`flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Icon className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {notice && (
        <div className="p-3.5 bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.25)] rounded text-xs text-[var(--accent-hover)] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] rounded text-xs text-[var(--danger)]" role="alert">
          {errorMsg}
        </div>
      )}

      {activeTab === 'medical' ? (
        <SecurePatientProfile />
      ) : activeTab === 'summary' ? (
        <ClinicVisitSummaryCard
          familyMembers={familyMembers}
          activeMemberId={activeMemberId}
          onSelectMember={setActiveMemberId}
          vaultCount={vaultItems.length}
        />
      ) : activeTab === 'account' ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 health-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-normal text-lg text-[var(--text)]">
                  Account &amp; data protection
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {user?.email} · Role: {roleLabel}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded text-xs bg-[var(--bg)]">
              <div className="p-3.5 space-y-1">
                <p className="font-semibold text-[var(--text)]">Cryptographic password &amp; PIN hashing</p>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  Authentication passwords are salted and scrypt-hashed server-side, never stored in plaintext. Local medical vaults derive keys via PBKDF2-HMAC-SHA256 (310,000 rounds) + AES-256-GCM.
                </p>
              </div>
              <div className="p-3.5 space-y-1">
                <p className="font-semibold text-[var(--text)]">Script injection &amp; XSS firewall</p>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  All user inputs, file uploads, dynamic links, and API payloads are sanitized and checked against active HTML/script injection, unsafe URI schemes, and prototype tampering.
                </p>
              </div>
              <div className="p-3.5 space-y-1">
                <p className="font-semibold text-[var(--text)]">User-isolated cloud access</p>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  Firestore security rules isolate your medical records, clinical staff forms, and support tickets strictly to your authenticated UID.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--border)] space-y-3">
              <div>
                <h3 className="font-display font-normal text-sm text-[var(--text)]">
                  Offline backup &amp; restore
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                  Export your family profiles, Under-5 vaccines, vault scans, reminders, and saved clinics as a local JSON file, or restore them on another phone.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="btn-secondary !min-h-[40px] text-xs"
                >
                  <Download className="w-4 h-4 text-[var(--accent)]" />
                  <span>Download backup (.json)</span>
                </button>
                <label className="btn-secondary !min-h-[40px] text-xs cursor-pointer">
                  <Upload className="w-4 h-4 text-[var(--accent)]" />
                  <span>Restore backup</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>

          <form
            id="opt-out-section"
            onSubmit={handleOptOutDelete}
            className="lg:col-span-7 health-card p-6 space-y-5 border-[rgba(var(--danger-rgb),0.36)] bg-[var(--danger-soft)] scroll-mt-20"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-normal text-lg text-[var(--text)]">
                  Opt out &amp; permanently delete account
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                  Opting out permanently deletes your Sentinel login, user profile, saved medical history, clinical staff applications, support tickets, and all encrypted offline caches on this device. This action cannot be undone.
                </p>
              </div>
            </div>

            {usesPasswordProvider ? (
              <div>
                <label className="field-label" htmlFor="delete-current-password">
                  Current password (required to confirm deletion)
                </label>
                <input
                  id="delete-current-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your current password"
                  className="field-input text-xs"
                />
              </div>
            ) : (
              <div className="p-3 rounded bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-muted)]">
                You signed in with Google. Clicking delete will open a Google verification popup to confirm ownership before erasing your account.
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="delete-confirm-input">
                Type <span className="font-mono font-bold text-[var(--danger)]">DELETE</span> to confirm
              </label>
              <input
                id="delete-confirm-input"
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="field-input font-mono text-xs"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[var(--text)] cursor-pointer">
              <input
                type="checkbox"
                checked={deleteAck}
                onChange={(e) => setDeleteAck(e.target.checked)}
                className="accent-red-700 mt-0.5"
              />
              <span className="leading-relaxed">
                I understand that opting out will immediately erase my Sentinel account, personal health records, and device caches permanently.
              </span>
            </label>

            <button
              type="submit"
              disabled={deletingAccount || !deleteAck || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
              className="w-full min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--danger)] hover:bg-red-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <UserX className="w-4 h-4" />
              <span>{deletingAccount ? 'Erasing account and data…' : 'Opt out & permanently delete account'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="health-card !p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-[var(--text-muted)]">Selected member:</span>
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
            <button
              type="button"
              onClick={() => {
                setActiveTab('account')
                setSearchParams({ tab: 'account' })
              }}
              className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1 px-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Backup / restore</span>
            </button>
          </div>

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-5">
              <form onSubmit={handleAddFamilyMember} className="health-card p-6 space-y-4">
                <h2 className="font-display font-normal text-lg text-[var(--text)]">
                  Add family or Under-5 profile
                </h2>
                <div>
                  <label className="field-label">Member name</label>
                  <input className="field-input" required value={newFamName} onChange={(e) => setNewFamName(e.target.value)} placeholder="e.g. Mutale (Under-5)" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Relationship</label>
                    <select className="field-input" value={newFamRelation} onChange={(e) => setNewFamRelation(e.target.value)}>
                      <option>Child (Under-5)</option>
                      <option>Child (5–17 yrs)</option>
                      <option>Spouse / Partner</option>
                      <option>Parent / Elder</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Blood group</label>
                    <select className="field-input" value={newFamBlood} onChange={(e) => setNewFamBlood(e.target.value)}>
                      <option>O+</option><option>O-</option><option>A+</option><option>A-</option>
                      <option>B+</option><option>B-</option><option>AB+</option><option>Unknown</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Age group</label>
                    <select className="field-input" value={newFamAgeGroup} onChange={(e) => setNewFamAgeGroup(e.target.value)}>
                      <option>Infant / Toddler (0–4 yrs)</option>
                      <option>Child (5–12 yrs)</option>
                      <option>Adolescent (13–17 yrs)</option>
                      <option>Adult (18–64)</option>
                      <option>Older adult (65+)</option>
                      <option>Pregnant / Postpartum</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Date of birth (optional)</label>
                    <input
                      type="date"
                      className="field-input font-mono"
                      value={newFamDob}
                      onChange={(e) => setNewFamDob(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label">Allergies or chronic conditions</label>
                  <input className="field-input" value={newFamAllergies} onChange={(e) => setNewFamAllergies(e.target.value)} placeholder="e.g. None, or Penicillin allergy" />
                </div>
                <button type="submit" className="btn-primary w-full text-xs">
                  <Plus className="w-4 h-4" />
                  <span>Save family profile offline</span>
                </button>
              </form>

              <form onSubmit={handleAddVaultItem} className="health-card p-6 space-y-4">
                <div className="pb-1">
                  <h2 className="font-display font-normal text-base text-[var(--text)]">
                    Prescription &amp; Lab Vault
                  </h2>
                </div>
                <div>
                  <label className="field-label">Document title</label>
                  <input className="field-input" required value={vaultTitle} onChange={(e) => setVaultTitle(e.target.value)} placeholder="e.g. Malaria RDT Card / Amoxicillin Rx" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Category</label>
                    <select className="field-input" value={vaultCategory} onChange={(e) => setVaultCategory(e.target.value)}>
                      <option>Prescription</option>
                      <option>Lab / Malaria RDT</option>
                      <option>Under-5 Card</option>
                      <option>Discharge Summary</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Clinic / Hospital</label>
                    <input className="field-input" value={vaultFacility} onChange={(e) => setVaultFacility(e.target.value)} placeholder="e.g. UTH Lusaka" />
                  </div>
                </div>
                <div>
                  <label className="field-label">Attach photo or scan (optional)</label>
                  <label className="btn-secondary w-full cursor-pointer text-xs">
                    <Camera className="w-4 h-4 text-[var(--accent)]" />
                    <span>{vaultImage ? 'Photo attached (click to replace)' : 'Upload prescription / lab photo'}</span>
                    <input type="file" accept="image/*" onChange={handleVaultPhotoSelect} className="hidden" />
                  </label>
                </div>
                <div>
                  <label className="field-label">Notes</label>
                  <input className="field-input" value={vaultNotes} onChange={(e) => setVaultNotes(e.target.value)} placeholder="Dosage or test result notes" />
                </div>
                <button type="submit" className="btn-primary w-full text-xs">
                  Save document to vault
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="health-card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
                  <div>
                    <h3 className="font-display font-normal text-base text-[var(--text)]">
                      {activeMember?.name} — Immunization &amp; Under-5 Tracker
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Blood: {activeMember?.bloodGroup} · Allergies: {activeMember?.allergies}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <span>DOB:</span>
                      <input
                        type="date"
                        aria-label="Member date of birth"
                        value={activeMember?.dob || ''}
                        onChange={(e) => handleUpdateMemberDob(e.target.value)}
                        className="field-input !py-1 !px-2 !min-h-[34px] text-[11px] font-mono w-auto"
                      />
                    </label>
                    {activeMember?.id !== 'self' && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = deleteFamilyMember(user.uid, activeMember.id)
                          setFamilyMembers(next)
                          setActiveMemberId(next[0]?.id || 'self')
                        }}
                        className="btn-secondary !min-h-[34px] text-xs !text-[var(--danger)]"
                      >
                        Remove profile
                      </button>
                    )}
                  </div>
                </div>

                <div
                  className={`p-3.5 rounded border text-xs flex flex-wrap items-center justify-between gap-3 ${
                    under5Status.overdue.length > 0
                      ? 'bg-[var(--danger-soft)] border-[rgba(185,28,28,0.28)] text-[var(--danger)]'
                      : under5Status.dueSoon.length > 0
                      ? 'bg-[var(--warning-soft)] border-[rgba(180,83,9,0.28)] text-[var(--warning)]'
                      : 'bg-[var(--accent-soft)] border-[rgba(var(--accent-rgb),0.25)] text-[var(--accent-hover)]'
                  }`}
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold flex items-center gap-1.5">
                      {under5Status.overdue.length > 0 ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{under5Status.statusText}</span>
                    </div>
                    <p className="text-[11px] opacity-90 font-mono tabular-nums">
                      {under5Status.completedCount} / {under5Status.totalCount} Under-5 doses logged
                      {under5Status.ageDays !== null
                        ? ` · Age ~${Math.floor(under5Status.ageDays / 30)} mo`
                        : ' · Set DOB above for automatic overdue alerts'}
                    </p>
                  </div>
                  {under5Status.nextDue && (
                    <button
                      type="button"
                      onClick={handleAddUnder5Reminder}
                      className="btn-secondary !min-h-[34px] !py-1 !px-2.5 text-xs bg-[var(--surface)]"
                    >
                      <Bell className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>Add clinic reminder</span>
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  {EPI_UNDER5_SCHEDULE.map((epi) => {
                    const done = (activeMember?.under5Vaccines || []).includes(epi.id)
                    return (
                      <label
                        key={epi.id}
                        className={`flex items-start gap-2.5 p-3 min-h-[44px] rounded border text-xs cursor-pointer transition-colors ${
                          done
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-hover)] font-medium'
                            : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => setFamilyMembers(toggleMemberVaccine(user.uid, activeMember.id, epi.id))}
                          className="accent-[#C9A227] mt-0.5"
                        />
                        <div>
                          <div>{epi.label}</div>
                          <div className="text-[11px] font-mono text-[var(--text-subtle)]">{epi.dueAge}</div>
                        </div>
                      </label>
                    )
                  })}
                </div>

                <form onSubmit={handleAddGrowth} className="pt-3 border-t border-[var(--border)] grid sm:grid-cols-4 gap-2 items-end">
                  <div>
                    <label className="field-label">Age (months)</label>
                    <input type="number" min="0" max="240" className="field-input font-mono tabular-nums" value={growthMonths} onChange={(e) => setGrowthMonths(e.target.value)} />
                  </div>
                  <div>
                    <label className="field-label">Weight (kg)</label>
                    <input type="number" step="0.1" min="1" className="field-input font-mono tabular-nums" value={growthWeight} onChange={(e) => setGrowthWeight(e.target.value)} />
                  </div>
                  <div>
                    <label className="field-label">Height (cm)</label>
                    <input type="number" min="30" className="field-input font-mono tabular-nums" value={growthHeight} onChange={(e) => setGrowthHeight(e.target.value)} />
                  </div>
                  <button type="submit" className="btn-secondary text-xs">
                    Log growth
                  </button>
                </form>

                {(activeMember?.growthLogs || []).length > 0 && (
                  <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded text-xs">
                    {activeMember.growthLogs.slice(0, 4).map((g) => (
                      <div key={g.id} className="p-2.5 flex items-center justify-between font-mono tabular-nums">
                        <span>{g.ageMonths} mos · {g.weightKg} kg · {g.heightCm} cm</span>
                        <span className="text-[var(--text-subtle)]">{g.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="health-card p-6 space-y-3">
                <h3 className="font-display font-normal text-base text-[var(--text)]">
                  Saved prescriptions &amp; lab records ({vaultItems.length})
                </h3>
                {vaultItems.length === 0 ? (
                  <p className="text-xs text-[var(--text-subtle)]">
                    No documents uploaded yet. Save prescriptions or malaria RDT slips on the left.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded">
                    {vaultItems.map((item) => (
                      <div key={item.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                        <div className="flex items-start gap-3">
                          {sanitizeImageDataUrl(item.imageDataUrl) && (
                            <img
                              src={sanitizeImageDataUrl(item.imageDataUrl)}
                              alt={item.title}
                              className="w-14 h-14 object-cover rounded-lg border border-[var(--border)] shrink-0"
                            />
                          )}
                          <div>
                            <span className="block text-[11px] font-mono text-[var(--accent-text)] mb-0.5">{item.category}</span>
                            <p className="font-semibold text-[var(--text)] text-sm">{item.title}</p>
                            <p className="text-[var(--text-muted)]">
                              {item.memberName}{item.facility ? ` · ${item.facility}` : ''}
                            </p>
                            {item.notes && <p className="text-[var(--text-subtle)] mt-0.5">{item.notes}</p>}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setVaultItems(deleteVaultItem(user.uid, item.id))}
                          className="p-2 text-[var(--text-subtle)] hover:text-[var(--danger)]"
                          aria-label="Delete document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab !== 'account' && (
        <div className="pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[var(--text-muted)]">
            Need to close your Sentinel account or erase local health records?
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab('account')
              setSearchParams({ tab: 'account' })
              setTimeout(() => {
                document.getElementById('opt-out-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }, 80)
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold text-[var(--danger)] bg-[var(--danger-soft)] hover:bg-[rgba(var(--danger-rgb),0.24)] border border-[rgba(var(--danger-rgb),0.36)] transition-colors whitespace-nowrap shrink-0"
          >
            <UserX className="w-4 h-4" />
            <span>Opt out &amp; delete account</span>
          </button>
        </div>
      )}
    </div>
  )
}
