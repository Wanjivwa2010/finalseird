import React, { useState } from 'react'
import { ImageOff } from 'lucide-react'

/**
 * Resilient editorial image frame with zero-broken-image fallback,
 * referrerPolicy="no-referrer", and unboxed figure/source captioning.
 */
export function ResilientImage({
  src,
  alt,
  aspectClass = 'aspect-[4/3]',
  className = '',
  imgClassName = '',
  figureLabel,
  caption,
  sourceNote,
}) {
  const [failed, setFailed] = useState(false)

  return (
    <figure className={`space-y-2 ${className}`}>
      <div
        className={`relative overflow-hidden rounded-md border border-neutral-200 bg-neutral-100 ${aspectClass}`}
      >
        {!failed && src ? (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover ${imgClassName}`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-neutral-100 to-neutral-200 text-neutral-600">
            <ImageOff className="w-6 h-6 text-neutral-400 mb-2" />
            <p className="text-xs font-medium text-neutral-700 max-w-xs">{alt}</p>
          </div>
        )}
      </div>

      {(figureLabel || caption || sourceNote) && (
        <figcaption className="space-y-1">
          {(figureLabel || caption) && (
            <p className="text-xs text-neutral-700 leading-relaxed">
              {figureLabel && (
                <span className="font-mono text-[11px] text-neutral-500 mr-1.5">
                  {figureLabel}
                </span>
              )}
              {caption}
            </p>
          )}
          {sourceNote && (
            <p className="text-[11px] text-neutral-500 leading-snug">{sourceNote}</p>
          )}
        </figcaption>
      )}
    </figure>
  )
}
