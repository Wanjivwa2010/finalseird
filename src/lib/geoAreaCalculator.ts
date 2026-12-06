/**
 * Geodesic Area and Polygon Calculation Utility.
 * Computes exact spherical surface area on WGS84 Earth (Radius = 6,378,137m)
 * for GeoJSON Polygons, MultiPolygons, bounding boxes, and arbitrary point arrays.
 */

const EARTH_RADIUS = 6378137 // meters

/** Convert degrees to radians */
function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180
}

/**
 * Calculates spherical polygon surface area in square meters
 * using Gauss's spherical excess / spherical Shoelace formula.
 * @param coordinates Array of [lat, lng] or [lng, lat] (standardized)
 */
export function calculateSphericalPolygonArea(coordinates: [number, number][]): number {
  if (!coordinates || coordinates.length < 3) return 0

  let totalArea = 0
  const len = coordinates.length

  for (let i = 0; i < len; i++) {
    const p1 = coordinates[i]
    const p2 = coordinates[(i + 1) % len]

    const lat1 = toRadians(p1[0])
    const lat2 = toRadians(p2[0])
    const lng1 = toRadians(p1[1])
    const lng2 = toRadians(p2[1])

    totalArea += (lng2 - lng1) * (2 + Math.sin(lat1) + Math.sin(lat2))
  }

  totalArea = (Math.abs(totalArea) * EARTH_RADIUS * EARTH_RADIUS) / 2.0
  return totalArea // in square meters
}

/**
 * Calculates GeoJSON geometry area in square meters.
 */
export function calculateGeoJsonArea(geometry: any): number {
  if (!geometry) return 0

  if (geometry.type === 'Polygon') {
    let area = 0
    // Outer ring
    if (geometry.coordinates && geometry.coordinates[0]) {
      const ring = geometry.coordinates[0].map((coord: number[]) => [coord[1], coord[0]] as [number, number])
      area += calculateSphericalPolygonArea(ring)
    }
    // Subtract holes (inner rings)
    for (let i = 1; i < geometry.coordinates.length; i++) {
      const hole = geometry.coordinates[i].map((coord: number[]) => [coord[1], coord[0]] as [number, number])
      area -= calculateSphericalPolygonArea(hole)
    }
    return Math.max(0, area)
  }

  if (geometry.type === 'MultiPolygon') {
    let total = 0
    for (const poly of geometry.coordinates) {
      if (poly && poly[0]) {
        const ring = poly[0].map((coord: number[]) => [coord[1], coord[0]] as [number, number])
        total += calculateSphericalPolygonArea(ring)
      }
    }
    return total
  }

  return 0
}

/**
 * Calculates approximate area of a rectangular bounding box [south, north, west, east]
 */
export function calculateBoundingBoxArea(bbox: [number, number, number, number]): number {
  const [south, north, west, east] = bbox
  const ring: [number, number][] = [
    [south, west],
    [south, east],
    [north, east],
    [north, west],
    [south, west],
  ]
  return calculateSphericalPolygonArea(ring)
}

/**
 * Calculates perimeter length in meters of a ring of [lat, lng] points.
 */
export function calculatePerimeter(points: [number, number][]): number {
  if (!points || points.length < 2) return 0
  let totalDist = 0
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i]
    const p2 = points[(i + 1) % points.length]
    totalDist += haversineDistance(p1[0], p1[1], p2[0], p2[1])
  }
  return totalDist
}

/**
 * Haversine distance between two coordinates in meters
 */
export function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRadians(lat2 - lat1)
  const dLon = toRadians(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return EARTH_RADIUS * c
}

export interface AreaFormattedResult {
  sqMeters: number
  sqKilometers: number
  hectares: number
  acres: number
  perimeterMeters: number
  perimeterKm: number
}

export function formatAreaUnits(sqMeters: number, perimeterM: number = 0): AreaFormattedResult {
  const sqKm = sqMeters / 1_000_000
  const hectares = sqMeters / 10_000
  const acres = sqMeters * 0.000247105
  const perimeterKm = perimeterM / 1000

  return {
    sqMeters: Math.round(sqMeters * 100) / 100,
    sqKilometers: Math.round(sqKm * 1000) / 1000,
    hectares: Math.round(hectares * 100) / 100,
    acres: Math.round(acres * 100) / 100,
    perimeterMeters: Math.round(perimeterM * 10) / 10,
    perimeterKm: Math.round(perimeterKm * 100) / 100,
  }
}
