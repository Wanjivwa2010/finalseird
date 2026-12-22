import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import {
  Search,
  Phone,
  PhoneCall,
  Mail,
  MapPin,
  Clock,
  ExternalLink,
  Database,
  ShieldCheck,
  CheckCircle2,
  Store,
  LocateFixed,
  X,
  Bookmark,
} from 'lucide-react'
import { sanitizeSafeUrl } from '../lib/security.js'
import {
  HOSPITALS_DIRECTORY,
  HOSPITAL_PROVINCES,
  FACILITY_TYPES,
  OPERATOR_TYPES,
  DATASET_SOURCES,
} from '../lib/hospitalsDirectory.js'
import {
  getFacilityVerifications,
  cacheApprovedFacilityVerifications,
  getCallbackRequests,
  addCallbackRequest,
  getFavoriteHospitalIds,
  toggleFavoriteHospital,
  PARTNER_CARE_LISTINGS,
} from '../lib/offlineStores.js'
import {
  getApprovedFacilityVerifications,
  getMyFacilityVerificationRequests,
  submitFacilityVerificationRequest,
} from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { HospitalMapPanel } from '../components/hospitals/HospitalMapPanel.jsx'
import { HospitalDetailPanel } from '../components/hospitals/HospitalDetailPanel.jsx'
import { CallbackModal, VerifyFacilityModal } from '../components/hospitals/HospitalModals.jsx'

const MAP_MARKER_LIMIT = 250
const PAGE_SIZE = 30
const SERVICE_CHIPS = [
  'All',
  'Maternity',
  'Emergency',
  'Laboratory',
  'Pharmacy',
  'Pediatrics',
  'Infectious Disease',
]

// Precompute normalized search blob once for fast offline filtering across 2,843+ facilities
const INDEXED_HOSPITALS = HOSPITALS_DIRECTORY.map((h) => ({
  ...h,
  _searchIndex: [
    h.name,
    h.city,
    h.district,
    h.province,
    h.address,
    h.type,
    h.subType,
    h.operator,
    ...(Array.isArray(h.services) ? h.services : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase(),
}))

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

export default function Hospitals() {
  const { user, profile, isVerifiedStaff, showAds } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [provinceFilter, setProvinceFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [operatorFilter, setOperatorFilter] = useState('All')
  const [onlyEmergency, setOnlyEmergency] = useState(false)
  const [onlyDirectPhone, setOnlyDirectPhone] = useState(false)
  const [serviceFilter, setServiceFilter] = useState('All')
  const [favoriteIds, setFavoriteIds] = useState(() => getFavoriteHospitalIds())
  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [selectedId, setSelectedId] = useState(INDEXED_HOSPITALS[0].id)
  const [copiedId, setCopiedId] = useState(null)

  // GPS nearest-clinic sorting state
  const [userLocation, setUserLocation] = useState(null)
  const [gpsLoading, setGpsLoading] = useState(false)
  const [gpsError, setGpsError] = useState('')

  const [verifications, setVerifications] = useState(() => getFacilityVerifications())
  const [myRequests, setMyRequests] = useState([])
  const [callbacks, setCallbacks] = useState(() => getCallbackRequests(user?.uid || null))

  // Modals state
  const [callbackModalOpen, setCallbackModalOpen] = useState(false)
  const [cbName, setCbName] = useState('')
  const [cbPhone, setCbPhone] = useState('')
  const [cbWindow, setCbWindow] = useState('Today (Morning)')
  const [cbReason, setCbReason] = useState('')
  const [cbNotice, setCbNotice] = useState('')
  const [cbError, setCbError] = useState('')

  const [verifyModalOpen, setVerifyModalOpen] = useState(false)
  const [verPhone, setVerPhone] = useState('')
  const [verHours, setVerHours] = useState('')
  const [verBeds, setVerBeds] = useState('')
  const [verEmergency, setVerEmergency] = useState(true)
  const [verStaffRole, setVerStaffRole] = useState('Hospital Administrator')
  const [verNotes, setVerNotes] = useState('')
  const [verSubmitting, setVerSubmitting] = useState(false)
  const [verError, setVerError] = useState('')

  const mapRef = useRef(null)
  const markersRef = useRef(new Map())

  // 120ms debounce keeps mobile typing snappy
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 120)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    setCallbacks(getCallbackRequests(user?.uid || null))
    if (profile?.username && !cbName) {
      setCbName(profile.username)
    }
  }, [user?.uid, profile?.username])

  useEffect(() => {
    let active = true
    getApprovedFacilityVerifications()
      .then((approved) => {
        if (!active) return
        const cached = cacheApprovedFacilityVerifications(approved)
        setVerifications(cached)
      })
      .catch(() => {})

    if (user?.uid && isVerifiedStaff) {
      getMyFacilityVerificationRequests(user.uid)
        .then((reqs) => {
          if (active) setMyRequests(reqs || [])
        })
        .catch(() => {})
    } else {
      setMyRequests([])
    }
    return () => {
      active = false
    }
  }, [user?.uid, isVerifiedStaff])

  const mergedDirectory = useMemo(() => {
    return INDEXED_HOSPITALS.map((h) => {
      const ov = verifications[h.id]
      const base = ov ? { ...h, ...ov } : h
      if (userLocation && typeof base.lat === 'number' && typeof base.lng === 'number') {
        return {
          ...base,
          distanceKm: haversineKm(userLocation.lat, userLocation.lng, base.lat, base.lng),
        }
      }
      return base
    })
  }, [verifications, userLocation])

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    const terms = q ? q.split(/\s+/).filter(Boolean) : []
    const list = mergedDirectory.filter((h) => {
      if (provinceFilter !== 'All' && h.province !== provinceFilter) return false
      if (typeFilter !== 'All' && h.type !== typeFilter) return false
      if (operatorFilter !== 'All' && h.operator !== operatorFilter) return false
      if (onlyEmergency && !h.emergency24h) return false
      if (onlyDirectPhone && !h.phone) return false
      if (onlyFavorites && !favoriteIds.includes(h.id)) return false
      if (serviceFilter !== 'All' && !h._searchIndex.includes(serviceFilter.toLowerCase())) return false
      if (terms.length === 0) return true
      return terms.every((term) => h._searchIndex.includes(term))
    })

    if (userLocation) {
      list.sort((a, b) => (a.distanceKm ?? 99999) - (b.distanceKm ?? 99999))
    }
    return list
  }, [
    mergedDirectory,
    debouncedSearch,
    provinceFilter,
    typeFilter,
    operatorFilter,
    onlyEmergency,
    onlyDirectPhone,
    onlyFavorites,
    favoriteIds,
    serviceFilter,
    userLocation,
  ])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [
    debouncedSearch,
    provinceFilter,
    typeFilter,
    operatorFilter,
    onlyEmergency,
    onlyDirectPhone,
    onlyFavorites,
    serviceFilter,
    userLocation,
  ])

  const selectedHospital = useMemo(
    () => filtered.find((h) => h.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  )

  const selectedPendingRequest = useMemo(
    () =>
      selectedHospital
        ? myRequests.find((r) => r.facility_id === selectedHospital.id && r.status === 'pending')
        : null,
    [myRequests, selectedHospital]
  )

  const visibleList = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount])

  const mapFacilities = useMemo(() => {
    const slice = filtered.slice(0, MAP_MARKER_LIMIT)
    if (selectedHospital && !slice.some((h) => h.id === selectedHospital.id)) {
      return [selectedHospital, ...slice.slice(0, MAP_MARKER_LIMIT - 1)]
    }
    return slice
  }, [filtered, selectedHospital])

  const handleSortNearest = () => {
    setGpsError('')
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Location services are not supported in this browser.')
      return
    }
    setGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setUserLocation(coords)
        setProvinceFilter('All')
        setGpsLoading(false)
      },
      (err) => {
        setGpsLoading(false)
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Enable GPS to sort nearest clinics.'
            : 'Unable to read GPS coordinates right now. You can still search by province or district.'
        )
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
    )
  }

  const handleToggleFavorite = (hospitalId) => {
    if (!hospitalId) return
    const next = toggleFavoriteHospital(hospitalId)
    setFavoriteIds(next)
  }

  const resetAllFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setProvinceFilter('All')
    setTypeFilter('All')
    setOperatorFilter('All')
    setOnlyEmergency(false)
    setOnlyDirectPhone(false)
    setOnlyFavorites(false)
    setServiceFilter('All')
  }

  const focusHospitalOnMap = (hospital) => {
    setSelectedId(hospital.id)
    const map = mapRef.current
    if (map) {
      map.setView([hospital.lat, hospital.lng], 13, { animate: true })
      setTimeout(() => {
        const marker = markersRef.current.get(hospital.id)
        if (marker) marker.openPopup()
      }, 60)
    }
  }

  const copyCoords = (h) => {
    navigator.clipboard.writeText(`${h.lat}, ${h.lng} (${h.name})`)
    setCopiedId(h.id)
    setTimeout(() => setCopiedId(null), 1800)
  }

  const openCallbackModal = () => {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }
    setCbError('')
    setCallbackModalOpen(true)
  }

  const openVerifyModal = () => {
    if (!selectedHospital) return
    setVerError('')
    setVerPhone(selectedHospital.phone || '')
    setVerHours(selectedHospital.hours || 'Open 24/7')
    setVerBeds(selectedHospital.beds || '')
    setVerEmergency(Boolean(selectedHospital.emergency24h))
    setVerNotes('')
    setVerifyModalOpen(true)
  }

  const handleSubmitVerification = async (e) => {
    e.preventDefault()
    if (!selectedHospital || !user || !isVerifiedStaff) return
    setVerError('')
    setVerSubmitting(true)
    try {
      const created = await submitFacilityVerificationRequest(user.uid, {
        facility_id: selectedHospital.id,
        facility_name: selectedHospital.name,
        province: selectedHospital.province,
        staff_name: profile?.username || user.email?.split('@')[0] || 'Verified Staff',
        staff_role: verStaffRole,
        organization: profile?.organization || '',
        credential_id: profile?.credential_id || '',
        phone: verPhone.trim(),
        hours: verHours.trim() || selectedHospital.hours,
        beds: verBeds.trim() || '',
        emergency24h: verEmergency,
        notes: verNotes.trim(),
      })
      setMyRequests((prev) => [created, ...prev])
      setVerifyModalOpen(false)
      setCbNotice(
        `Verification request submitted for ${selectedHospital.name}. Updates publish once approved by an administrator.`
      )
    } catch (err) {
      setVerError(err.message || 'Unable to submit verification request.')
    } finally {
      setVerSubmitting(false)
    }
  }

  const handleRequestCallback = (e) => {
    e.preventDefault()
    if (!user) {
      setCbError('Please log in to include personal contact information.')
      return
    }
    if (!selectedHospital || !cbName.trim() || !cbPhone.trim()) return
    const next = addCallbackRequest(user.uid, {
      facilityId: selectedHospital.id,
      facilityName: selectedHospital.name,
      patientName: cbName,
      phone: cbPhone,
      preferredWindow: cbWindow,
      reason: cbReason,
    })
    setCallbacks(next)
    setCallbackModalOpen(false)
    setCbPhone('')
    setCbReason('')
    setCbNotice(`Callback request queued for ${selectedHospital.name}.`)
  }

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    provinceFilter !== 'All' ||
    typeFilter !== 'All' ||
    operatorFilter !== 'All' ||
    onlyEmergency ||
    onlyDirectPhone ||
    onlyFavorites ||
    serviceFilter !== 'All'

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            {t('hospitals_title')}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose tabular-nums">
            {t('hospitals_subtitle')} ({HOSPITALS_DIRECTORY.length.toLocaleString()} cached facilities)
          </p>
        </div>

        {/* One-tap emergency dial bar */}
        <div className="flex flex-wrap items-center gap-2 p-2.5 rounded bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)]">
          <span className="text-[11px] font-medium text-[var(--danger)] px-1">
            {t('hospitals_emergency_bar')}
          </span>
          {[
            { num: '991', label: '991 Ambulance' },
            { num: '992', label: '992 Police/EMS' },
            { num: '112', label: '112 Toll-Free' },
          ].map((item) => (
            <a
              key={item.num}
              href={`tel:${item.num}`}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-lg bg-[var(--surface)] border border-[rgba(var(--danger-rgb),0.28)] text-[var(--danger)] text-xs font-mono font-semibold hover:bg-[var(--danger-soft)] transition-colors"
            >
              <PhoneCall className="w-3 h-3" />
              <span>{item.label}</span>
            </a>
          ))}
        </div>
      </div>

      {cbNotice && (
        <div className="p-3.5 rounded bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.25)] text-xs text-[var(--accent-hover)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cbNotice}</span>
          </div>
          <button type="button" onClick={() => setCbNotice('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {gpsError && (
        <div className="p-3 rounded bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.25)] text-xs text-[var(--warning)] flex items-center justify-between gap-2">
          <span>{gpsError}</span>
          <button type="button" onClick={() => setGpsError('')} aria-label="Dismiss GPS notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="health-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-5">
          <Search className="w-4 h-4 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t('hospitals_search_ph')}
            className="field-input text-sm !pl-9 !pr-9"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)] p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={provinceFilter}
          onChange={(e) => setProvinceFilter(e.target.value)}
          aria-label="Filter by province"
          className="field-input text-sm md:col-span-3"
        >
          <option value="All">
            {t('hospitals_all_provinces')} ({HOSPITALS_DIRECTORY.length.toLocaleString()})
          </option>
          {HOSPITAL_PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p} Province
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by facility type"
          className="field-input text-sm md:col-span-2"
        >
          <option value="All">{t('hospitals_all_types')}</option>
          {FACILITY_TYPES.map((ft) => (
            <option key={ft} value={ft}>
              {ft}
            </option>
          ))}
        </select>

        <select
          value={operatorFilter}
          onChange={(e) => setOperatorFilter(e.target.value)}
          aria-label="Filter by operator"
          className="field-input text-sm md:col-span-2"
        >
          <option value="All">{t('hospitals_all_operators')}</option>
          {OPERATOR_TYPES.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>

        <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSortNearest}
              disabled={gpsLoading}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border font-medium transition-colors ${
                userLocation
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] border-[rgba(var(--accent-rgb),0.3)]'
                  : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
              }`}
            >
              <LocateFixed className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>
                {gpsLoading
                  ? t('hospitals_gps_loading')
                  : userLocation
                  ? t('hospitals_gps_active')
                  : t('hospitals_gps_btn')}
              </span>
            </button>
            {userLocation && (
              <button
                type="button"
                onClick={() => setUserLocation(null)}
                className="text-[var(--text-muted)] hover:text-[var(--text)] underline"
              >
                {t('hospitals_gps_clear')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setOnlyFavorites((v) => !v)}
              className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border font-medium transition-colors ${
                onlyFavorites
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--accent)]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : 'text-[var(--accent)]'}`} />
              <span>Saved clinics ({favoriteIds.length})</span>
            </button>
            <label className="inline-flex items-center gap-2 text-[var(--text-muted)] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={onlyEmergency}
                onChange={(e) => setOnlyEmergency(e.target.checked)}
                className="accent-[#C9A227] rounded"
              />
              <span>Emergency / 24h</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[var(--text-muted)] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={onlyDirectPhone}
                onChange={(e) => setOnlyDirectPhone(e.target.checked)}
                className="accent-[#C9A227] rounded"
              />
              <span>Direct phone</span>
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[var(--accent)] font-medium hover:underline"
              >
                {t('hospitals_reset_filters')}
              </button>
            )}
          </div>
          <span className="font-mono tabular-nums text-[var(--text-subtle)]">
            Showing {visibleList.length} of {filtered.length.toLocaleString()} matching facilities
          </span>
        </div>

        <div className="md:col-span-12 flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[var(--border)]">
          <span className="text-[11px] font-mono text-[var(--text-subtle)] shrink-0 mr-1">
            Service:
          </span>
          {SERVICE_CHIPS.map((chip) => {
            const active = serviceFilter === chip
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setServiceFilter(chip)}
                className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] border-[var(--accent)] font-semibold'
                    : 'bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                }`}
              >
                {chip}
              </button>
            )
          })}
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="md:col-span-6 space-y-3 max-h-[55dvh] md:max-h-[680px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="health-card p-8 text-center space-y-3">
              <div className="font-display font-normal text-base text-[var(--text)]">
                {t('hospitals_empty_title')}
              </div>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                {t('hospitals_empty_desc')}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {onlyFavorites && (
                  <button
                    type="button"
                    onClick={() => setOnlyFavorites(false)}
                    className="btn-secondary !min-h-[38px] text-xs"
                  >
                    Clear saved-only filter
                  </button>
                )}
                {provinceFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setProvinceFilter('All')}
                    className="btn-secondary !min-h-[38px] text-xs"
                  >
                    Search all provinces
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-primary !min-h-[38px] text-xs"
                >
                  {t('hospitals_reset_filters')}
                </button>
              </div>
            </div>
          ) : (
            <>
              {visibleList.map((h) => {
                const isSelected = selectedHospital?.id === h.id
                return (
                  <article
                    key={h.id}
                    onClick={() => focusHospitalOnMap(h)}
                    className={`health-card !p-4 cursor-pointer space-y-2.5 ${
                      isSelected
                        ? '!border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'hover:!border-[var(--border-strong)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h2 className="font-display font-normal text-base text-[var(--text)]">
                            {h.name}
                          </h2>
                          {h.verifiedBadge && (
                            <span className="status-badge status-badge--accent">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Admin Approved</span>
                            </span>
                          )}
                          {typeof h.distanceKm === 'number' && (
                            <span className="text-[11px] font-mono font-semibold text-[var(--accent)] tabular-nums">
                              ~{h.distanceKm.toFixed(1)} km
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {h.subType || h.type}
                          {h.operator ? ` · ${h.operator}` : ''} ·{' '}
                          {h.district ? `${h.district}, ` : ''}
                          {h.province} Province
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleToggleFavorite(h.id)
                          }}
                          aria-label={favoriteIds.includes(h.id) ? 'Remove saved clinic' : 'Save clinic'}
                          className={`p-1.5 rounded-lg border transition-colors ${
                            favoriteIds.includes(h.id)
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                              : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-subtle)] hover:text-[var(--accent)]'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${favoriteIds.includes(h.id) ? 'fill-current' : ''}`}
                          />
                        </button>
                        <span
                          className={`status-badge shrink-0 ${
                            h.type === 'Hospital' ? 'status-badge--danger' : 'status-badge--accent'
                          }`}
                        >
                          {h.type}
                        </span>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2 text-xs text-[var(--text-muted)]">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0 mt-0.5" />
                        <span>{h.address}</span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0 mt-0.5" />
                        <span>{h.hours}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)] text-xs">
                      {h.phone ? (
                        <a
                          href={`tel:${h.phone.replace(/[^+\d]/g, '')}`}
                          onClick={(e) => e.stopPropagation()}
                          className="btn-secondary !min-h-[36px] text-xs !py-1 !px-2.5 tabular-nums"
                        >
                          <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                          <span>{h.phone}</span>
                        </a>
                      ) : (
                        <span className="font-mono text-[11px] text-[var(--text-subtle)] tabular-nums">
                          GPS: {h.lat.toFixed(4)}, {h.lng.toFixed(4)}
                        </span>
                      )}

                      {h.emergency24h && (
                        <span className="status-badge status-badge--danger">
                          Emergency: {h.emergencyPhone}
                        </span>
                      )}

                      {h.email && (
                        <a
                          href={`mailto:${h.email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] inline-flex items-center gap-1 ml-auto"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{h.email}</span>
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {h.services.slice(0, 4).map((srv) => (
                        <span
                          key={srv}
                          className="text-[11px] bg-[var(--surface-muted)] text-[var(--text-muted)] px-2 py-0.5 rounded-md"
                        >
                          {srv}
                        </span>
                      ))}
                      {h.beds && (
                        <span className="text-[11px] font-mono bg-[var(--surface-muted)] text-[var(--text)] px-2 py-0.5 rounded-md tabular-nums">
                          Beds: {h.beds}
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}

              {visibleCount < filtered.length && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="btn-secondary w-full text-xs tabular-nums"
                >
                  {t('hospitals_load_more')} ({(filtered.length - visibleCount).toLocaleString()} remaining)
                </button>
              )}
            </>
          )}
        </div>

        <div className="md:col-span-6 space-y-4 md:sticky md:top-16">
          <div className="health-card !p-0 overflow-hidden">
            <HospitalMapPanel
              mapFacilities={mapFacilities}
              totalFiltered={filtered.length}
              selectedHospital={selectedHospital}
              onSelectFacility={setSelectedId}
              userLocation={userLocation}
              mapRefExternal={mapRef}
              markersRefExternal={markersRef}
            />
            <HospitalDetailPanel
              selectedHospital={selectedHospital}
              selectedPendingRequest={selectedPendingRequest}
              copiedId={copiedId}
              onCopyCoords={copyCoords}
              onOpenCallback={openCallbackModal}
              onOpenVerify={openVerifyModal}
              user={user}
              isFavorite={Boolean(selectedHospital && favoriteIds.includes(selectedHospital.id))}
              onToggleFavorite={() => handleToggleFavorite(selectedHospital?.id)}
            />
          </div>

          {user && callbacks.length > 0 && (
            <div className="health-card !p-4 space-y-2">
              <h3 className="font-display font-normal text-xs text-[var(--text)]">
                Your queued clinic callbacks ({callbacks.length})
              </h3>
              <div className="divide-y divide-[var(--border)] text-xs">
                {callbacks.slice(0, 3).map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--text)]">{c.facilityName}</div>
                      <div className="text-[var(--text-muted)]">
                        {c.preferredWindow} · {c.reason}
                      </div>
                    </div>
                    <span className="status-badge status-badge--accent">{c.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {user && isVerifiedStaff && myRequests.length > 0 && (
            <div className="health-card !p-4 space-y-2">
              <h3 className="font-display font-normal text-xs text-[var(--text)]">
                Your facility verification submissions ({myRequests.length})
              </h3>
              <div className="divide-y divide-[var(--border)] text-xs">
                {myRequests.slice(0, 4).map((r) => (
                  <div key={r.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[var(--text)]">{r.facility_name}</div>
                      <div className="text-[var(--text-muted)] font-mono text-[11px]">
                        Hours: {r.hours} · {new Date(r.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <span
                      className={`status-badge uppercase ${
                        r.status === 'approved'
                          ? 'status-badge--accent'
                          : r.status === 'rejected'
                          ? 'status-badge--danger'
                          : ''
                      }`}
                    >
                      {r.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {showAds && (
        <section className="health-card !p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="font-display font-normal text-base text-[var(--text)]">
                Partner pharmacies &amp; telehealth desks
              </h2>
            </div>
            <span className="text-xs text-[var(--text-subtle)]">Sponsored local care partners</span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {PARTNER_CARE_LISTINGS.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded bg-[var(--bg)] border border-[var(--border)] space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--accent)] font-medium">
                    {p.category} · {p.city}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-subtle)]">{p.hours}</span>
                </div>
                <div className="font-display font-normal text-sm text-[var(--text)]">{p.name}</div>
                <p className="text-[var(--text-muted)] leading-relaxed">{p.offer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="health-card !p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display font-normal text-base text-[var(--text)]">
              Dataset sources
            </h2>
          </div>
          <Link to="/media" className="text-xs text-[var(--accent)] hover:underline font-medium">
            Public health media &amp; IEC sources
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {DATASET_SOURCES.map((src) => (
            <a
              key={src.name}
              href={sanitizeSafeUrl(src.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3.5 bg-[var(--bg)] border border-[var(--border)] rounded hover:border-[var(--accent)] transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="font-semibold text-[var(--text)] flex items-center justify-between gap-1">
                  <span>{src.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-subtle)] shrink-0" />
                </div>
                <p className="text-[var(--text-muted)] mt-1 leading-relaxed">{src.description}</p>
              </div>
            </a>
          ))}
        </div>
      </section>

      <CallbackModal
        open={callbackModalOpen}
        onClose={() => setCallbackModalOpen(false)}
        selectedHospital={selectedHospital}
        onSubmit={handleRequestCallback}
        cbError={cbError}
        cbName={cbName}
        setCbName={setCbName}
        cbPhone={cbPhone}
        setCbPhone={setCbPhone}
        cbWindow={cbWindow}
        setCbWindow={setCbWindow}
        cbReason={cbReason}
        setCbReason={setCbReason}
      />

      <VerifyFacilityModal
        open={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        selectedHospital={selectedHospital}
        user={user}
        profile={profile}
        isVerifiedStaff={isVerifiedStaff}
        location={location}
        onSubmit={handleSubmitVerification}
        verError={verError}
        verStaffRole={verStaffRole}
        setVerStaffRole={setVerStaffRole}
        verPhone={verPhone}
        setVerPhone={setVerPhone}
        verHours={verHours}
        setVerHours={setVerHours}
        verBeds={verBeds}
        setVerBeds={setVerBeds}
        verNotes={verNotes}
        setVerNotes={setVerNotes}
        verEmergency={verEmergency}
        setVerEmergency={setVerEmergency}
        verSubmitting={verSubmitting}
      />
    </div>
  )
}
