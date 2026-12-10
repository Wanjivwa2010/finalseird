import React, { useState, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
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
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { SecurePatientProfile } from '../components/SecurePatientProfile.jsx'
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
} from '../lib/offlineStores.js'

const PROFILE_TABS = [
  { id: 'medical', label: 'My medical profile', icon: ShieldCheck },
  { id: 'family', label: 'Family, Under-5 & vault', icon: Users },
  { id: 'account', label: 'Account & Opt Out', icon: UserX },
]

export default function PatientProfile() {
  const { user, profile, roleLabel, optOutAndDeleteAccount } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedTab = searchParams.get('tab')
  const [activeTab, setActiveTab] = useState(
    PROFILE_TABS.some((t) => t.id === requestedTab) ? requestedTab : 'medical'
  )
  const [notice, setNotice] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteAck, setDeleteAck] = useState(false)
  const [deletingAccount, setDeletingAccount] = useState(false)

  useEffect(() => {
    if (requestedTab && PROFILE_TABS.some((t) => t.id === requestedTab)) {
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
      bloodGroup: newFamBlood,
      allergies: newFamAllergies || 'None recorded',
    })
    setFamilyMembers(next)
    setActiveMemberId(next[next.length - 1].id)
    setNewFamName('')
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
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
          Personal &amp; family medical profile
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
          Manage your medical history, family Under-5 immunization records, and offline encrypted
          prescriptions in one account-protected space.
        </p>
      </div>

      <div className="flex overflow-x-auto no-scrollbar gap-1.5 bg-[var(--surface-muted)] border border-[var(--border)] p-1 rounded-xl w-fit">
        {PROFILE_TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id
          return (
            <button
              key={id}
              type="button"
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
              <Icon className="w-4 h-4 text-[var(--accent)]" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {notice && (
        <div className="p-3.5 bg-[var(--accent-soft)] border border-[rgba(4,120,87,0.25)] rounded-xl text-xs text-[var(--accent-hover)] flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.25)] rounded-xl text-xs text-[var(--danger)]" role="alert">
          {errorMsg}
        </div>
      )}

      {activeTab === 'medical' ? (
        <SecurePatientProfile />
      ) : activeTab === 'account' ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 health-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-[var(--text)]">
                  Account &amp; data protection
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  {user?.email} · Role: {roleLabel}
                </p>
              </div>
            </div>

            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs bg-[var(--bg)]">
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
          </div>

          <form
            id="opt-out-section"
            onSubmit={handleOptOutDelete}
            className="lg:col-span-7 health-card p-6 space-y-5 border-red-300 bg-red-50/70 scroll-mt-20"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-[var(--danger)] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-[var(--text)]">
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
              <div className="p-3 rounded-xl bg-white border border-[var(--border)] text-xs text-[var(--text-muted)]">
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
          <div className="health-card !p-3.5 flex flex-wrap items-center gap-2">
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

          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 space-y-5">
              <form onSubmit={handleAddFamilyMember} className="health-card p-6 space-y-4">
                <h2 className="font-display font-bold text-lg text-[var(--text)]">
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
                  <label className="field-label">Allergies or chronic conditions</label>
                  <input className="field-input" value={newFamAllergies} onChange={(e) => setNewFamAllergies(e.target.value)} placeholder="e.g. None, or Penicillin allergy" />
                </div>
                <button type="submit" className="btn-primary w-full text-xs">
                  <Plus className="w-4 h-4" />
                  <span>Save family profile offline</span>
                </button>
              </form>

              <form onSubmit={handleAddVaultItem} className="health-card p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-[var(--text)]">
                    Prescription &amp; Lab Vault
                  </h2>
                  <span className="status-badge">Stored offline</span>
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
                    <h3 className="font-display font-bold text-base text-[var(--text)]">
                      {activeMember?.name} — Immunization &amp; Under-5 Tracker
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Blood: {activeMember?.bloodGroup} · Allergies: {activeMember?.allergies}
                    </p>
                  </div>
                  {activeMember?.id !== 'self' && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = deleteFamilyMember(user.uid, activeMember.id)
                        setFamilyMembers(next)
                        setActiveMemberId(next[0]?.id || 'self')
                      }}
                      className="btn-secondary !min-h-[36px] text-xs !text-[var(--danger)]"
                    >
                      Remove profile
                    </button>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-2">
                  {EPI_UNDER5_SCHEDULE.map((epi) => {
                    const done = (activeMember?.under5Vaccines || []).includes(epi.id)
                    return (
                      <label
                        key={epi.id}
                        className={`flex items-start gap-2.5 p-3 min-h-[44px] rounded-xl border text-xs cursor-pointer transition-colors ${
                          done
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-hover)] font-medium'
                            : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={done}
                          onChange={() => setFamilyMembers(toggleMemberVaccine(user.uid, activeMember.id, epi.id))}
                          className="accent-emerald-700 mt-0.5"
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
                  <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl text-xs">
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
                <h3 className="font-display font-bold text-base text-[var(--text)]">
                  Saved prescriptions &amp; lab records ({vaultItems.length})
                </h3>
                {vaultItems.length === 0 ? (
                  <p className="text-xs text-[var(--text-subtle)]">
                    No documents uploaded yet. Save prescriptions or malaria RDT slips on the left.
                  </p>
                ) : (
                  <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-xl">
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
                            <span className="status-badge status-badge--accent mb-1">{item.category}</span>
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
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold text-[var(--danger)] bg-[var(--danger-soft)] hover:bg-red-200 border border-red-300 transition-colors whitespace-nowrap shrink-0"
          >
            <UserX className="w-4 h-4" />
            <span>Opt out &amp; delete account</span>
          </button>
        </div>
      )}
    </div>
  )
}
