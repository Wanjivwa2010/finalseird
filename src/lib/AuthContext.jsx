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
  doc,
  getDoc,
  setDoc,
  OperationType,
  handleFirestoreError,
} from './firebase'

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
      const result = await createUserWithEmailAndPassword(auth, email, password)
      const profileRef = doc(db, 'profiles', result.user.uid)
      const isAdmin = email === 'wanjivwasiwale@gmail.com'
      const requestedRole = VALID_ROLES.includes(options.role) ? options.role : 'individual'
      const newProfile = {
        id: result.user.uid,
        username: username || email.split('@')[0],
        email,
        role: requestedRole,
        organization: options.organization?.trim() || '',
        credential_id: options.credential_id?.trim() || '',
        medical_license: options.medical_license?.trim() || options.credential_id?.trim() || '',
        cadre: options.cadre || '',
        department: options.department || '',
        province: options.province || '',
        work_phone: options.work_phone || '',
        status: options.status || (requestedRole === 'clinical_staff' && !isAdmin ? 'pending' : 'active'),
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
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
