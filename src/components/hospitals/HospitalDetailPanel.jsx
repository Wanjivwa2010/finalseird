import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Copy,
  Check,
  CalendarClock,
  ShieldCheck,
  Phone,
  Navigation,
  Bookmark,
} from 'lucide-react'
import { useLanguage } from '../../lib/i18n.jsx'

export function HospitalDetailPanel({
  selectedHospital,
  selectedPendingRequest,
  copiedId,
  onCopyCoords,
  onOpenCallback,
  onOpenVerify,
  user,
  isFavorite = false,
  onToggleFavorite,
}) {
  const { t } = useLanguage()

  return (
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
                {selectedHospital.verifiedBy
                  ? ` · Approved update (${selectedHospital.verifiedBy})`
                  : ''}
              </span>
              <h3 className="font-display font-bold text-base text-[var(--text)]">
                {selectedHospital.name}
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {selectedHospital.notes}
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(selectedHospital.id)}
                  aria-label={isFavorite ? 'Remove saved clinic' : 'Save clinic offline'}
                  className={`btn-secondary !min-h-[38px] text-xs !py-1 !px-2.5 ${
                    isFavorite ? '!border-[var(--accent)] !text-[var(--accent)] !bg-[var(--accent-soft)]' : ''
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
                  <span>{isFavorite ? 'Saved' : 'Save'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onCopyCoords(selectedHospital)}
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
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-[var(--border)]">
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
            {typeof selectedHospital.distanceKm === 'number' && (
              <div>
                <span className="text-[11px] font-mono text-[var(--text-subtle)] block">
                  Distance (GPS)
                </span>
                <span className="font-mono tabular-nums font-semibold text-[var(--accent)]">
                  ~{selectedHospital.distanceKm.toFixed(1)} km away
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {selectedHospital.phone && (
              <a
                href={`tel:${selectedHospital.phone.replace(/[^+\d]/g, '')}`}
                className="btn-secondary !min-h-[38px] text-xs"
              >
                <Phone className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{t('hospitals_call_btn')}</span>
              </a>
            )}
            <a
              href={`https://www.openstreetmap.org/directions?to=${selectedHospital.lat}%2C${selectedHospital.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary !min-h-[38px] text-xs"
            >
              <Navigation className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{t('hospitals_directions_btn')}</span>
            </a>
          </div>

          {selectedPendingRequest && (
            <div className="p-2.5 rounded-lg bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.22)] text-xs text-[var(--warning)]">
              Your verification update for this facility is pending admin approval.
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onOpenCallback}
              className="btn-primary !min-h-[40px] text-xs flex-1"
            >
              <CalendarClock className="w-4 h-4" />
              <span>{user ? t('hospitals_callback_btn') : 'Sign in for clinic callback'}</span>
            </button>
            <button
              type="button"
              onClick={onOpenVerify}
              className="btn-secondary !min-h-[40px] text-xs"
            >
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <span>{t('hospitals_verify_btn')}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
