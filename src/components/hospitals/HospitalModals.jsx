import React from 'react'
import { Link } from 'react-router-dom'
import { X, Lock } from 'lucide-react'

export function CallbackModal({
  open,
  onClose,
  selectedHospital,
  onSubmit,
  cbError,
  cbName,
  setCbName,
  cbPhone,
  setCbPhone,
  cbWindow,
  setCbWindow,
  cbReason,
  setCbReason,
}) {
  if (!open || !selectedHospital) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form onSubmit={onSubmit} className="health-card w-full max-w-md space-y-4 p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-normal text-lg text-[var(--text)]">
              Request clinic callback
            </h3>
            <p className="text-xs text-[var(--text-muted)]">{selectedHospital.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {cbError && (
          <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] text-xs text-[var(--danger)]">
            {cbError}
          </div>
        )}
        <div>
          <label className="field-label">Your full name</label>
          <input
            className="field-input"
            required
            value={cbName}
            onChange={(e) => setCbName(e.target.value)}
            placeholder="e.g. Chanda Mwansa"
          />
        </div>
        <div>
          <label className="field-label">Phone number (MTN / Airtel / Zamtel)</label>
          <input
            className="field-input"
            required
            value={cbPhone}
            onChange={(e) => setCbPhone(e.target.value)}
            placeholder="+260 97..."
          />
        </div>
        <div>
          <label className="field-label">Preferred window</label>
          <select
            className="field-input"
            value={cbWindow}
            onChange={(e) => setCbWindow(e.target.value)}
          >
            <option>Today (Morning)</option>
            <option>Today (Afternoon)</option>
            <option>Tomorrow (Morning)</option>
          </select>
        </div>
        <div>
          <label className="field-label">Brief reason</label>
          <input
            className="field-input"
            value={cbReason}
            onChange={(e) => setCbReason(e.target.value)}
            placeholder="e.g. Malaria test / Antenatal visit"
          />
        </div>
        <button type="submit" className="btn-primary w-full text-xs">
          Queue callback request
        </button>
      </form>
    </div>
  )
}

export function VerifyFacilityModal({
  open,
  onClose,
  selectedHospital,
  user,
  profile,
  isVerifiedStaff,
  location,
  onSubmit,
  verError,
  verStaffRole,
  setVerStaffRole,
  verPhone,
  setVerPhone,
  verHours,
  setVerHours,
  verBeds,
  setVerBeds,
  verNotes,
  setVerNotes,
  verEmergency,
  setVerEmergency,
  verSubmitting,
}) {
  if (!open || !selectedHospital) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="health-card w-full max-w-md space-y-4 p-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-normal text-lg text-[var(--text)]">
              Facility staff verification
            </h3>
            <p className="text-xs text-[var(--text-muted)]">{selectedHospital.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg hover:bg-[var(--surface-muted)]"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!user ? (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded bg-[var(--bg)] border border-[var(--border)] flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <p className="text-[var(--text-muted)] leading-relaxed">
                Only signed-in, admin-verified healthcare staff accounts can submit facility
                updates. All submissions require administrator approval before appearing publicly.
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/login"
                state={{ from: location }}
                onClick={onClose}
                className="btn-primary flex-1 text-xs"
              >
                Sign in to staff account
              </Link>
              <button type="button" onClick={onClose} className="btn-secondary text-xs">
                Cancel
              </button>
            </div>
          </div>
        ) : !isVerifiedStaff ? (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded bg-[var(--warning-soft)] border border-[rgba(180,83,9,0.25)] text-[var(--warning)] leading-relaxed">
              Your account ({profile?.email || user.email}) is not marked as verified facility staff
              yet. An administrator must verify your staff credentials before you can submit
              facility updates.
            </div>
            <div className="flex gap-2">
              <Link to="/support" onClick={onClose} className="btn-primary flex-1 text-xs">
                Request staff verification
              </Link>
              <button type="button" onClick={onClose} className="btn-secondary text-xs">
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Verified staff submission for <strong>{profile?.username || user.email}</strong>.
              Changes remain pending until approved by an administrator.
            </p>
            {verError && (
              <div className="p-2.5 rounded-lg bg-[var(--danger-soft)] text-xs text-[var(--danger)]">
                {verError}
              </div>
            )}
            <div>
              <label className="field-label">Staff role</label>
              <select
                className="field-input"
                value={verStaffRole}
                onChange={(e) => setVerStaffRole(e.target.value)}
              >
                <option>Hospital Administrator</option>
                <option>Medical Officer in Charge</option>
                <option>District Health Information Officer</option>
              </select>
            </div>
            <div>
              <label className="field-label">Direct phone number</label>
              <input
                className="field-input"
                maxLength={40}
                value={verPhone}
                onChange={(e) => setVerPhone(e.target.value)}
                placeholder="+260 ..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label">Operating hours</label>
                <input
                  className="field-input"
                  required
                  maxLength={100}
                  value={verHours}
                  onChange={(e) => setVerHours(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label">Available bed count</label>
                <input
                  className="field-input"
                  maxLength={20}
                  value={verBeds}
                  onChange={(e) => setVerBeds(e.target.value)}
                  placeholder="e.g. 120"
                />
              </div>
            </div>
            <div>
              <label className="field-label">Verification note (optional)</label>
              <input
                className="field-input"
                maxLength={400}
                value={verNotes}
                onChange={(e) => setVerNotes(e.target.value)}
                placeholder="e.g. Confirmed updated maternity ward hours"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-[var(--text)] min-h-[44px] cursor-pointer">
              <input
                type="checkbox"
                checked={verEmergency}
                onChange={(e) => setVerEmergency(e.target.checked)}
                className="accent-[#C9A227]"
              />
              <span>Confirm 24/7 emergency intake active</span>
            </label>
            <button type="submit" disabled={verSubmitting} className="btn-primary w-full text-xs">
              {verSubmitting ? 'Submitting for approval…' : 'Submit for admin approval'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
