import React, { useState, useMemo, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import L from 'leaflet'
import {
  Search,
  Phone,
  Mail,
  MapPin,
  Clock,
  Copy,
  Check,
  Navigation,
  ExternalLink,
  Database,
  ShieldCheck,
  CalendarClock,
  X,
  CheckCircle2,
  Store,
  Lock,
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
  PARTNER_CARE_LISTINGS,
} from '../lib/offlineStores.js'
import {
  getApprovedFacilityVerifications,
  getMyFacilityVerificationRequests,
  submitFacilityVerificationRequest,
} from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'

const MAP_MARKER_LIMIT = 250
const PAGE_SIZE = 30

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function createFacilityPinIcon(type, selected = false) {
  const fill = selected
    ? '#047857'
    : type === 'Hospital'
    ? '#b91c1c'
    : type === 'Pharmacy'
    ? '#0369a1'
    : '#171717'
  const size = selected ? 28 : 22
  const half = size / 2
  const symbol = type === 'Hospital' ? 'H' : type === 'Pharmacy' ? 'Rx' : '+'
  return L.divIcon({
    className: 'hospital-pin-marker',
    html: `
      <div style="width:${size}px;height:${size}px;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;border-radius:9999px;background:${fill};color:#ffffff;border:2px solid #ffffff;box-shadow:0 1px 4px rgba(0,0,0,0.35);font-weight:700;font-size:${selected ? 11 : 10}px;font-family:DM Sans,sans-serif;">${symbol}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [half, half],
    popupAnchor: [0, -half],
  })
}

export default function Hospitals() {
  const { user, profile, isVerifiedStaff, showAds } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [search, setSearch] = useState('')
  const [provinceFilter, setProvinceFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [operatorFilter, setOperatorFilter] = useState('All')
  const [onlyEmergency, setOnlyEmergency] = useState(false)
  const [onlyDirectPhone, setOnlyDirectPhone] = useState(false)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [selectedId, setSelectedId] = useState(HOSPITALS_DIRECTORY[0].id)
  const [copiedId, setCopiedId] = useState(null)

  // Only admin-approved facility updates apply to the directory
  const [verifications, setVerifications] = useState(() => getFacilityVerifications())
  const [myRequests, setMyRequests] = useState([])
  const [callbacks, setCallbacks] = useState(() => getCallbackRequests(user?.uid || null))

  // Modals for Callback Request & Verified Staff Facility Submission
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

  const mapContainerRef = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef(new Map())

  useEffect(() => {
    setCallbacks(getCallbackRequests(user?.uid || null))
    if (profile?.username && !cbName) {
      setCbName(profile.username)
    }
  }, [user?.uid, profile?.username])

  // Load admin-approved facility updates from Firestore (and staff user's own pending submissions)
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
    return HOSPITALS_DIRECTORY.map((h) => {
      const ov = verifications[h.id]
      return ov ? { ...h, ...ov } : h
    })
  }, [verifications])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return mergedDirectory.filter((h) => {
      if (provinceFilter !== 'All' && h.province !== provinceFilter) return false
      if (typeFilter !== 'All' && h.type !== typeFilter) return false
      if (operatorFilter !== 'All' && h.operator !== operatorFilter) return false
      if (onlyEmergency && !h.emergency24h) return false
      if (onlyDirectPhone && !h.phone) return false
      if (!q) return true
      return (
        h.name.toLowerCase().includes(q) ||
        (h.city || '').toLowerCase().includes(q) ||
        (h.district || '').toLowerCase().includes(q) ||
        h.province.toLowerCase().includes(q) ||
        (h.address || '').toLowerCase().includes(q) ||
        h.services.some((s) => s.toLowerCase().includes(q))
      )
    })
  }, [mergedDirectory, search, provinceFilter, typeFilter, operatorFilter, onlyEmergency, onlyDirectPhone])

  useEffect(() => {
    setVisibleCount(PAGE_SIZE)
  }, [search, provinceFilter, typeFilter, operatorFilter, onlyEmergency, onlyDirectPhone])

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

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return
    const map = L.map(mapContainerRef.current, {
      center: [-13.8, 28.1],
      zoom: 6,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    mapRef.current = map
    const handleResize = () => map.invalidateSize()
    const timer = setTimeout(handleResize, 200)
    window.addEventListener('orientationchange', handleResize)
    window.addEventListener('resize', handleResize)

    let resizeObserver = null
    if (typeof ResizeObserver !== 'undefined' && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(handleResize)
      resizeObserver.observe(mapContainerRef.current)
    }

    return () => {
      clearTimeout(timer)
      window.removeEventListener('orientationchange', handleResize)
      window.removeEventListener('resize', handleResize)
      if (resizeObserver) resizeObserver.disconnect()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach((m) => map.removeLayer(m))
    markersRef.current.clear()

    mapFacilities.forEach((h) => {
      const isSelected = selectedHospital?.id === h.id
      const marker = L.marker([h.lat, h.lng], {
        icon: createFacilityPinIcon(h.type, isSelected),
      }).addTo(map)

      marker.bindPopup(`
        <div style="font-family: DM Sans, sans-serif; font-size: 12px; min-width: 200px;">
          <strong style="color:#0F1714;">${escapeHtml(h.name)}</strong><br/>
          <span style="color:#4A5852;">${escapeHtml(h.subType || h.type)} · ${escapeHtml(h.province)}</span><br/>
          <span style="color:#4A5852;">${escapeHtml(h.address)}</span><br/>
          ${
            h.phone
              ? `<span style="font-family: monospace; color:#047857; font-size:11px;">Tel: ${escapeHtml(h.phone)}</span><br/>`
              : ''
          }
          <span style="font-family: monospace; color:#B91C1C; font-size:11px;">Emergency: ${escapeHtml(h.emergencyPhone)}</span>
        </div>
      `)

      marker.on('click', () => setSelectedId(h.id))
      markersRef.current.set(h.id, marker)
    })
  }, [mapFacilities, selectedHospital?.id])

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

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
          Zambian health facilities directory
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose tabular-nums">
          Search {HOSPITALS_DIRECTORY.length.toLocaleString()} cached hospitals, clinics, and
          pharmacies across 10 provinces.
        </p>
      </div>

      {cbNotice && (
        <div className="p-3.5 rounded-xl bg-[var(--accent-soft)] border border-[rgba(4,120,87,0.25)] text-xs text-[var(--accent-hover)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cbNotice}</span>
          </div>
          <button type="button" onClick={() => setCbNotice('')} className="underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="health-card p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-5">
          <Search className="w-4 h-4 text-[var(--text-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search facility name, district, town, or service…"
            className="field-input text-sm !pl-9"
          />
        </div>

        <select
          value={provinceFilter}
          onChange={(e) => setProvinceFilter(e.target.value)}
          aria-label="Filter by province"
          className="field-input text-sm md:col-span-3"
        >
          <option value="All">All provinces ({HOSPITALS_DIRECTORY.length.toLocaleString()})</option>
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
          <option value="All">All types</option>
          {FACILITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={operatorFilter}
          onChange={(e) => setOperatorFilter(e.target.value)}
          aria-label="Filter by operator"
          className="field-input text-sm md:col-span-2"
        >
          <option value="All">All operators</option>
          {OPERATOR_TYPES.map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>

        <div className="md:col-span-12 flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-[var(--text-muted)] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={onlyEmergency}
                onChange={(e) => setOnlyEmergency(e.target.checked)}
                className="accent-emerald-700 rounded"
              />
              <span>Emergency / Hospital acute care</span>
            </label>
            <label className="inline-flex items-center gap-2 text-[var(--text-muted)] cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={onlyDirectPhone}
                onChange={(e) => setOnlyDirectPhone(e.target.checked)}
                className="accent-emerald-700 rounded"
              />
              <span>With direct telephone number</span>
            </label>
          </div>
          <span className="font-mono tabular-nums text-[var(--text-subtle)]">
            Showing {visibleList.length} of {filtered.length.toLocaleString()} matching facilities
          </span>
        </div>
      </div>

      <div className="grid md:grid-cols-12 gap-5 lg:gap-6 items-start">
        <div className="md:col-span-6 space-y-3 max-h-[55dvh] md:max-h-[680px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="health-card p-8 text-center text-sm text-[var(--text-muted)]">
              No facilities match your current filters. Clear search or adjust province/type.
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
                          <h2 className="font-display font-bold text-base text-[var(--text)]">
                            {h.name}
                          </h2>
                          {h.verifiedBadge && (
                            <span className="status-badge status-badge--accent">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Admin Approved</span>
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
                      <span
                        className={`status-badge shrink-0 ${
                          h.type === 'Hospital' ? 'status-badge--danger' : 'status-badge--accent'
                        }`}
                      >
                        {h.type}
                      </span>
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
                  Load more facilities ({(filtered.length - visibleCount).toLocaleString()} remaining)
                </button>
              )}
            </>
          )}
        </div>

        <div className="md:col-span-6 space-y-4 md:sticky md:top-16">
          <div className="health-card !p-0 overflow-hidden">
            <div className="p-3.5 bg-[var(--surface-dark)] text-[var(--text-inverse)] border-b border-[var(--border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium">
                <Navigation className="w-4 h-4 text-emerald-400" />
                <span>Interactive facility locator</span>
              </div>
              <span className="text-[11px] font-mono text-neutral-300 tabular-nums">
                {filtered.length > MAP_MARKER_LIMIT
                  ? `Showing ${MAP_MARKER_LIMIT} of ${filtered.length.toLocaleString()} pins`
                  : `${mapFacilities.length.toLocaleString()} pins mapped`}
              </span>
            </div>

            <div
              ref={mapContainerRef}
              className="w-full h-[280px] sm:h-[340px] lg:h-[360px] landscape-compact-map z-0"
            />

            <AnimatePresence mode="wait">
              {selectedHospital && (
                <motion.div
                  key={selectedHospital.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="p-4 bg-[var(--surface)] border-t border-[var(--border)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono text-[var(--text-subtle)]">
                        Source: {selectedHospital.source}
                        {selectedHospital.verifiedBy ? ` · Approved update (${selectedHospital.verifiedBy})` : ''}
                      </span>
                      <h3 className="font-display font-bold text-base text-[var(--text)]">
                        {selectedHospital.name}
                      </h3>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{selectedHospital.notes}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCoords(selectedHospital)}
                      className="btn-secondary !min-h-[38px] text-xs !py-1 !px-2.5 shrink-0"
                    >
                      {copiedId === selectedHospital.id ? (
                        <Check className="w-3.5 h-3.5 text-[var(--accent)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedId === selectedHospital.id ? 'Copied' : 'Coords'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[var(--border)]">
                    <div>
                      <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                        Coordinates
                      </span>
                      <span className="font-mono tabular-nums text-[var(--text)]">
                        {selectedHospital.lat.toFixed(5)}, {selectedHospital.lng.toFixed(5)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                        Contact / Emergency
                      </span>
                      <span className="font-mono tabular-nums text-[var(--text)]">
                        {selectedHospital.phone || selectedHospital.emergencyPhone}
                      </span>
                    </div>
                  </div>

                  {selectedPendingRequest && (
                    <div className="p-2.5 rounded-lg bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.22)] text-xs text-[var(--warning)]">
                      Your verification update for this facility is pending admin approval.
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                    <button
                      type="button"
                      onClick={openCallbackModal}
                      className="btn-primary !min-h-[40px] text-xs flex-1"
                    >
                      <CalendarClock className="w-4 h-4" />
                      <span>{user ? 'Request clinic callback' : 'Sign in for clinic callback'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={openVerifyModal}
                      className="btn-secondary !min-h-[40px] text-xs"
                    >
                      <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                      <span>Verify facility (Staff)</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {user && callbacks.length > 0 && (
            <div className="health-card !p-4 space-y-2">
              <h3 className="font-display font-bold text-xs text-[var(--text)]">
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
              <h3 className="font-display font-bold text-xs text-[var(--text)]">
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

      {/* Partner Pharmacy & Telehealth Listings (Individual Free Plan only) */}
      {showAds && (
        <section className="health-card !p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="font-display font-bold text-base text-[var(--text)]">
                Partner pharmacies &amp; telehealth desks
              </h2>
            </div>
            <span className="text-xs text-[var(--text-subtle)]">Sponsored local care partners</span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {PARTNER_CARE_LISTINGS.map((p) => (
              <div
                key={p.id}
                className="p-4 rounded-xl bg-[var(--bg)] border border-[var(--border)] space-y-1 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-[var(--accent)] font-medium">
                    {p.category} · {p.city}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-subtle)]">{p.hours}</span>
                </div>
                <div className="font-display font-bold text-sm text-[var(--text)]">{p.name}</div>
                <p className="text-[var(--text-muted)] leading-relaxed">{p.offer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dataset Attribution */}
      <section className="health-card !p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="font-display font-bold text-base text-[var(--text)]">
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
              className="p-3.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl hover:border-[var(--accent)] transition-colors flex flex-col justify-between gap-2"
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

      {/* Callback Request Modal (Account-only) */}
      {callbackModalOpen && selectedHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleRequestCallback} className="health-card w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--text)]">
                  Request clinic callback
                </h3>
                <p className="text-xs text-[var(--text-muted)]">{selectedHospital.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setCallbackModalOpen(false)}
                className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {cbError && (
              <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] text-xs text-[var(--danger)]">
                {cbError}
              </div>
            )}
            <div>
              <label className="field-label">Your full name</label>
              <input className="field-input" required value={cbName} onChange={(e) => setCbName(e.target.value)} placeholder="e.g. Chanda Mwansa" />
            </div>
            <div>
              <label className="field-label">Phone number (MTN / Airtel / Zamtel)</label>
              <input className="field-input" required value={cbPhone} onChange={(e) => setCbPhone(e.target.value)} placeholder="+260 97..." />
            </div>
            <div>
              <label className="field-label">Preferred window</label>
              <select className="field-input" value={cbWindow} onChange={(e) => setCbWindow(e.target.value)}>
                <option>Today (Morning)</option>
                <option>Today (Afternoon)</option>
                <option>Tomorrow (Morning)</option>
              </select>
            </div>
            <div>
              <label className="field-label">Brief reason</label>
              <input className="field-input" value={cbReason} onChange={(e) => setCbReason(e.target.value)} placeholder="e.g. Malaria test / Antenatal visit" />
            </div>
            <button type="submit" className="btn-primary w-full text-xs">
              Queue callback request
            </button>
          </form>
        </div>
      )}

      {/* Facility Staff Verification Modal (Verified Staff Accounts -> Pending Admin Approval) */}
      {verifyModalOpen && selectedHospital && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
          <div className="health-card w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-lg text-[var(--text)]">
                  Facility staff verification
                </h3>
                <p className="text-xs text-[var(--text-muted)]">{selectedHospital.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyModalOpen(false)}
                className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!user ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                  <p className="text-[var(--text-muted)] leading-relaxed">
                    Only signed-in, admin-verified healthcare staff accounts can submit facility
                    updates. All submissions require administrator approval before appearing publicly.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    onClick={() => setVerifyModalOpen(false)}
                    className="btn-primary flex-1 text-xs"
                  >
                    Sign in to staff account
                  </Link>
                  <button
                    type="button"
                    onClick={() => setVerifyModalOpen(false)}
                    className="btn-secondary text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : !isVerifiedStaff ? (
              <div className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.25)] text-[var(--warning)] leading-relaxed">
                  Your account ({profile?.email || user.email}) is not marked as verified facility
                  staff yet. An administrator must verify your staff credentials before you can
                  submit facility updates.
                </div>
                <div className="flex gap-2">
                  <Link
                    to="/support"
                    onClick={() => setVerifyModalOpen(false)}
                    className="btn-primary flex-1 text-xs"
                  >
                    Request staff verification
                  </Link>
                  <button
                    type="button"
                    onClick={() => setVerifyModalOpen(false)}
                    className="btn-secondary text-xs"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitVerification} className="space-y-4">
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Verified staff submission for <strong>{profile?.username || user.email}</strong>.
                  Changes remain pending until approved by an administrator.
                </p>
                {verError && (
                  <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] text-xs text-[var(--danger)]">
                    {verError}
                  </div>
                )}
                <div>
                  <label className="field-label">Staff role</label>
                  <select className="field-input" value={verStaffRole} onChange={(e) => setVerStaffRole(e.target.value)}>
                    <option>Hospital Administrator</option>
                    <option>Medical Officer in Charge</option>
                    <option>District Health Information Officer</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Direct phone number</label>
                  <input className="field-input" maxLength={40} value={verPhone} onChange={(e) => setVerPhone(e.target.value)} placeholder="+260 ..." />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Operating hours</label>
                    <input className="field-input" required maxLength={100} value={verHours} onChange={(e) => setVerHours(e.target.value)} />
                  </div>
                  <div>
                    <label className="field-label">Available bed count</label>
                    <input className="field-input" maxLength={20} value={verBeds} onChange={(e) => setVerBeds(e.target.value)} placeholder="e.g. 120" />
                  </div>
                </div>
                <div>
                  <label className="field-label">Verification note (optional)</label>
                  <input className="field-input" maxLength={400} value={verNotes} onChange={(e) => setVerNotes(e.target.value)} placeholder="e.g. Confirmed updated maternity ward hours" />
                </div>
                <label className="flex items-center gap-2 text-xs text-[var(--text)] min-h-[44px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verEmergency}
                    onChange={(e) => setVerEmergency(e.target.checked)}
                    className="accent-emerald-700"
                  />
                  <span>Confirm 24/7 emergency intake active</span>
                </label>
                <button type="submit" disabled={verSubmitting} className="btn-primary w-full text-xs">
                  {verSubmitting ? 'Submitting for approval…' : 'Submit for admin approval'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
