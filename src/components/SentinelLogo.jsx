import React from 'react'

/**
 * Sentinel crosshair beacon logo in the Warm Beige, Deep Pine, and Muted Gold palette.
 * - Precision outer ring & four cardinal ticks in currentColor (Deep Pine light / Warm Beige dark)
 * - Centered beacon dot in Muted Gold (#C9A227)
 */
export function SentinelLogo({ size = 18, className = '' }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`shrink-0 ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="7.2"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M12 2.2V6.6M12 17.4V21.8M2.2 12H6.6M17.4 12H21.8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2.2" fill="#C9A227" />
    </svg>
  )
}
