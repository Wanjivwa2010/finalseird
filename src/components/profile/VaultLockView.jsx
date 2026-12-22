import React from 'react'
import { Link } from 'react-router-dom'
import { Lock, Unlock } from 'lucide-react'

export const STATUS_BADGE_CLASS = {
  Stable: 'status-badge status-badge--accent',
  Monitoring: 'status-badge',
  'Active Treatment':
    'status-badge !bg-[var(--warning-soft)] !text-[var(--warning)] !border-[rgba(180,83,9,0.28)]',
  'Urgent Follow-up': 'status-badge status-badge--danger',
}

export function VaultAuthGate() {
  return (
    <div className="health-card p-6 sm:p-8 max-w-lg mx-auto space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--text)]">
            Account required for personal medical information
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
            Personal demographics, medical history, allergies, and encrypted offline records are
            only accessible when you are signed in to an account.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Link to="/login" className="btn-primary text-xs">
          Log in
        </Link>
        <Link to="/signup" className="btn-secondary text-xs">
          Create free account
        </Link>
      </div>
    </div>
  )
}

export function VaultLockScreen({
  lockedEnvelope,
  errorMsg,
  unlockInput,
  setUnlockInput,
  onUnlock,
  onPurge,
}) {
  return (
    <div className="health-card p-6 sm:p-8 max-w-lg mx-auto space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-display font-bold text-lg text-[var(--text)]">
            Encrypted patient profile locked
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Your medical history and status are stored offline using AES-256-GCM encryption. Enter
            your PIN or passphrase to decrypt in memory.
          </p>
        </div>
      </div>

      {lockedEnvelope?.clinicalStatusPreview && (
        <div className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Cached clinical status</span>
          <span className={STATUS_BADGE_CLASS[lockedEnvelope.clinicalStatusPreview] || 'status-badge'}>
            {lockedEnvelope.clinicalStatusPreview}
          </span>
        </div>
      )}

      {errorMsg && (
        <div
          className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] text-xs text-[var(--danger)]"
          role="alert"
        >
          {errorMsg}
        </div>
      )}

      <form onSubmit={onUnlock} className="space-y-3">
        <div>
          <label className="field-label" htmlFor="unlock-pass">
            Passphrase or PIN
          </label>
          <input
            id="unlock-pass"
            type="password"
            autoComplete="current-password"
            required
            value={unlockInput}
            onChange={(e) => setUnlockInput(e.target.value)}
            placeholder="Enter passphrase to unlock…"
            className="field-input"
          />
        </div>
        <button type="submit" className="btn-primary w-full text-xs">
          <Unlock className="w-4 h-4" />
          <span>Unlock patient profile</span>
        </button>
      </form>

      <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
        <span className="text-[var(--text-subtle)]">Forgot passphrase?</span>
        <button
          type="button"
          onClick={onPurge}
          className="text-[var(--danger)] font-medium hover:underline"
        >
          Purge local encrypted cache
        </button>
      </div>
    </div>
  )
}

export function PinEncryptionModal({
  open,
  encrypted,
  newPin,
  setNewPin,
  confirmPin,
  setConfirmPin,
  onSave,
  onClose,
  onDisable,
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form onSubmit={onSave} className="health-card w-full max-w-md space-y-4">
        <h3 className="font-display font-bold text-lg text-[var(--text)]">
          {encrypted ? 'Update offline encryption passphrase' : 'Encrypt offline patient cache'}
        </h3>
        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          Your passphrase derives an AES-256-GCM encryption key inside browser memory using PBKDF2
          (310,000 SHA-256 rounds). The passphrase itself is never stored on disk.
        </p>
        <div>
          <label className="field-label">New passphrase or PIN (min 4 characters)</label>
          <input
            type="password"
            required
            minLength={4}
            className="field-input"
            value={newPin}
            onChange={(e) => setNewPin(e.target.value)}
            placeholder="Enter passphrase…"
          />
        </div>
        <div>
          <label className="field-label">Confirm passphrase</label>
          <input
            type="password"
            required
            minLength={4}
            className="field-input"
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value)}
            placeholder="Re-enter passphrase…"
          />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <button type="submit" className="btn-primary flex-1 text-xs">
            Encrypt &amp; cache locally
          </button>
          <button type="button" onClick={onClose} className="btn-secondary text-xs">
            Cancel
          </button>
        </div>
        {encrypted && (
          <div className="pt-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onDisable}
              className="text-xs text-[var(--danger)] hover:underline"
            >
              Disable PIN lock on this device
            </button>
          </div>
        )}
      </form>
    </div>
  )
}
