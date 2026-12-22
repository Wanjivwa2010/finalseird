import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2,
  CheckCircle2,
  ShieldCheck,
  LineChart,
  MapPin,
  ArrowRight,
  Send,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { submitPilotRequest } from '../lib/firestoreDb.js'

const PROVINCES = [
  'Lusaka',
  'Copperbelt',
  'Central',
  'Eastern',
  'Luapula',
  'Muchinga',
  'Northern',
  'North-Western',
  'Southern',
  'Western',
  'Multiple / National',
]

const ORG_TYPES = [
  { value: 'ngo', label: 'NGO / Humanitarian Organization' },
  { value: 'district_health_office', label: 'District Health Office (DHO)' },
  { value: 'ministry_of_health', label: 'Ministry / Public Health Agency' },
  { value: 'hospital_group', label: 'Hospital / Clinic Network' },
  { value: 'research_institution', label: 'University / Research Institution' },
  { value: 'other', label: 'Other Health Partner' },
]

const FOCUS_OPTIONS = [
  'Adaptive outbreak forecasting',
  'Provincial / district spatial risk mapping',
  'Offline clinic directory & referrals',
  'Household triage & five-language access',
  'Printable patient visit summary cards',
  'Staff verification & live bed/hours updates',
]

const TIMELINES = [
  'Immediate (within 30 days)',
  'Next quarter (1–3 months)',
  'Mid-year planning (3–6 months)',
  'Exploratory briefing',
]

export default function PilotRequest() {
  const { user, profile } = useAuth()
  const { t } = useLanguage()
  const [organizationName, setOrganizationName] = useState(profile?.organization || '')
  const [organizationType, setOrganizationType] = useState('ngo')
  const [contactName, setContactName] = useState(profile?.username || '')
  const [workEmail, setWorkEmail] = useState(user?.email || profile?.email || '')
  const [phone, setPhone] = useState(profile?.work_phone || '')
  const [province, setProvince] = useState(profile?.province || 'Lusaka')
  const [district, setDistrict] = useState(profile?.district || '')
  const [focusAreas, setFocusAreas] = useState([
    'Adaptive outbreak forecasting',
    'Offline clinic directory & referrals',
  ])
  const [timeline, setTimeline] = useState(TIMELINES[1])
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [submittedRecord, setSubmittedRecord] = useState(null)

  const toggleFocus = (area) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((item) => item !== area) : [...prev, area]
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const saved = await submitPilotRequest(
        {
          organization_name: organizationName,
          organization_type: organizationType,
          contact_name: contactName,
          work_email: workEmail,
          phone,
          province,
          district,
          focus_areas: focusAreas,
          timeline,
          message,
        },
        user?.uid || null
      )
      setSubmittedRecord(saved)
    } catch (err) {
      setError(err.message || 'Could not submit your pilot request right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (submittedRecord) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="health-card p-8 space-y-5">
          <div className="w-12 h-12 rounded bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display font-normal text-2xl text-[var(--text)]">
              {t('pilot_success_title')}
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Thank you, <strong>{submittedRecord.contact_name}</strong>. Your request for{' '}
              <strong>{submittedRecord.organization_name}</strong> has been logged for review by our
              coordination team.
            </p>
          </div>
          <div className="p-4 rounded bg-[var(--bg)] border border-[var(--border)] text-xs space-y-1 text-[var(--text-muted)]">
            <p>
              <strong className="text-[var(--text)]">Reference ID:</strong>{' '}
              <span className="font-mono">{submittedRecord.id}</span>
            </p>
            <p>
              <strong className="text-[var(--text)]">Coverage area:</strong>{' '}
              {submittedRecord.province}
              {submittedRecord.district ? ` · ${submittedRecord.district}` : ''}
            </p>
            <p>
              <strong className="text-[var(--text)]">Target timeline:</strong>{' '}
              {submittedRecord.timeline}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/" className="btn-primary text-xs">
              <span>{t('pilot_success_home')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/hospitals" className="btn-secondary text-xs">
              {t('pilot_success_hospitals')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10">
      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)] leading-tight [text-wrap:balance]">
              {t('pilot_title')}
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {t('pilot_subtitle')}
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: LineChart,
                title: 'Adaptive outbreak forecasting',
                desc: 'Test cholera, malaria, typhoid, and seasonal transmission scenarios using local population density and vaccination coverage.',
              },
              {
                icon: MapPin,
                title: 'Offline-first facility routing',
                desc: 'GPS nearest-clinic sorting, one-tap emergency dialing, and five-language triage built for low-bandwidth districts.',
              },
              {
                icon: ShieldCheck,
                title: 'Verified clinic updates',
                desc: 'Let approved nurses and facility staff submit operating hours, bed capacity, and emergency readiness updates.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="health-card !p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display font-semibold text-sm text-[var(--text)]">{title}</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded bg-[var(--surface-muted)] border border-[var(--border)] text-xs text-[var(--text-muted)] space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[var(--text)]">
              <Building2 className="w-4 h-4 text-[var(--accent)]" />
              <span>Already a partner clinician?</span>
            </div>
            <p>
              Explore the{' '}
              <Link to="/institutions" className="text-[var(--accent)] font-medium hover:underline">
                predictive model overview &amp; screenshots
              </Link>
              , register through{' '}
              <Link to="/register/staff" className="text-[var(--accent)] font-medium hover:underline">
                clinical staff onboarding
              </Link>
              , or sign in on the{' '}
              <Link to="/login/institution" className="text-[var(--accent)] font-medium hover:underline">
                institutional portal login
              </Link>
              .
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 health-card p-6 sm:p-8 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display font-normal text-xl text-[var(--text)]">
              {t('pilot_form_title')}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {t('pilot_form_sub')}
            </p>
          </div>

          {error && (
            <div
              className="p-3.5 rounded bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] text-xs text-[var(--danger)]"
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="field-label" htmlFor="pilot-org-name">
                {t('pilot_org_label')}
              </label>
              <input
                id="pilot-org-name"
                type="text"
                required
                maxLength={180}
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Lusaka District Health Office"
                className="field-input"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="pilot-org-type">
                {t('pilot_type_label')}
              </label>
              <select
                id="pilot-org-type"
                value={organizationType}
                onChange={(e) => setOrganizationType(e.target.value)}
                className="field-input"
              >
                {ORG_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="pilot-timeline">
                {t('pilot_timeline_label')}
              </label>
              <select
                id="pilot-timeline"
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className="field-input"
              >
                {TIMELINES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label" htmlFor="pilot-contact-name">
                {t('pilot_contact_label')}
              </label>
              <input
                id="pilot-contact-name"
                type="text"
                required
                maxLength={140}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Full name"
                className="field-input"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="pilot-work-email">
                {t('pilot_email_label')}
              </label>
              <input
                id="pilot-work-email"
                type="email"
                required
                maxLength={160}
                value={workEmail}
                onChange={(e) => setWorkEmail(e.target.value)}
                placeholder="name@organization.org"
                className="field-input"
              />
            </div>

            <div>
              <label className="field-label" htmlFor="pilot-phone">
                {t('pilot_phone_label')}
              </label>
              <input
                id="pilot-phone"
                type="tel"
                maxLength={60}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+260 9XX XXX XXX"
                className="field-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="field-label" htmlFor="pilot-province">
                  {t('pilot_province_label')}
                </label>
                <select
                  id="pilot-province"
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  className="field-input"
                >
                  {PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label" htmlFor="pilot-district">
                  {t('pilot_district_label')}
                </label>
                <input
                  id="pilot-district"
                  type="text"
                  maxLength={100}
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Ndola"
                  className="field-input"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <span className="field-label">{t('pilot_focus_label')}</span>
            <div className="grid sm:grid-cols-2 gap-2">
              {FOCUS_OPTIONS.map((area) => {
                const selected = focusAreas.includes(area)
                return (
                  <label
                    key={area}
                    className={`flex items-start gap-2.5 p-2.5 min-h-[44px] rounded border text-xs cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent-hover)] font-medium'
                        : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text-muted)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleFocus(area)}
                      className="accent-[#C9A227] mt-0.5"
                    />
                    <span>{area}</span>
                  </label>
                )
              })}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="pilot-message">
              {t('pilot_message_label')}
            </label>
            <textarea
              id="pilot-message"
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share target clinics, catchment population, diseases of concern, or reporting goals…"
              className="field-input"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full text-sm">
            <Send className="w-4 h-4" />
            <span>{submitting ? t('pilot_submitting') : t('pilot_submit_btn')}</span>
          </button>
        </form>
      </div>
    </div>
  )
}
