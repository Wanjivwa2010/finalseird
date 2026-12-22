import React, { useState, useEffect, useRef } from 'react'
import L from 'leaflet'
import {
  Search,
  Info,
  CheckCircle,
  Trash2,
  Navigation,
  Moon,
  Sun,
  Globe,
  Plus,
  Maximize2,
  Copy,
  Check,
  Tag,
} from 'lucide-react'
import {
  calculateSphericalPolygonArea,
  calculatePerimeter,
  haversineDistance,
  formatAreaUnits,
  AreaFormattedResult,
} from '../lib/geoAreaCalculator'

// Fix Leaflet default marker icon URLs under Vite bundling
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

function createNumberedPinIcon(number: number, color: string = '#C9A227'): L.DivIcon {
  return L.divIcon({
    className: 'custom-pin-marker',
    html: `
      <div style="position: relative; width: 32px; height: 42px; transform: translate(-50%, -100%); cursor: pointer;">
        <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 0C7.163 0 0 7.163 0 16C0 27.5 16 42 16 42C16 42 32 27.5 32 16C32 7.163 24.837 0 16 0Z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
          <circle cx="16" cy="15" r="9" fill="#ffffff"/>
        </svg>
        <span style="position: absolute; top: 7px; left: 0; width: 32px; text-align: center; font-size: 11px; font-weight: bold; font-family: monospace; color: #0a0a0a;">
          ${number}
        </span>
      </div>
    `,
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  })
}

export type MapTheme = 'street' | 'satellite' | 'dark'

interface TileConfig {
  url: string
  attribution: string
  maxZoom?: number
}

const MAP_THEMES: Record<MapTheme, TileConfig> = {
  street: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS Community',
    maxZoom: 19,
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
  },
}

export interface PinnedLocation {
  id: string
  number: number
  lat: number
  lng: number
  label: string
  address?: string
}

export interface SpatialAreaMapProps {
  onAreaCalculated?: (data: {
    placeName: string
    areaKm2: number
    areaM2: number
    hectares: number
    populationDensity?: number
    lat: number
    lon: number
    pinsCount?: number
  }) => void
  initialPopulation?: number
  defaultLocationName?: string
}

const PRESET_PLACES = [
  { name: 'UNZA Campus Lusaka', query: 'University of Zambia, Lusaka', coords: [-15.3929, 28.3289] as [number, number] },
  { name: 'Lusaka Central', query: 'Lusaka, Zambia', coords: [-15.4167, 28.2833] as [number, number] },
  { name: 'Ndola Copperbelt', query: 'Ndola, Zambia', coords: [-12.9694, 28.6366] as [number, number] },
  { name: 'Kitwe Copperbelt', query: 'Kitwe, Zambia', coords: [-12.8024, 28.2132] as [number, number] },
  { name: 'Livingstone Southern', query: 'Livingstone, Zambia', coords: [-17.8419, 25.8543] as [number, number] },
  { name: 'Chipata Eastern', query: 'Chipata, Zambia', coords: [-13.6355, 32.6462] as [number, number] },
]

export function SpatialAreaMap({
  onAreaCalculated,
  initialPopulation = 1000,
  defaultLocationName = 'Lusaka, Zambia',
}: SpatialAreaMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const tileLayerRef = useRef<L.TileLayer | null>(null)
  const pinnedPolygonLayerRef = useRef<L.Polygon | null>(null)
  const pinnedPolylineLayerRef = useRef<L.Polyline | null>(null)
  const singlePinCircleLayerRef = useRef<L.Circle | null>(null)
  const pinMarkersRef = useRef<Map<string, L.Marker>>(new Map())

  const [searchQuery, setSearchQuery] = useState(defaultLocationName)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const [mapTheme, setMapTheme] = useState<MapTheme>('street')

  const [mapCenter, setMapCenter] = useState<[number, number]>([-15.3929, 28.3289])
  const [mapZoom] = useState<number>(14)

  const [selectedPlaceName, setSelectedPlaceName] = useState<string>('Lusaka Central')
  const [, setPlaceAddress] = useState<string>('Lusaka Province, Zambia')

  const [pins, setPins] = useState<PinnedLocation[]>([])
  const [singlePinRadiusMeters, setSinglePinRadiusMeters] = useState<number>(500)

  const [areaStats, setAreaStats] = useState<AreaFormattedResult>({
    sqMeters: 0,
    sqKilometers: 0,
    hectares: 0,
    acres: 0,
    perimeterMeters: 0,
    perimeterKm: 0,
  })

  const [populationInput, setPopulationInput] = useState<number>(initialPopulation)
  const [densityPerKm2, setDensityPerKm2] = useState<number>(0)
  const [copiedCoords, setCopiedCoords] = useState(false)

  const pinsRef = useRef(pins)
  pinsRef.current = pins
  const singlePinRadiusRef = useRef(singlePinRadiusMeters)
  singlePinRadiusRef.current = singlePinRadiusMeters

  const recalculatePinnedArea = (currentPins: PinnedLocation[], radiusM = singlePinRadiusMeters) => {
    if (currentPins.length >= 3) {
      const coords: [number, number][] = currentPins.map((p) => [p.lat, p.lng])
      const sqM = calculateSphericalPolygonArea(coords)
      const perimM = calculatePerimeter(coords)
      const formatted = formatAreaUnits(sqM, perimM)
      setAreaStats(formatted)
      if (formatted.sqKilometers > 0) {
        setDensityPerKm2(Math.round((populationInput / formatted.sqKilometers) * 100) / 100)
      } else {
        setDensityPerKm2(0)
      }
    } else if (currentPins.length === 2) {
      const p1 = currentPins[0]
      const p2 = currentPins[1]
      const distM = haversineDistance(p1.lat, p1.lng, p2.lat, p2.lng)
      setAreaStats({
        sqMeters: 0,
        sqKilometers: 0,
        hectares: 0,
        acres: 0,
        perimeterMeters: Math.round(distM * 10) / 10,
        perimeterKm: Math.round((distM / 1000) * 100) / 100,
      })
      setDensityPerKm2(0)
    } else if (currentPins.length === 1) {
      const circleAreaM2 = Math.PI * radiusM * radiusM
      const perimM = 2 * Math.PI * radiusM
      const formatted = formatAreaUnits(circleAreaM2, perimM)
      setAreaStats(formatted)
      if (formatted.sqKilometers > 0) {
        setDensityPerKm2(Math.round((populationInput / formatted.sqKilometers) * 100) / 100)
      } else {
        setDensityPerKm2(0)
      }
    } else {
      setAreaStats({
        sqMeters: 0,
        sqKilometers: 0,
        hectares: 0,
        acres: 0,
        perimeterMeters: 0,
        perimeterKm: 0,
      })
      setDensityPerKm2(0)
    }
  }

  useEffect(() => {
    if (!mapContainerRef.current) return
    if (mapInstanceRef.current) return

    const map = L.map(mapContainerRef.current, {
      center: mapCenter,
      zoom: mapZoom,
      zoomControl: false,
    })

    L.control.zoom({ position: 'topright' }).addTo(map)

    const tile = L.tileLayer(MAP_THEMES[mapTheme].url, {
      attribution: MAP_THEMES[mapTheme].attribution,
      maxZoom: MAP_THEMES[mapTheme].maxZoom || 18,
    }).addTo(map)

    tileLayerRef.current = tile
    mapInstanceRef.current = map

    map.on('click', (e: L.LeafletMouseEvent) => {
      const newPinNumber = pinsRef.current.length + 1
      const newPin: PinnedLocation = {
        id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        number: newPinNumber,
        lat: Math.round(e.latlng.lat * 100000) / 100000,
        lng: Math.round(e.latlng.lng * 100000) / 100000,
        label: `Pin #${newPinNumber}`,
      }

      const updatedPins = [...pinsRef.current, newPin]
      setPins(updatedPins)
      recalculatePinnedArea(updatedPins, singlePinRadiusRef.current)
    })

    const handleResize = () => map.invalidateSize()
    const timer = setTimeout(handleResize, 200)
    window.addEventListener('orientationchange', handleResize)
    window.addEventListener('resize', handleResize)

    let resizeObserver: ResizeObserver | null = null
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
      mapInstanceRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current)
    }

    const newTile = L.tileLayer(MAP_THEMES[mapTheme].url, {
      attribution: MAP_THEMES[mapTheme].attribution,
      maxZoom: MAP_THEMES[mapTheme].maxZoom || 18,
    }).addTo(map)

    tileLayerRef.current = newTile

    if (pinnedPolygonLayerRef.current) {
      pinnedPolygonLayerRef.current.setStyle({
        color: '#C9A227',
        fillColor: '#C9A227',
      })
    }
  }, [mapTheme])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    pinMarkersRef.current.forEach((marker) => map.removeLayer(marker))
    pinMarkersRef.current.clear()

    if (pinnedPolygonLayerRef.current) {
      map.removeLayer(pinnedPolygonLayerRef.current)
      pinnedPolygonLayerRef.current = null
    }
    if (pinnedPolylineLayerRef.current) {
      map.removeLayer(pinnedPolylineLayerRef.current)
      pinnedPolylineLayerRef.current = null
    }
    if (singlePinCircleLayerRef.current) {
      map.removeLayer(singlePinCircleLayerRef.current)
      singlePinCircleLayerRef.current = null
    }

    pins.forEach((pin, index) => {
      const pinNumber = index + 1
      const iconColor = '#C9A227'
      const marker = L.marker([pin.lat, pin.lng], {
        icon: createNumberedPinIcon(pinNumber, iconColor),
        draggable: true,
      }).addTo(map)

      marker.bindPopup(`
        <div style="font-family: sans-serif; font-size: 12px; padding: 2px;">
          <strong style="color: #0a0a0a;">${pin.label} (Pin #${pinNumber})</strong><br/>
          <span style="font-family: monospace; color: #525252; font-size: 11px;">
            ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}
          </span><br/>
          <small style="color: #737373;">Drag to reposition corner</small>
        </div>
      `)

      marker.on('dragend', (e) => {
        const latlng = e.target.getLatLng()
        setPins((prevPins) => {
          const updated = prevPins.map((p) =>
            p.id === pin.id
              ? {
                  ...p,
                  lat: Math.round(latlng.lat * 100000) / 100000,
                  lng: Math.round(latlng.lng * 100000) / 100000,
                }
              : p
          )
          recalculatePinnedArea(updated, singlePinRadiusRef.current)
          return updated
        })
      })

      pinMarkersRef.current.set(pin.id, marker)
    })

    if (pins.length >= 3) {
      const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number])
      const polygon = L.polygon(latLngs, {
        color: '#C9A227',
        fillColor: '#C9A227',
        fillOpacity: mapTheme === 'dark' ? 0.28 : 0.18,
        weight: 2.5,
      }).addTo(map)
      pinnedPolygonLayerRef.current = polygon
    } else if (pins.length === 2) {
      const latLngs = pins.map((p) => [p.lat, p.lng] as [number, number])
      const polyline = L.polyline(latLngs, {
        color: '#1F3D2B',
        weight: 3,
        dashArray: '6, 6',
      }).addTo(map)
      pinnedPolylineLayerRef.current = polyline
    } else if (pins.length === 1) {
      const p = pins[0]
      const circle = L.circle([p.lat, p.lng], {
        radius: singlePinRadiusMeters,
        color: '#C9A227',
        fillColor: '#C9A227',
        fillOpacity: 0.18,
        weight: 2,
      }).addTo(map)
      singlePinCircleLayerRef.current = circle
    }
  }, [pins, mapTheme, singlePinRadiusMeters])

  useEffect(() => {
    if (areaStats.sqKilometers > 0 && populationInput > 0) {
      setDensityPerKm2(Math.round((populationInput / areaStats.sqKilometers) * 100) / 100)
    }
  }, [populationInput, areaStats.sqKilometers])

  const handleDropPinAtCenter = () => {
    const map = mapInstanceRef.current
    if (!map) return
    const center = map.getCenter()
    const newPinNumber = pins.length + 1
    const newPin: PinnedLocation = {
      id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      number: newPinNumber,
      lat: Math.round(center.lat * 100000) / 100000,
      lng: Math.round(center.lng * 100000) / 100000,
      label: `Pin #${newPinNumber}`,
    }
    const updated = [...pins, newPin]
    setPins(updated)
    recalculatePinnedArea(updated, singlePinRadiusMeters)
  }

  const handleRemovePin = (id: string) => {
    const updated = pins.filter((p) => p.id !== id).map((p, idx) => ({ ...p, number: idx + 1 }))
    setPins(updated)
    recalculatePinnedArea(updated, singlePinRadiusMeters)
  }

  const handleClearAllPins = () => {
    setPins([])
    recalculatePinnedArea([], singlePinRadiusMeters)
  }

  const handleFitToPins = () => {
    const map = mapInstanceRef.current
    if (!map || pins.length === 0) return
    if (pins.length === 1) {
      map.setView([pins[0].lat, pins[0].lng], 14)
    } else {
      const bounds = L.latLngBounds(pins.map((p) => [p.lat, p.lng]))
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 16 })
    }
  }

  const searchPlaceNominatim = async (query: string, zoomLevel = 14) => {
    if (!query.trim()) return
    setIsSearching(true)
    setSearchError(null)

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
        query.trim()
      )}&format=json&addressdetails=1&limit=1`

      const res = await fetch(url, {
        headers: {
          'Accept-Language': 'en',
          'User-Agent': 'SentinelEpidemiologyApp/1.0',
        },
      })

      if (!res.ok) throw new Error(`API returned status ${res.status}`)
      const results = await res.json()
      if (!results || results.length === 0) {
        throw new Error(`No geographic location found for "${query}".`)
      }

      const place = results[0]
      const lat = parseFloat(place.lat)
      const lon = parseFloat(place.lon)
      setSelectedPlaceName(place.name || query)
      setPlaceAddress(place.display_name)
      setMapCenter([lat, lon])

      const map = mapInstanceRef.current
      if (map) {
        map.setView([lat, lon], zoomLevel)
      }
    } catch (err: unknown) {
      console.error('Search error:', err)
      setSearchError(err instanceof Error ? err.message : 'Failed to navigate to location.')
    } finally {
      setIsSearching(false)
    }
  }

  const handlePresetSelect = (preset: (typeof PRESET_PLACES)[0]) => {
    setSearchQuery(preset.query)
    setSelectedPlaceName(preset.name)
    setPlaceAddress(preset.query)
    setMapCenter(preset.coords)
    const map = mapInstanceRef.current
    if (map) {
      map.setView(preset.coords, 14)
    }
  }

  const handleReverseGeocodePin = async (pin: PinnedLocation) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${pin.lat}&lon=${pin.lng}&format=json`,
        { headers: { 'User-Agent': 'SentinelEpidemiologyApp/1.0' } }
      )
      if (res.ok) {
        const data = await res.json()
        const resolvedName = data.name || data.display_name?.split(',')[0] || `Pin #${pin.number}`
        setPins((prev) =>
          prev.map((p) => (p.id === pin.id ? { ...p, label: resolvedName, address: data.display_name } : p))
        )
      }
    } catch (e) {
      console.warn('Reverse geocode error:', e)
    }
  }

  return (
    <div className="bg-[var(--surface)] rounded-lg border border-[var(--border)] overflow-hidden flex flex-col w-full">
      <div className="p-4 sm:p-5 border-b border-neutral-800 bg-neutral-950 text-neutral-50 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display font-normal text-base sm:text-lg text-neutral-50">
            Geodesic boundary & area measurement
          </h3>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-prose">
            Click on the map to place boundary pins. Three or more corners compute enclosed surface
            area (m², km², hectares) via WGS84 spherical geometry.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-md border border-neutral-800 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => setMapTheme('street')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              mapTheme === 'street'
                ? 'bg-[#C9A227] text-white font-semibold'
                : 'text-neutral-300 hover:text-neutral-50 hover:bg-neutral-800'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Street</span>
          </button>

          <button
            type="button"
            onClick={() => setMapTheme('satellite')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              mapTheme === 'satellite'
                ? 'bg-[#C9A227] text-white font-semibold'
                : 'text-neutral-300 hover:text-neutral-50 hover:bg-neutral-800'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Satellite</span>
          </button>

          <button
            type="button"
            onClick={() => setMapTheme('dark')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
              mapTheme === 'dark'
                ? 'bg-[#C9A227] text-white font-semibold'
                : 'text-neutral-300 hover:text-neutral-50 hover:bg-neutral-800'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-[var(--surface-muted)] border-b border-[var(--border)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            searchPlaceNominatim(searchQuery)
          }}
          className="flex-1 flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-[200px]">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search city, district, or campus (e.g. Lusaka, Ndola, UNZA)…"
              className="field-input text-xs !pl-9"
            />
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          </div>
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="btn-primary text-xs shrink-0"
          >
            {isSearching ? (
              <span>Searching…</span>
            ) : (
              <>
                <Navigation className="w-4 h-4" />
                <span className="hidden sm:inline">Go to place</span>
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDropPinAtCenter}
            className="btn-secondary text-xs"
            title="Place a pin at the center of the current map view"
          >
            <Plus className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Add pin at center</span>
          </button>

          {pins.length > 0 && (
            <button
              type="button"
              onClick={handleFitToPins}
              className="btn-secondary text-xs"
              title="Fit map view to all placed pins"
            >
              <Maximize2 className="w-4 h-4" />
              <span className="hidden sm:inline">Fit</span>
            </button>
          )}

          {pins.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllPins}
              className="btn-secondary text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)] border-[rgba(var(--danger-rgb),0.28)] tabular-nums"
              title="Clear all pins"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear ({pins.length})</span>
            </button>
          )}
        </div>
      </div>

      <div className="px-3 sm:px-4 py-2 bg-[var(--surface)] border-b border-[var(--border)] flex items-center gap-2 overflow-x-auto text-xs">
        <span className="font-mono text-[var(--text-subtle)] text-xs shrink-0">Jump to:</span>
        {PRESET_PLACES.map((p, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handlePresetSelect(p)}
            className="px-2.5 py-1 rounded-md bg-[var(--surface-muted)] hover:bg-[var(--border)] text-[var(--text)] whitespace-nowrap transition-colors text-xs shrink-0"
          >
            {p.name}
          </button>
        ))}
      </div>

      {searchError && (
        <div className="p-3 mx-4 mt-3 rounded-md bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] text-xs text-[var(--danger)] flex items-center gap-2" role="alert">
          <Info className="w-4 h-4 shrink-0" />
          <span>{searchError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 xl:col-span-8 h-[380px] sm:h-[440px] md:h-[500px] lg:h-[560px] relative z-0 cursor-crosshair">
          <div
            ref={mapContainerRef}
            className="w-full h-full"
            style={{ height: '100%', width: '100%', minHeight: '380px' }}
          />

          <div className="absolute top-3 left-3 z-[1000] max-w-[90%] sm:max-w-md bg-neutral-950/90 text-neutral-50 text-xs px-3 py-2 rounded-md border border-neutral-800">
            {pins.length === 0 && (
              <span>Click anywhere on the map to place the 1st boundary pin.</span>
            )}
            {pins.length === 1 && (
              <span>1 pin placed. Click to place the 2nd boundary corner.</span>
            )}
            {pins.length === 2 && (
              <span>2 pins placed. Click a 3rd corner to enclose and measure area (m²).</span>
            )}
            {pins.length >= 3 && (
              <span className="tabular-nums">
                {pins.length} pins enclosed. Click to add corners or drag any pin to adjust.
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 p-4 sm:p-5 bg-[var(--surface)] border-t lg:border-t-0 lg:border-l border-[var(--border)] flex flex-col justify-between space-y-4 lg:max-h-[560px] overflow-y-auto">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-display font-normal text-base text-[var(--text)]">
                {pins.length >= 3
                  ? 'Enclosed area'
                  : pins.length === 2
                  ? 'Linear segment'
                  : pins.length === 1
                  ? 'Containment radius'
                  : 'Area measurement'}
              </h4>
              <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded bg-[var(--surface-muted)] text-[var(--text-muted)] border border-[var(--border)]">
                {pins.length === 0 ? '0 pins' : `${pins.length} pin${pins.length === 1 ? '' : 's'}`}
              </span>
            </div>

            <div className="grid grid-cols-2 border border-[var(--border)] rounded-lg divide-x divide-y divide-[var(--border)]">
              <div className="p-3">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                  Surface area (km²)
                </span>
                <span className="text-lg font-display font-normal tabular-nums text-[var(--text)] block mt-0.5 truncate">
                  {areaStats.sqKilometers > 0 ? areaStats.sqKilometers.toLocaleString() : '0.00'}
                </span>
              </div>

              <div className="p-3">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                  Hectares (ha)
                </span>
                <span className="text-lg font-display font-normal tabular-nums text-[var(--text)] block mt-0.5 truncate">
                  {areaStats.hectares > 0 ? areaStats.hectares.toLocaleString() : '0.00'}
                </span>
              </div>

              <div className="p-3">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                  Square meters (m²)
                </span>
                <span className="text-sm font-mono font-semibold tabular-nums text-[var(--text)] block mt-1 truncate">
                  {areaStats.sqMeters > 0 ? areaStats.sqMeters.toLocaleString() : '0'}
                </span>
              </div>

              <div className="p-3">
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                  Perimeter
                </span>
                <span className="text-sm font-mono font-semibold tabular-nums text-[var(--text)] block mt-1 truncate">
                  {areaStats.perimeterKm > 0
                    ? `${areaStats.perimeterKm.toLocaleString()} km`
                    : `${areaStats.perimeterMeters.toLocaleString()} m`}
                </span>
              </div>
            </div>

            {pins.length === 1 && (
              <div className="p-3 bg-[var(--surface-muted)] rounded-lg border border-[var(--border)] space-y-2 text-xs">
                <div className="flex justify-between font-medium text-[var(--text)]">
                  <span>Containment radius</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {(singlePinRadiusMeters / 1000).toFixed(2)} km ({singlePinRadiusMeters} m)
                  </span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="5000"
                  step="50"
                  value={singlePinRadiusMeters}
                  onChange={(e) => {
                    const r = parseInt(e.target.value, 10)
                    setSinglePinRadiusMeters(r)
                    recalculatePinnedArea(pins, r)
                  }}
                  className="w-full accent-[#C9A227]"
                />
                <p className="text-[11px] text-[var(--text-subtle)]">
                  Circular zone around Pin #1 (A = π · r²).
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-1.5">
                <span className="text-xs font-medium text-[var(--text)] tabular-nums">
                  Placed pins ({pins.length})
                </span>
                {pins.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const coordsText = pins
                        .map((p) => `${p.label} (Pin #${p.number}): ${p.lat}, ${p.lng}`)
                        .join('\n')
                      navigator.clipboard.writeText(coordsText)
                      setCopiedCoords(true)
                      setTimeout(() => setCopiedCoords(false), 2000)
                    }}
                    className="text-xs text-[var(--accent-text)] hover:text-[var(--accent)] flex items-center gap-1 font-mono"
                  >
                    {copiedCoords ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCoords ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              {pins.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-subtle)] border border-dashed border-[var(--border-strong)] rounded-md">
                  Click points on the map to begin measuring.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-md max-h-[160px] overflow-y-auto">
                  {pins.map((pin) => (
                    <div
                      key={pin.id}
                      className="px-2.5 py-2 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-5 h-5 rounded-full bg-[#C9A227] text-white font-semibold text-[11px] flex items-center justify-center shrink-0 font-mono tabular-nums">
                          {pin.number}
                        </span>
                        <div className="min-w-0 flex-1">
                          <input
                            type="text"
                            value={pin.label}
                            onChange={(e) => {
                              const newLabel = e.target.value
                              setPins((prev) =>
                                prev.map((p) => (p.id === pin.id ? { ...p, label: newLabel } : p))
                              )
                            }}
                            className="text-xs font-medium text-[var(--text)] bg-transparent border-none p-0 focus:ring-0 w-full truncate"
                          />
                          <span className="font-mono text-[11px] tabular-nums text-[var(--text-subtle)] block truncate">
                            {pin.lat.toFixed(4)}, {pin.lng.toFixed(4)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleReverseGeocodePin(pin)}
                          className="p-1 rounded hover:bg-[var(--surface-muted)] text-[var(--text-muted)]"
                          title="Look up place name"
                        >
                          <Tag className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePin(pin.id)}
                          className="p-1 rounded hover:bg-[var(--danger-soft)] text-[var(--danger)]"
                          title="Remove pin"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 bg-[var(--surface-muted)] rounded-lg border border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text)]">Population density</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {densityPerKm2 > 0 ? `${densityPerKm2} / km²` : '—'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-xs text-[var(--text-muted)] shrink-0">Population (N)</label>
                <input
                  type="number"
                  min="1"
                  value={populationInput}
                  onChange={(e) => setPopulationInput(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="field-input text-xs py-1 px-2 font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {onAreaCalculated && (
            <button
              type="button"
              disabled={pins.length === 0}
              onClick={() => {
                const centerLat = pins.length > 0 ? pins.reduce((acc, p) => acc + p.lat, 0) / pins.length : mapCenter[0]
                const centerLon = pins.length > 0 ? pins.reduce((acc, p) => acc + p.lng, 0) / pins.length : mapCenter[1]
                onAreaCalculated({
                  placeName: pins.length >= 3 ? `Custom boundary (${pins.length} pins)` : selectedPlaceName,
                  areaKm2: areaStats.sqKilometers,
                  areaM2: areaStats.sqMeters,
                  hectares: areaStats.hectares,
                  populationDensity: densityPerKm2,
                  lat: centerLat,
                  lon: centerLon,
                  pinsCount: pins.length,
                })
              }}
              className="btn-primary text-xs w-full"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Apply area to simulation</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
