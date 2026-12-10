import React, { useState, useEffect } from 'react'
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  Syringe,
  X,
} from 'lucide-react'
import {
  OutbreakAlertEvaluation,
  OutbreakAlertThresholds,
  DEFAULT_OUTBREAK_THRESHOLDS,
} from '../lib/outbreakAlerts'

interface OutbreakAlertBannerProps {
  evaluation: OutbreakAlertEvaluation | null
  thresholds: OutbreakAlertThresholds
  onThresholdsChange: (next: OutbreakAlertThresholds) => void
  contextTag?: string
  vaccinationRate?: number
  onApplyMitigation?: () => void
}

const SEVERITY_RANK = {
  controlled: 0,
  elevated: 1,
  critical: 2,
} as const

export function OutbreakAlertBanner({
  evaluation,
  thresholds,
  onThresholdsChange,
  contextTag,
  vaccinationRate = 0,
  onApplyMitigation,
}: OutbreakAlertBannerProps) {
  const [showConfig, setShowConfig] = useState(false)
  const [dismissedAtKey, setDismissedAtKey] = useState<string | null>(null)

  const currentAlertKey = evaluation
    ? `${evaluation.severity}-${evaluation.triggers.map((t) => t.id).join(',')}`
    : null

  // Automatically re-surface notification if severity escalates or trigger signature changes
  useEffect(() => {
    if (!evaluation || !dismissedAtKey) return
    const [dismissedSeverity] = dismissedAtKey.split('-') as [keyof typeof SEVERITY_RANK]
    if (
      SEVERITY_RANK[evaluation.severity] > (SEVERITY_RANK[dismissedSeverity] ?? 0) ||
      currentAlertKey !== dismissedAtKey
    ) {
      setDismissedAtKey(null)
    }
  }, [evaluation, currentAlertKey, dismissedAtKey])

  if (!evaluation) return null

  const isDismissed = dismissedAtKey !== null && dismissedAtKey === currentAlertKey

  const palette =
    evaluation.severity === 'critical'
      ? {
          container:
            'bg-[var(--danger-soft)] border-[rgba(185,28,28,0.32)] text-[#7F1D1D]',
          stateText: 'text-[var(--danger)]',
          mutedText: 'text-[#991B1B]',
          divider: 'border-[rgba(185,28,28,0.18)]',
          Icon: ShieldAlert,
        }
      : evaluation.severity === 'elevated'
      ? {
          container:
            'bg-[var(--warning-soft)] border-[rgba(180,83,9,0.32)] text-[#78350F]',
          stateText: 'text-[var(--warning)]',
          mutedText: 'text-[#92400E]',
          divider: 'border-[rgba(180,83,9,0.18)]',
          Icon: AlertTriangle,
        }
      : {
          container:
            'bg-[var(--accent-soft)] border-[rgba(4,120,87,0.28)] text-[#064E3B]',
          stateText: 'text-[var(--accent)]',
          mutedText: 'text-[#065F46]',
          divider: 'border-[rgba(4,120,87,0.18)]',
          Icon: CheckCircle2,
        }

  const StateIcon = palette.Icon

  if (isDismissed) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border ${palette.container}`}
      >
        <div className="flex items-center gap-2 text-xs font-medium">
          <StateIcon className={`w-4 h-4 shrink-0 ${palette.stateText}`} />
          <span>{evaluation.statusLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            R₀ {evaluation.r0.toFixed(2)} · Peak {evaluation.peakSharePercent.toFixed(1)}%
          </span>
        </div>
        <button
          type="button"
          onClick={() => setDismissedAtKey(null)}
          className="text-xs font-semibold underline underline-offset-4 whitespace-nowrap shrink-0 min-h-[36px] px-2"
        >
          Show alert details
        </button>
      </div>
    )
  }

  return (
    <section
      role={evaluation.severity === 'critical' ? 'alert' : 'status'}
      aria-live="polite"
      className={`rounded-xl border p-4 sm:p-5 transition-colors ${palette.container}`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span className={`inline-flex items-center gap-1.5 font-semibold ${palette.stateText}`}>
              <StateIcon className="w-4 h-4 shrink-0" />
              <span>{evaluation.statusLabel}</span>
            </span>
            {contextTag && (
              <>
                <span aria-hidden="true" className={palette.mutedText}>·</span>
                <span className={`font-medium ${palette.mutedText}`}>{contextTag}</span>
              </>
            )}
            <span aria-hidden="true" className={palette.mutedText}>·</span>
            <span className={`font-mono tabular-nums ${palette.mutedText}`}>
              R₀ {evaluation.r0.toFixed(2)} · Peak {evaluation.peakSharePercent.toFixed(1)}% (Day {evaluation.peakDay}) · Est. {evaluation.acuteBedDemand.toLocaleString()} acute beds
              {evaluation.herdTurningDay !== null ? ` · R_eff ≤ 1 on Day ${evaluation.herdTurningDay}` : ''}
            </span>
          </div>

          <h3 className="font-display font-bold text-sm sm:text-base leading-snug">
            {evaluation.headline}
          </h3>

          {evaluation.triggers.length > 0 ? (
            <ul className={`space-y-1 text-xs ${palette.mutedText}`}>
              {evaluation.triggers.map((t) => (
                <li key={t.id} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-mono font-semibold tabular-nums">{t.metric}</span>
                  <span aria-hidden="true">—</span>
                  <span>{t.detail}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`text-xs max-w-prose ${palette.mutedText}`}>
              {evaluation.recommendation}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onApplyMitigation &&
            evaluation.severity !== 'controlled' &&
            Number(vaccinationRate) <= 0 && (
              <button
                type="button"
                onClick={onApplyMitigation}
                className="btn-primary !min-h-[40px] !py-1.5 !px-3.5 text-xs whitespace-nowrap shrink-0"
              >
                <Syringe className="w-3.5 h-3.5" />
                <span>Test 1%/day vaccination</span>
              </button>
            )}

          <button
            type="button"
            onClick={() => setShowConfig((v) => !v)}
            aria-expanded={showConfig}
            className="btn-secondary !min-h-[40px] !py-1.5 !px-3 text-xs whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Thresholds</span>
          </button>

          {evaluation.severity !== 'controlled' && (
            <button
              type="button"
              onClick={() => setDismissedAtKey(currentAlertKey)}
              aria-label="Acknowledge outbreak alert"
              className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg border border-transparent hover:bg-black/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {showConfig && (
        <div className={`mt-4 pt-4 border-t ${palette.divider} grid sm:grid-cols-4 gap-3 text-xs`}>
          <div>
            <label className="block font-medium mb-1">Critical R₀ threshold</label>
            <input
              type="number"
              step="0.1"
              min="1.1"
              max="10"
              value={thresholds.r0Critical}
              onChange={(e) =>
                onThresholdsChange({
                  ...thresholds,
                  r0Critical: Math.max(1.1, Number(e.target.value) || 1.1),
                })
              }
              className="field-input !min-h-[38px] !py-1.5 font-mono tabular-nums text-xs"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Peak active surge (%)</label>
            <input
              type="number"
              step="1"
              min="1"
              max="80"
              value={thresholds.peakShareCriticalPct}
              onChange={(e) =>
                onThresholdsChange({
                  ...thresholds,
                  peakShareCriticalPct: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="field-input !min-h-[38px] !py-1.5 font-mono tabular-nums text-xs"
            />
          </div>
          <div>
            <label className="block font-medium mb-1">Critical CFR (%)</label>
            <input
              type="number"
              step="0.25"
              min="0.1"
              max="50"
              value={thresholds.cfrCriticalPct}
              onChange={(e) =>
                onThresholdsChange({
                  ...thresholds,
                  cfrCriticalPct: Math.max(0.1, Number(e.target.value) || 0.1),
                })
              }
              className="field-input !min-h-[38px] !py-1.5 font-mono tabular-nums text-xs"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => onThresholdsChange(DEFAULT_OUTBREAK_THRESHOLDS)}
              className="btn-secondary !min-h-[38px] w-full text-xs whitespace-nowrap"
            >
              Reset thresholds
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
