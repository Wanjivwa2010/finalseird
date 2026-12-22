import React, { useEffect } from 'react'
import { X, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'

export function ScreenshotLightbox({ items, activeIndex, onClose, onChangeIndex }) {
  const isOpen = activeIndex !== null && items[activeIndex]

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onChangeIndex((activeIndex - 1 + items.length) % items.length)
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % items.length)
    }
    document.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, activeIndex, items.length, onClose, onChangeIndex])

  if (!isOpen) return null
  const current = items[activeIndex]

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${current.figure} screenshot preview`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92dvh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-subtle)]">
              <span>{current.figure}</span>
              <span aria-hidden="true">·</span>
              <span>{current.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activeIndex + 1} / {items.length}
              </span>
            </div>
            <h3 className="font-display font-bold text-sm sm:text-base text-[var(--text)] truncate">
              {current.title}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={current.src}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary !min-h-[36px] !px-3 text-xs hidden sm:inline-flex"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open image</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors"
              aria-label="Close screenshot preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative bg-[var(--bg)] flex-1 min-h-0 flex items-center justify-center overflow-auto p-3 sm:p-5">
          <img
            src={current.src}
            alt={current.alt}
            referrerPolicy="no-referrer"
            className="max-h-[68dvh] w-auto max-w-full rounded-lg border border-[var(--border)] shadow-sm object-contain"
          />

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[var(--surface)]/95 border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-muted)] flex items-center justify-center shadow-md transition-colors"
                aria-label="Previous screenshot"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[var(--surface)]/95 border border-[var(--border)] text-[var(--text)] hover:bg-[var(--surface-muted)] flex items-center justify-center shadow-md transition-colors"
                aria-label="Next screenshot"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-muted)] leading-relaxed">
          {current.caption}
        </div>
      </div>
    </div>
  )
}
