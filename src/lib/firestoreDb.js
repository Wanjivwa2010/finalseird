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
  const recordsRef = collection(db, 'health_records')
  const newDoc = {
    user_id: userId,
    record_type: record.record_type,
    title: record.title,
    summary: record.summary || '',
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
  try {
    const threadsRef = collection(db, 'support_threads')
    const newThread = {
      user_id: userId,
      user_email: userEmail || '',
      subject,
      category: category || 'General',
      status: 'open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    const tRef = await addDoc(threadsRef, newThread)

    const msgsRef = collection(db, 'support_messages')
    await addDoc(msgsRef, {
      thread_id: tRef.id,
      sender: userId,
      sender_email: userEmail || '',
      body: initialMessage,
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
  try {
    const msgsRef = collection(db, 'support_messages')
    const newMsg = {
      thread_id: threadId,
      sender: senderId,
      sender_email: senderEmail || '',
      body,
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
  try {
    const paymentsRef = collection(db, 'mock_payments')
    const newPay = {
      ...paymentData,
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
  const refCol = collection(db, 'facility_verifications')
  const now = new Date().toISOString()
  const cleanDoc = {
    facility_id: String(payload.facility_id || '').slice(0, 120),
    facility_name: String(payload.facility_name || '').slice(0, 160),
    province: String(payload.province || '').slice(0, 80),
    submitted_by: userId,
    staff_name: String(payload.staff_name || 'Verified Staff').slice(0, 120),
    staff_role: String(payload.staff_role || 'Hospital Administrator').slice(0, 80),
    organization: String(payload.organization || '').slice(0, 140),
    credential_id: String(payload.credential_id || '').slice(0, 80),
    phone: String(payload.phone || '').slice(0, 40),
    hours: String(payload.hours || 'Open 24/7').slice(0, 100),
    beds: String(payload.beds || '').slice(0, 20),
    emergency24h: Boolean(payload.emergency24h),
    notes: String(payload.notes || '').slice(0, 400),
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
