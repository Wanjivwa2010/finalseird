import React, { createContext, useContext, useEffect, useState } from 'react'
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  doc,
  getDoc,
  setDoc,
  OperationType,
  handleFirestoreError,
} from './firebase'
import { deleteUserAccountFirestoreData } from './firestoreDb.js'
import { clearCachedProfile } from './securePatientStorage.js'
import { purgeAllUserOfflineStores } from './offlineStores.js'
import {
  assertNoScriptInjection,
  sanitizePlainText,
  validatePasswordStrength,
} from './security.js'

const AuthContext = createContext(null)

export const PREDICTIVE_ROLES = ['health_official', 'ngo', 'researcher']
export const VALID_ROLES = ['individual', 'health_official', 'ngo', 'researcher', 'clinical_staff']

export const ROLE_LABELS = {
  individual: 'Individual',
  health_official: 'Health official',
  ngo: 'NGO',
  researcher: 'Researcher',
  clinical_staff: 'Clinical Staff',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function fetchProfile(uid, userEmail, displayName, signupOptions = null) {
    try {
      const profileRef = doc(db, 'profiles', uid)
      const snap = await getDoc(profileRef)
      if (snap.exists()) {
        const data = snap.data()
        const normalized = {
          role: 'individual',
          organization: '',
          credential_id: '',
          staff_verified: false,
          institutional_verified: false,
          ...data,
        }
        setProfile(normalized)
        return normalized
      } else {
        const username = displayName || (userEmail ? userEmail.split('@')[0] : 'User')
        const isAdmin = userEmail === 'wanjivwasiwale@gmail.com'
        const requestedRole = signupOptions?.role && VALID_ROLES.includes(signupOptions.role)
          ? signupOptions.role
          : 'individual'
        const newProfile = {
          id: uid,
          username,
          email: userEmail || '',
          role: requestedRole,
          organization: signupOptions?.organization?.trim() || '',
          credential_id: signupOptions?.credential_id?.trim() || '',
          is_admin: isAdmin,
          staff_verified: isAdmin,
          institutional_verified: isAdmin,
          subscription_expiry: null,
          created_at: new Date().toISOString(),
        }
        await setDoc(profileRef, newProfile)
        setProfile(newProfile)
        return newProfile
      }
    } catch (err) {
      console.warn('Profile fetch note:', err)
      const isAdminFallback = userEmail === 'wanjivwasiwale@gmail.com'
      const fallbackProfile = {
        id: uid,
        username: displayName || (userEmail ? userEmail.split('@')[0] : 'User'),
        email: userEmail || '',
        role: signupOptions?.role && VALID_ROLES.includes(signupOptions.role)
          ? signupOptions.role
          : 'individual',
        organization: signupOptions?.organization || '',
        credential_id: signupOptions?.credential_id || '',
        is_admin: isAdminFallback,
        staff_verified: isAdminFallback,
        institutional_verified: isAdminFallback,
        subscription_expiry: null,
      }
      setProfile(fallbackProfile)
      return fallbackProfile
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        setUser(fbUser)
        await fetchProfile(fbUser.uid, fbUser.email, fbUser.displayName)
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  async function signInWithGoogle(signupOptions = null) {
    try {
      const result = await signInWithPopup(auth, googleProvider)
      const prof = await fetchProfile(
        result.user.uid,
        result.user.email,
        result.user.displayName,
        signupOptions
      )
      return { data: result.user, profile: prof, error: null }
    } catch (err) {
      console.error('Google sign in error:', err)
      return { data: null, profile: null, error: err }
    }
  }

  async function signInWithEmail(email, password) {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password)
      const prof = await fetchProfile(result.user.uid, result.user.email, result.user.displayName)
      return { data: result.user, profile: prof, error: null }
    } catch (err) {
      return { data: null, profile: null, error: err }
    }
  }

  async function signUpWithEmail(email, password, username, options = {}) {
    try {
      const cleanEmail = sanitizePlainText(email, 160)
      const cleanUsername = sanitizePlainText(username || cleanEmail.split('@')[0], 120)
      assertNoScriptInjection({
        username: cleanUsername,
        email: cleanEmail,
        organization: options.organization || '',
        credential_id: options.credential_id || '',
        verification_notes: options.verification_notes || '',
      })

      const strength = validatePasswordStrength(password, cleanEmail)
      if (!strength.valid) {
        return {
          data: null,
          profile: null,
          error: new Error(strength.errors[0] || 'Password does not meet security requirements.'),
        }
      }

      const result = await createUserWithEmailAndPassword(auth, cleanEmail, password)
      const profileRef = doc(db, 'profiles', result.user.uid)
      const isAdmin = cleanEmail === 'wanjivwasiwale@gmail.com'
      const requestedRole = VALID_ROLES.includes(options.role) ? options.role : 'individual'
      const newProfile = {
        id: result.user.uid,
        username: cleanUsername || cleanEmail.split('@')[0],
        email: cleanEmail,
        role: requestedRole,
        organization: sanitizePlainText(options.organization || '', 160),
        credential_id: sanitizePlainText(options.credential_id || '', 100),
        medical_license: sanitizePlainText(options.medical_license || options.credential_id || '', 100),
        cadre: sanitizePlainText(options.cadre || '', 120),
        department: sanitizePlainText(options.department || '', 120),
        province: sanitizePlainText(options.province || '', 80),
        district: sanitizePlainText(options.district || '', 100),
        work_phone: sanitizePlainText(options.work_phone || '', 60),
        verification_notes: sanitizePlainText(options.verification_notes || '', 500),
        status: options.status || (requestedRole === 'clinical_staff' && !isAdmin ? 'pending' : 'active'),
        staff_approval_status:
          options.staff_approval_status || (requestedRole === 'clinical_staff' && !isAdmin ? 'pending' : null),
        is_admin: isAdmin,
        staff_verified: isAdmin,
        institutional_verified: isAdmin,
        subscription_expiry: null,
        created_at: new Date().toISOString(),
      }
      try {
        await setDoc(profileRef, newProfile)
      } catch (writeErr) {
        handleFirestoreError(writeErr, OperationType.CREATE, `profiles/${result.user.uid}`)
      }
      setProfile(newProfile)
      return { data: result.user, profile: newProfile, error: null }
    } catch (err) {
      return { data: null, profile: null, error: err }
    }
  }

  async function signOutUser() {
    try {
      await fbSignOut(auth)
      setUser(null)
      setProfile(null)
    } catch (err) {
      console.error('Sign out error:', err)
    }
  }

  async function refreshProfile() {
    if (user) {
      await fetchProfile(user.uid, user.email, user.displayName)
    }
  }

  const role = profile?.role || 'individual'
  const isAdmin = !!profile?.is_admin
  const isVerifiedStaff = isAdmin || Boolean(profile?.staff_verified)
  const isInstitutionalVerified = isAdmin || Boolean(profile?.institutional_verified)
  const isSubscribed = !!(
    profile?.subscription_expiry &&
    new Date(profile.subscription_expiry) > new Date()
  )
  const hasPredictiveRole = PREDICTIVE_ROLES.includes(role)
  const canAccessPredictor = isAdmin
  const isPredictivePending = !isAdmin && hasPredictiveRole
  const showAds = false

  async function optOutAndDeleteAccount({ currentPassword = '' } = {}) {
    const currentUser = auth.currentUser
    if (!currentUser) {
      throw new Error('You must be signed in to delete your account.')
    }

    const uid = currentUser.uid
    const usesPassword = currentUser.providerData?.some((p) => p.providerId === 'password')
    const usesGoogle = currentUser.providerData?.some((p) => p.providerId === 'google.com')

    if (usesPassword && currentPassword) {
      const cred = EmailAuthProvider.credential(currentUser.email, currentPassword)
      await reauthenticateWithCredential(currentUser, cred)
    } else if (usesGoogle && !usesPassword) {
      await reauthenticateWithPopup(currentUser, googleProvider)
    }

    await deleteUserAccountFirestoreData(uid)
    clearCachedProfile(uid)
    purgeAllUserOfflineStores(uid)

    try {
      await deleteUser(currentUser)
    } catch (err) {
      if (err?.code === 'auth/requires-recent-login') {
        const reauthErr = new Error(
          usesPassword
            ? 'Please enter your current password to confirm account deletion.'
            : 'Please re-confirm sign-in before deleting your account.'
        )
        reauthErr.requiresRecentLogin = true
        throw reauthErr
      }
      throw err
    }

    setUser(null)
    setProfile(null)
    return { deleted: true }
  }

  const value = {
    user,
    profile,
    loading,
    role,
    roleLabel: ROLE_LABELS[role] || 'Individual',
    isAdmin,
    isVerifiedStaff,
    isInstitutionalVerified,
    isPredictivePending,
    isSubscribed,
    canAccessPredictor,
    showAds,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut: signOutUser,
    refreshProfile,
    optOutAndDeleteAccount,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
