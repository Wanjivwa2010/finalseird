import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SpatialAreaMap } from '../components/SpatialAreaMap'
import { Activity, ArrowRight } from 'lucide-react'

export default function SpatialMap() {
  const navigate = useNavigate()
  const [selectedArea, setSelectedArea] = useState(null)

  const handleApplyToSimulation = (data) => {
    setSelectedArea(data)
  }

  const handleLaunchSimulation = () => {
    if (!selectedArea) return
    navigate('/institutional/simulate', {
      state: {
        spatialData: selectedArea,
      },
    })
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Location pinning & spatial area calculator
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-prose">
            Place and drag boundary pins across a school campus, clinic, or district to measure
            surface area (m², km², hectares) and calibrate transmission density.
          </p>
        </div>

        {selectedArea && (
          <button
            type="button"
            onClick={handleLaunchSimulation}
            className="btn-primary text-xs sm:text-sm shrink-0"
          >
            <Activity className="w-4 h-4" />
            <span>Simulate {selectedArea.placeName}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>

      <SpatialAreaMap
        initialPopulation={1000}
        onAreaCalculated={handleApplyToSimulation}
      />

      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border)] text-xs">
        <div className="p-5 space-y-1.5">
          <div className="font-semibold text-[var(--text)]">
            1. Boundary enclosure
          </div>
          <p className="text-[var(--text-muted)] leading-relaxed max-w-prose">
            Click on the map to drop numbered pins. Three or more pins enclose a polygon and
            compute the perimeter and surface area.
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="font-semibold text-[var(--text)]">
            2. WGS84 geodesic math
          </div>
          <p className="text-[var(--text-muted)] leading-relaxed max-w-prose">
            Uses OpenStreetMap tiles and spherical excess formulas to measure coordinates and land
            zones directly in the browser.
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="font-semibold text-[var(--text)]">
            3. Density synchronization
          </div>
          <p className="text-[var(--text-muted)] leading-relaxed max-w-prose">
            Measured area converts into population density (N / km²), scaling contact transmission
            rates (β) for campus crowding.
          </p>
        </div>
      </div>
    </div>
  )
}
