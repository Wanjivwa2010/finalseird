import React from 'react'
import { Save } from 'lucide-react'
import {
  CLINICAL_STATUS_OPTIONS,
  BLOOD_GROUP_OPTIONS,
} from '../../lib/securePatientStorage.js'

export function DemographicsForm({ patient, setPatient, saving, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="lg:col-span-5 health-card p-6 space-y-4">
      <h3 className="font-display font-bold text-base text-[var(--text)]">
        Demographics &amp; clinical status
      </h3>

      <div>
        <label className="field-label">Patient full name</label>
        <input
          className="field-input"
          maxLength={100}
          value={patient.fullName}
          onChange={(e) => setPatient((p) => ({ ...p, fullName: e.target.value }))}
          placeholder="e.g. Chanda Mwansa"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">Date of birth</label>
          <input
            type="date"
            className="field-input font-mono"
            value={patient.dateOfBirth}
            onChange={(e) => setPatient((p) => ({ ...p, dateOfBirth: e.target.value }))}
          />
        </div>
        <div>
          <label className="field-label">Blood group</label>
          <select
            className="field-input"
            value={patient.bloodGroup}
            onChange={(e) => setPatient((p) => ({ ...p, bloodGroup: e.target.value }))}
          >
            {BLOOD_GROUP_OPTIONS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="field-label">Current clinical status</label>
        <select
          className="field-input font-medium"
          value={patient.clinicalStatus}
          onChange={(e) => setPatient((p) => ({ ...p, clinicalStatus: e.target.value }))}
        >
          {CLINICAL_STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">Primary clinician</label>
          <input
            className="field-input"
            maxLength={120}
            value={patient.primaryPhysician}
            onChange={(e) => setPatient((p) => ({ ...p, primaryPhysician: e.target.value }))}
            placeholder="Dr. Banda"
          />
        </div>
        <div>
          <label className="field-label">Primary hospital / clinic</label>
          <input
            className="field-input"
            maxLength={140}
            value={patient.primaryFacility}
            onChange={(e) => setPatient((p) => ({ ...p, primaryFacility: e.target.value }))}
            placeholder="UTH Lusaka"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="field-label">Emergency contact</label>
          <input
            className="field-input"
            maxLength={100}
            value={patient.emergencyContactName}
            onChange={(e) => setPatient((p) => ({ ...p, emergencyContactName: e.target.value }))}
            placeholder="Next of kin name"
          />
        </div>
        <div>
          <label className="field-label">Emergency phone</label>
          <input
            className="field-input font-mono"
            maxLength={40}
            value={patient.emergencyContactPhone}
            onChange={(e) => setPatient((p) => ({ ...p, emergencyContactPhone: e.target.value }))}
            placeholder="+260 97..."
          />
        </div>
      </div>

      <div>
        <label className="field-label">Clinical summary notes</label>
        <textarea
          rows={3}
          maxLength={1500}
          className="field-input"
          value={patient.clinicalNotes}
          onChange={(e) => setPatient((p) => ({ ...p, clinicalNotes: e.target.value }))}
          placeholder="Ongoing care plan, dietary restrictions, or clinic follow-up dates…"
        />
      </div>

      <button type="submit" disabled={saving} className="btn-primary w-full text-xs">
        <Save className="w-4 h-4" />
        <span>{saving ? 'Saving offline & syncing…' : 'Save profile & offline cache'}</span>
      </button>
    </form>
  )
}
