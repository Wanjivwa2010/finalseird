import React, { useEffect, useRef } from 'react'
import L from 'leaflet'
import { Navigation } from 'lucide-react'

const MAP_MARKER_LIMIT = 250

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
    ? '#83660A'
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

function createUserGpsIcon() {
  return L.divIcon({
    className: 'user-gps-marker',
    html: `
      <div style="width:16px;height:16px;transform:translate(-50%,-50%);border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 5px rgba(37,99,235,0.22);"></div>
    `,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}

export function HospitalMapPanel({
  mapFacilities = [],
  totalFiltered = 0,
  selectedHospital = null,
  onSelectFacility,
  userLocation = null,
  mapRefExternal = null,
  markersRefExternal = null,
}) {
  const mapContainerRef = useRef(null)
  const internalMapRef = useRef(null)
  const internalMarkersRef = useRef(new Map())
  const userMarkerRef = useRef(null)

  const mapRef = mapRefExternal || internalMapRef
  const markersRef = markersRefExternal || internalMarkersRef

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

      const distLine =
        typeof h.distanceKm === 'number'
          ? `<span style="font-family: monospace; color:#83660A; font-size:11px; font-weight:600;">~${h.distanceKm.toFixed(1)} km away</span><br/>`
          : ''

      marker.bindPopup(`
        <div style="font-family: DM Sans, sans-serif; font-size: 12px; min-width: 200px;">
          <strong style="color:#1F3D2B;">${escapeHtml(h.name)}</strong><br/>
          <span style="color:#4A5852;">${escapeHtml(h.subType || h.type)} · ${escapeHtml(h.province)}</span><br/>
          ${distLine}
          <span style="color:#4A5852;">${escapeHtml(h.address)}</span><br/>
          ${
            h.phone
              ? `<span style="font-family: monospace; color:#83660A; font-size:11px;">Tel: ${escapeHtml(h.phone)}</span><br/>`
              : ''
          }
          <span style="font-family: monospace; color:#B91C1C; font-size:11px;">Emergency: ${escapeHtml(h.emergencyPhone)}</span>
        </div>
      `)

      marker.on('click', () => onSelectFacility(h.id))
      markersRef.current.set(h.id, marker)
    })
  }, [mapFacilities, selectedHospital?.id])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (userMarkerRef.current) {
      map.removeLayer(userMarkerRef.current)
      userMarkerRef.current = null
    }

    if (userLocation && typeof userLocation.lat === 'number' && typeof userLocation.lng === 'number') {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserGpsIcon(),
      })
        .addTo(map)
        .bindPopup('<div style="font-family: DM Sans, sans-serif; font-size: 12px;"><strong>Your current location</strong></div>')
      map.setView([userLocation.lat, userLocation.lng], 11, { animate: true })
    }
  }, [userLocation])

  return (
    <div className="overflow-hidden">
      <div className="p-3.5 bg-[var(--surface-dark)] text-[var(--text-inverse)] border-b border-[var(--border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Navigation className="w-4 h-4 text-[#DFBC48]" />
          <span>Interactive facility locator</span>
        </div>
        <span className="text-[11px] font-mono text-neutral-300 tabular-nums">
          {totalFiltered > MAP_MARKER_LIMIT
            ? `Showing ${MAP_MARKER_LIMIT} of ${totalFiltered.toLocaleString()} pins`
            : `${mapFacilities.length.toLocaleString()} pins mapped`}
        </span>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-[280px] sm:h-[340px] lg:h-[360px] landscape-compact-map z-0"
      />
    </div>
  )
}
