import React, { useState, useRef, useEffect } from 'react'
import { Search, MapPin } from 'lucide-react'
import { searchInstitutions } from '../lib/institutions.js'

/** Click-to-fill list of institutions. Selecting one calls onSelect({ name, areaM2 })
 *  so the caller can fill both the location name and campus area fields at once. */
export default function InstitutionPicker({ onSelect }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  const results = searchInstitutions(query).slice(0, 40)

  useEffect(() => {
    function handleClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  function handlePick(inst) {
    onSelect({ name: inst.name, areaM2: inst.areaM2 })
    setQuery(inst.name)
    setOpen(false)
  }

  return (
    <div className="relative" ref={wrapRef}>
      <label className="field-label">Institution lookup</label>
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          className="field-input !pl-9 text-sm"
          placeholder="Search school, district, or province…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
        />
      </div>

      {open && (
        <div className="absolute z-20 mt-1 w-full max-h-64 overflow-y-auto bg-[var(--surface)] border border-[var(--border)] rounded-lg shadow-sm divide-y divide-[var(--border)]">
          {results.length === 0 ? (
            <p className="p-3 text-xs text-[var(--text-muted)]">
              No matching institution — enter details manually below.
            </p>
          ) : (
            results.map((inst) => (
              <button
                type="button"
                key={inst.name}
                onClick={() => handlePick(inst)}
                className="w-full text-left px-3 py-2 hover:bg-[var(--surface-muted)] transition-colors flex items-center justify-between gap-2"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-medium text-[var(--text)] truncate">
                    {inst.name}
                  </span>
                  <span className="flex items-center gap-1 text-xs font-mono text-[var(--text-subtle)]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{inst.province}</span>
                  </span>
                </span>
                <span className="shrink-0 text-xs font-mono tabular-nums text-[var(--text-muted)] bg-[var(--surface-muted)] px-2 py-0.5 rounded">
                  {inst.areaM2.toLocaleString()} m²
                </span>
              </button>
            ))
          )}
        </div>
      )}
      <p className="text-xs text-[var(--text-subtle)] mt-1">
        Select an institution to fill location and campus area below, or enter values manually.
      </p>
    </div>
  )
}
