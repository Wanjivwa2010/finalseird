import React from 'react'

/**
 * Minimal spinning circle loader shown during route lazy-loads and session checks.
 */
export function PageLoader({ label = 'Loading…', fullScreen = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex items-center justify-center bg-[var(--bg)] ${
        fullScreen ? 'min-h-[100dvh] w-full' : 'min-h-[55vh] w-full py-20'
      }`}
    >
      <div
        aria-hidden="true"
        className="w-8 h-8 rounded-full border-2 border-[var(--border-strong)] border-t-[#C9A227] animate-spin"
      />
      <span className="sr-only">{label}</span>
    </div>
  )
}
