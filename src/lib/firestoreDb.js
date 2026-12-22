import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  OperationType,
  handleFirestoreError,
} from './firebase'
import { assertNoScriptInjection, sanitizePlainText } from './security.js'
import {
  buildBulletinDocument,
  buildBulletinUpdateFields,
  cacheBulletinsLocally,
  getCachedBulletinsLocally,
  sortBulletins,
} from './bulletins.js'

// SIMULATION RUNS (Health Officials, NGOs, Researchers & Admins only)
export async function saveSimulationRun(userId, runData) {
  const runsRef = collection(db, 'simulation_runs')
  const newDoc = {
    owner: userId,
    location: runData.location,
    disease: runData.disease,
    population: Number(runData.population),
    initial_infected: Number(runData.initial_infected || 1),
    initial_exposed: Number(runData.initial_exposed || 0),
    days: Number(runData.days),
    beta: Number(runData.beta),
    gamma: Number(runData.gamma),
    sigma: Number(runData.sigma),
    mu: Number(runData.mu),
    vaccination_rate: Number(runData.vaccination_rate || 0),
    weather_amplitude: Number(runData.weather_amplitude || 0),
    campus_area_m2: runData.campus_area_m2 ? Number(runData.campus_area_m2) : null,
    density_modifier: runData.density_modifier ? Number(runData.density_modifier) : null,
    effective_beta: runData.effective_beta ? Number(runData.effective_beta) : null,
    method: runData.method || 'rk4',
    r0: runData.r0 ? Number(runData.r0) : null,
    peak_infected: runData.peak_infected ? Number(runData.peak_infected) : null,
    total_deaths: runData.total_deaths ? Number(runData.total_deaths) : null,
    results_json: runData.results_json || runData,
    created_at: new Date().toISOString(),
  }
  try {
    const ref = await addDoc(runsRef, newDoc)
    return { id: ref.id, ...newDoc }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'simulation_runs')
  }
}

export async function getUserSimulationRuns(userId, isAdmin = false) {
  const runsRef = collection(db, 'simulation_runs')
  try {
    const q = isAdmin
      ? query(runsRef, orderBy('created_at', 'desc'), limit(100))
      : query(runsRef, where('owner', '==', userId), orderBy('created_at', 'desc'), limit(100))
    const snapshot = await getDocs(q)
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    try {
      const q = isAdmin
        ? query(runsRef, limit(100))
        : query(runsRef, where('owner', '==', userId), limit(100))
      const snapshot = await getDocs(q)
      return snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, 'simulation_runs')
    }
  }
}

export async function getSimulationRunById(id) {
  try {
    const docRef = doc(db, 'simulation_runs', id)
    const snap = await getDoc(docRef)
    if (!snap.exists()) return null
    return { id: snap.id, ...snap.data() }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `simulation_runs/${id}`)
  }
}

export async function deleteSimulationRun(id) {
  try {
    const docRef = doc(db, 'simulation_runs', id)
    await deleteDoc(docRef)
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `simulation_runs/${id}`)
  }
}

// PERSONAL E-HEALTH RECORDS (Vitals, Triage, Medications, Wellness)
export async function saveHealthRecord(userId, record) {
  assertNoScriptInjection({ title: record?.title, summary: record?.summary })
  const recordsRef = collection(db, 'health_records')
  const newDoc = {
    user_id: userId,
    record_type: record.record_type,
    title: sanitizePlainText(record.title, 160),
    summary: sanitizePlainText(record.summary || '', 600),
    data: record.data || {},
    created_at: new Date().toISOString(),
  }
  try {
    const ref = await addDoc(recordsRef, newDoc)
    return { id: ref.id, ...newDoc }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'health_records')
  }
}

export async function getUserHealthRecords(userId, recordType = null) {
  const recordsRef = collection(db, 'health_records')
  try {
    const q = recordType
      ? query(
          recordsRef,
          where('user_id', '==', userId),
          where('record_type', '==', recordType),
          limit(50)
        )
      : query(recordsRef, where('user_id', '==', userId), limit(100))
    const snapshot = await getDocs(q)
    return snapshot.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'health_records')
  }
}

export async function deleteHealthRecord(recordId) {
  try {
    await deleteDoc(doc(db, 'health_records', recordId))
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `health_records/${recordId}`)
  }
}

// PRODUCT KEYS
export async function getProductKeys() {
  try {
    const keysRef = collection(db, 'product_keys')
    const snap = await getDocs(query(keysRef, limit(100)))
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'product_keys')
  }
}

export async function createProductKey(keyData) {
  try {
    const keysRef = collection(db, 'product_keys')
    const newKey = {
      code: keyData.code.trim().toUpperCase(),
      price_zmw: Number(keyData.price_zmw || 550),
      duration_days: Number(keyData.duration_days || 365),
      is_used: false,
      used_by: null,
      used_at: null,
      note: keyData.note || '',
      created_at: new Date().toISOString(),
    }
    const ref = await addDoc(keysRef, newKey)
    return { id: ref.id, ...newKey }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'product_keys')
  }
}

export async function redeemProductKey(userId, keyCode) {
  const cleanCode = keyCode.trim().toUpperCase()
  const keysRef = collection(db, 'product_keys')
  try {
    const q = query(keysRef, where('code', '==', cleanCode), limit(1))
    const snap = await getDocs(q)

    if (snap.empty) {
      return { success: false, message: 'That product key was not found.' }
    }

    const keyDoc = snap.docs[0]
    const key = keyDoc.data()

    if (key.is_used) {
      return { success: false, message: 'That product key has already been used.' }
    }

    const profileRef = doc(db, 'profiles', userId)
    const profileSnap = await getDoc(profileRef)
    const currentExpiry = profileSnap.exists() ? profileSnap.data().subscription_expiry : null

    const days = key.duration_days || 365
    const newExpiry =
      currentExpiry && new Date(currentExpiry) > new Date()
        ? new Date(new Date(currentExpiry).getTime() + days * 86400000).toISOString()
        : new Date(Date.now() + days * 86400000).toISOString()

    await updateDoc(doc(db, 'product_keys', keyDoc.id), {
      is_used: true,
      used_by: userId,
      used_at: new Date().toISOString(),
    })

    await updateDoc(profileRef, {
      subscription_expiry: newExpiry,
      activated_key_id: keyDoc.id,
      updated_at: new Date().toISOString(),
    })

    return { success: true, message: 'Key redeemed — membership extended.', new_expiry: newExpiry }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'product_keys')
  }
}

// PROFILES (ADMIN)
export async function getAllProfiles() {
  try {
    const profilesRef = collection(db, 'profiles')
    const snap = await getDocs(query(profilesRef, limit(200)))
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'profiles')
  }
}

export async function updateProfileAdmin(userId, updates) {
  try {
    const profileRef = doc(db, 'profiles', userId)
    await updateDoc(profileRef, { ...updates, updated_at: new Date().toISOString() })
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${userId}`)
  }
}

// SECURE PATIENT MEDICAL PROFILE & HISTORY
export async function getPatientMedicalProfile(userId) {
  if (!userId) return null
  try {
    const profileRef = doc(db, 'profiles', userId)
    const snap = await getDoc(profileRef)
    if (!snap.exists()) return null
    return snap.data()?.medical_profile || null
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `profiles/${userId}`)
  }
}

export async function savePatientMedicalProfile(userId, medicalProfile) {
  if (!userId) return null
  try {
    const profileRef = doc(db, 'profiles', userId)
    const now = new Date().toISOString()
    await updateDoc(profileRef, {
      medical_profile: medicalProfile,
      updated_at: now,
    })
    return { ...medicalProfile, syncedAt: now }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${userId}`)
  }
}

// SUPPORT TICKETS
export async function getSupportThreads(userId, isAdmin = false) {
  try {
    const threadsRef = collection(db, 'support_threads')
    const q = isAdmin
      ? query(threadsRef, limit(100))
      : query(threadsRef, where('user_id', '==', userId), limit(50))
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'support_threads')
  }
}

export async function createSupportThread(userId, subject, category, initialMessage, userEmail) {
  assertNoScriptInjection({ subject, category, initialMessage })
  try {
    const threadsRef = collection(db, 'support_threads')
    const newThread = {
      user_id: userId,
      user_email: sanitizePlainText(userEmail || '', 160),
      subject: sanitizePlainText(subject, 160),
      category: sanitizePlainText(category || 'General', 80) || 'General',
      status: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    const tRef = await addDoc(threadsRef, newThread)

    const msgsRef = collection(db, 'support_messages')
    await addDoc(msgsRef, {
      thread_id: tRef.id,
      sender: userId,
      sender_email: sanitizePlainText(userEmail || '', 160),
      body: sanitizePlainText(initialMessage, 2000),
      created_at: new Date().toISOString(),
    })

    return { id: tRef.id, ...newThread }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'support_threads')
  }
}

export async function getSupportMessages(threadId) {
  try {
    const msgsRef = collection(db, 'support_messages')
    const snap = await getDocs(query(msgsRef, where('thread_id', '==', threadId), limit(100)))
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'support_messages')
  }
}

export async function addSupportMessage(threadId, senderId, body, senderEmail) {
  assertNoScriptInjection({ body })
  try {
    const msgsRef = collection(db, 'support_messages')
    const newMsg = {
      thread_id: threadId,
      sender: senderId,
      sender_email: sanitizePlainText(senderEmail || '', 160),
      body: sanitizePlainText(body, 2000),
      created_at: new Date().toISOString(),
    }
    const ref = await addDoc(msgsRef, newMsg)

    await updateDoc(doc(db, 'support_threads', threadId), {
      updated_at: new Date().toISOString(),
    })

    return { id: ref.id, ...newMsg }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'support_messages')
  }
}

export async function updateSupportThreadStatus(threadId, status) {
  try {
    const threadRef = doc(db, 'support_threads', threadId)
    await updateDoc(threadRef, { status, updated_at: new Date().toISOString() })
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `support_threads/${threadId}`)
  }
}

// MOCK PAYMENTS & BILLING
export async function createMockPayment(paymentData) {
  assertNoScriptInjection(paymentData)
  const resolvedUserId = paymentData.userId || paymentData.user_id || ''
  if (!resolvedUserId) {
    throw new Error('You must be signed in to submit a payment record.')
  }
  const amountText = paymentData.amount
    ? String(paymentData.amount)
    : paymentData.amount_zmw
    ? `ZMW ${Number(paymentData.amount_zmw)}`
    : 'ZMW 0'
  const allowedStatus = paymentData.status === 'completed' ? 'completed' : 'pending'
  try {
    const paymentsRef = collection(db, 'mock_payments')
    const newPay = {
      userId: sanitizePlainText(resolvedUserId, 128),
      userEmail: sanitizePlainText(paymentData.userEmail || paymentData.user_email || '', 160),
      plan: sanitizePlainText(paymentData.plan || 'annual_license', 80),
      amount: sanitizePlainText(amountText, 40),
      provider: sanitizePlainText(paymentData.provider || paymentData.network || 'mobile_money', 80),
      phone: sanitizePlainText(paymentData.phone || paymentData.phone_number || '', 40),
      reference: sanitizePlainText(
        paymentData.reference || `MOM-${Date.now().toString(36).toUpperCase()}`,
        100
      ),
      status: allowedStatus,
      created_at: new Date().toISOString(),
    }
    const ref = await addDoc(paymentsRef, newPay)
    return { id: ref.id, ...newPay }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'mock_payments')
  }
}

export async function submitPaymentRecord(paymentData) {
  return createMockPayment(paymentData)
}

export async function activateUserSubscription(userId, days = 365) {
  if (!userId) return
  try {
    const profileRef = doc(db, 'profiles', userId)
    const profileSnap = await getDoc(profileRef)
    const currentExpiry = profileSnap.exists() ? profileSnap.data().subscription_expiry : null

    const newExpiry =
      currentExpiry && new Date(currentExpiry) > new Date()
        ? new Date(new Date(currentExpiry).getTime() + days * 86400000).toISOString()
        : new Date(Date.now() + days * 86400000).toISOString()

    await updateDoc(profileRef, {
      subscription_expiry: newExpiry,
      updated_at: new Date().toISOString(),
    })
    return newExpiry
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `profiles/${userId}`)
  }
}

// FACILITY VERIFICATION REQUESTS (Verified Staff Submit -> Admin Approves/Rejects)
export async function submitFacilityVerificationRequest(userId, payload) {
  if (!userId) throw new Error('Account sign-in required.')
  assertNoScriptInjection(payload)
  const refCol = collection(db, 'facility_verifications')
  const now = new Date().toISOString()
  const cleanDoc = {
    facility_id: sanitizePlainText(payload.facility_id || '', 120),
    facility_name: sanitizePlainText(payload.facility_name || '', 160),
    province: sanitizePlainText(payload.province || '', 80),
    submitted_by: userId,
    staff_name: sanitizePlainText(payload.staff_name || 'Verified Staff', 120),
    staff_role: sanitizePlainText(payload.staff_role || 'Hospital Administrator', 80),
    organization: sanitizePlainText(payload.organization || '', 140),
    credential_id: sanitizePlainText(payload.credential_id || '', 80),
    phone: sanitizePlainText(payload.phone || '', 40),
    hours: sanitizePlainText(payload.hours || 'Open 24/7', 100),
    beds: sanitizePlainText(payload.beds || '', 20),
    emergency24h: Boolean(payload.emergency24h),
    notes: sanitizePlainText(payload.notes || '', 400),
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    created_at: now,
  }
  try {
    const docRef = await addDoc(refCol, cleanDoc)
    return { id: docRef.id, ...cleanDoc }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'facility_verifications')
  }
}

export async function getApprovedFacilityVerifications() {
  try {
    const refCol = collection(db, 'facility_verifications')
    const q = query(refCol, where('status', '==', 'approved'), limit(200))
    const snap = await getDocs(q)
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
  } catch (err) {
    console.warn('Approved facility verification fetch skipped:', err?.message)
    return []
  }
}

export async function getMyFacilityVerificationRequests(userId) {
  if (!userId) return []
  try {
    const refCol = collection(db, 'facility_verifications')
    const q = query(refCol, where('submitted_by', '==', userId), limit(50))
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'facility_verifications')
  }
}

export async function getAllFacilityVerificationRequests() {
  try {
    const refCol = collection(db, 'facility_verifications')
    const snap = await getDocs(query(refCol, limit(200)))
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'facility_verifications')
  }
}

export async function reviewFacilityVerificationRequest(requestId, adminUid, decision, reviewNote = '') {
  if (!['approved', 'rejected'].includes(decision)) {
    throw new Error('Invalid review decision.')
  }
  try {
    const ref = doc(db, 'facility_verifications', requestId)
    await updateDoc(ref, {
      status: decision,
      reviewed_by: adminUid,
      reviewed_at: new Date().toISOString(),
      review_note: String(reviewNote || '').slice(0, 300),
    })
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `facility_verifications/${requestId}`)
  }
}

// CLINICAL STAFF APPLICATION FORMS (Applicants Submit -> Admin Reviews & Approves/Rejects)
export async function submitStaffApplication(userId, payload) {
  if (!userId) throw new Error('Account sign-in required.')
  assertNoScriptInjection(payload)
  const refCol = collection(db, 'staff_applications')
  const now = new Date().toISOString()
  const cleanDoc = {
    applicant_uid: userId,
    full_name: sanitizePlainText(payload.full_name || 'Clinical Staff Applicant', 140),
    email: sanitizePlainText(payload.email || '', 160),
    hospital_name: sanitizePlainText(payload.hospital_name || 'Health Facility', 180),
    cadre: sanitizePlainText(payload.cadre || '', 120),
    department: sanitizePlainText(payload.department || '', 120),
    province: sanitizePlainText(payload.province || '', 80),
    district: sanitizePlainText(payload.district || '', 100),
    medical_license: sanitizePlainText(payload.medical_license || '', 100),
    work_phone: sanitizePlainText(payload.work_phone || '', 60),
    verification_notes: sanitizePlainText(payload.verification_notes || '', 500),
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    created_at: now,
  }
  try {
    const docRef = await addDoc(refCol, cleanDoc)
    return { id: docRef.id, ...cleanDoc }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'staff_applications')
  }
}

export async function getMyStaffApplications(userId) {
  if (!userId) return []
  try {
    const refCol = collection(db, 'staff_applications')
    const q = query(refCol, where('applicant_uid', '==', userId), limit(25))
    const snap = await getDocs(q)
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'staff_applications')
  }
}

export async function getAllStaffApplications() {
  try {
    const refCol = collection(db, 'staff_applications')
    const snap = await getDocs(query(refCol, limit(200)))
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'staff_applications')
  }
}

export async function reviewStaffApplication(
  applicationId,
  applicantUid,
  adminUid,
  decision,
  reviewNote = ''
) {
  if (!['approved', 'rejected'].includes(decision)) {
    throw new Error('Invalid review decision.')
  }
  const now = new Date().toISOString()
  try {
    if (applicationId) {
      await updateDoc(doc(db, 'staff_applications', applicationId), {
        status: decision,
        reviewed_by: adminUid,
        reviewed_at: now,
        review_note: String(reviewNote || '').slice(0, 300),
      })
    }
    if (applicantUid) {
      await updateDoc(doc(db, 'profiles', applicantUid), {
        role: decision === 'approved' ? 'clinical_staff' : 'individual',
        staff_verified: decision === 'approved',
        status: decision === 'approved' ? 'active' : 'rejected',
        staff_approval_status: decision,
        updated_at: now,
      })
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `staff_applications/${applicationId || applicantUid}`)
  }
}

// USER OPT-OUT: Delete user-owned Firestore documents and profile before Firebase Auth account deletion
async function deleteCollectionDocsByOwner(collectionName, ownerField, userId) {
  try {
    const colRef = collection(db, collectionName)
    const snap = await getDocs(query(colRef, where(ownerField, '==', userId), limit(200)))
    for (const d of snap.docs) {
      try {
        await deleteDoc(doc(db, collectionName, d.id))
      } catch {
        // Skip protected/non-deletable individual records (e.g. already-approved directory updates)
      }
    }
  } catch {
    // Collection query may be empty or restricted for non-admin roles
  }
}

export async function deleteUserAccountFirestoreData(userId) {
  if (!userId) throw new Error('User ID is required for account deletion.')
  await Promise.all([
    deleteCollectionDocsByOwner('health_records', 'user_id', userId),
    deleteCollectionDocsByOwner('staff_applications', 'applicant_uid', userId),
    deleteCollectionDocsByOwner('support_messages', 'sender', userId),
    deleteCollectionDocsByOwner('support_threads', 'user_id', userId),
    deleteCollectionDocsByOwner('facility_verifications', 'submitted_by', userId),
    deleteCollectionDocsByOwner('simulation_runs', 'owner', userId),
  ])

  try {
    await deleteDoc(doc(db, 'profiles', userId))
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `profiles/${userId}`)
  }
}

// NGO & HEALTH-OFFICE PILOT REQUESTS (Public or authenticated submit -> Admin review queue)
const ALLOWED_ORG_TYPES = [
  'ngo',
  'district_health_office',
  'ministry_of_health',
  'hospital_group',
  'research_institution',
  'other',
]

export async function submitPilotRequest(payload, userId = null) {
  assertNoScriptInjection(payload)
  const orgName = sanitizePlainText(payload.organization_name || '', 180)
  const contactName = sanitizePlainText(payload.contact_name || '', 140)
  const workEmail = sanitizePlainText(payload.work_email || '', 160)
  if (!orgName || !contactName || !workEmail || !workEmail.includes('@')) {
    throw new Error('Please provide your organization name, contact name, and a valid work email.')
  }
  const orgType = ALLOWED_ORG_TYPES.includes(payload.organization_type)
    ? payload.organization_type
    : 'ngo'
  const focusAreas = Array.isArray(payload.focus_areas)
    ? payload.focus_areas.slice(0, 10).map((f) => sanitizePlainText(f, 80)).filter(Boolean)
    : []

  const cleanDoc = {
    requester_uid: userId || null,
    organization_name: orgName,
    organization_type: orgType,
    contact_name: contactName,
    work_email: workEmail,
    phone: sanitizePlainText(payload.phone || '', 60),
    province: sanitizePlainText(payload.province || '', 80),
    district: sanitizePlainText(payload.district || '', 100),
    focus_areas: focusAreas,
    timeline: sanitizePlainText(payload.timeline || '', 80),
    message: sanitizePlainText(payload.message || '', 1000),
    status: 'pending',
    reviewed_by: null,
    reviewed_at: null,
    created_at: new Date().toISOString(),
  }

  try {
    const docRef = await addDoc(collection(db, 'pilot_requests'), cleanDoc)
    return { id: docRef.id, ...cleanDoc }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'pilot_requests')
  }
}

export async function getAllPilotRequests() {
  try {
    const snap = await getDocs(query(collection(db, 'pilot_requests'), limit(200)))
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'pilot_requests')
  }
}

export async function updatePilotRequestStatus(requestId, adminUid, status, reviewNote = '') {
  if (!['pending', 'contacted', 'approved', 'archived'].includes(status)) {
    throw new Error('Invalid pilot request status.')
  }
  try {
    await updateDoc(doc(db, 'pilot_requests', requestId), {
      status,
      reviewed_by: adminUid,
      reviewed_at: new Date().toISOString(),
      review_note: sanitizePlainText(reviewNote || '', 400),
    })
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `pilot_requests/${requestId}`)
  }
}

// INSTITUTIONAL OUTBREAK ANNOUNCEMENTS & PUBLIC HEALTH ARTICLES
export async function publishHealthBulletin(user, profile, payload) {
  if (!user?.uid) {
    throw new Error('Sign in with a verified health institution account to publish.')
  }
  const authorRole = profile?.is_admin ? 'admin' : profile?.role || 'health_official'
  const newBulletin = buildBulletinDocument(payload, {
    uid: user.uid,
    name: profile?.username || user.displayName || user.email?.split('@')[0] || 'Institution',
    organization: profile?.organization || '',
    role: authorRole,
  })
  try {
    const docRef = await addDoc(collection(db, 'health_bulletins'), newBulletin)
    const saved = { id: docRef.id, ...newBulletin }
    if (saved.status === 'published') {
      const cached = getCachedBulletinsLocally()
      cacheBulletinsLocally([saved, ...cached.filter((item) => item.id !== saved.id)])
    }
    return saved
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, 'health_bulletins')
  }
}

function withNetworkTimeout(promise, ms = 3500) {
  let timer = null
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Network timeout')), ms)
  })
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timer))
}

export async function getPublishedHealthBulletins(limitCount = 50) {
  const cached = getCachedBulletinsLocally()
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return cached
  }
  try {
    const q = query(
      collection(db, 'health_bulletins'),
      where('status', '==', 'published'),
      limit(limitCount)
    )
    const snap = await withNetworkTimeout(getDocs(q), 3500)
    const list = sortBulletins(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    cacheBulletinsLocally(list)
    return list
  } catch (err) {
    if (cached.length > 0) return cached
    console.warn('Health bulletins fetch note:', err?.message)
    return []
  }
}

export async function getInstitutionalHealthBulletins(limitCount = 100) {
  try {
    const snap = await withNetworkTimeout(
      getDocs(query(collection(db, 'health_bulletins'), limit(limitCount))),
      4500
    )
    return sortBulletins(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'health_bulletins')
  }
}

export async function updateHealthBulletin(bulletinId, updates) {
  const cleanUpdates = buildBulletinUpdateFields(updates)
  try {
    await updateDoc(doc(db, 'health_bulletins', bulletinId), cleanUpdates)
    return cleanUpdates
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `health_bulletins/${bulletinId}`)
  }
}

export async function deleteHealthBulletin(bulletinId) {
  try {
    await deleteDoc(doc(db, 'health_bulletins', bulletinId))
    const remaining = getCachedBulletinsLocally().filter((item) => item.id !== bulletinId)
    cacheBulletinsLocally(remaining)
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `health_bulletins/${bulletinId}`)
  }
}

