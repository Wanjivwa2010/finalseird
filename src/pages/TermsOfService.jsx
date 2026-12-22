import React from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, AlertTriangle, ArrowLeft } from 'lucide-react'

const EFFECTIVE_DATE = 'December 5, 2026'

const SECTIONS = [
  {
    number: '1',
    title: 'Acceptance of Terms',
    paragraphs: [
      'By accessing or using Sentinel (including the E-Health platform, AI Doctor & Local Clinical Chatbot, Zambian Hospitals Directory, Natural Remedies Safety Checker, Personal & Family Profile, and the Sentinel Predict epidemiological sub-portal), you agree to be bound by these Terms of Service.',
      'If you are accessing Sentinel on behalf of a health facility, non-governmental organization, ministry, or research institution, you represent that you are authorized to bind that organization to these terms.',
    ],
  },
  {
    number: '2',
    title: 'Educational Health Guidance & Emergency Disclaimer',
    paragraphs: [
      'Sentinel provides informational and educational health tools, symptom triage guidance, calculators, and natural remedy safety references. Sentinel is not a substitute for an in-person clinical examination, diagnosis, prescription, or treatment by a licensed healthcare professional.',
      'Never disregard or delay seeking professional medical care because of content read in Sentinel. In any medical emergency — including severe chest pain, difficulty breathing, seizures, heavy bleeding, confusion, or high fever in an infant under 3 months — seek immediate care at the nearest hospital or call Zambian emergency services (991, 992, or 112).',
    ],
  },
  {
    number: '3',
    title: 'User Accounts & Personal Health Information',
    paragraphs: [
      'Viewing, entering, or storing personal medical profiles, allergies, chronic conditions, Under-5 EPI immunization schedules, prescription photos, medication reminders, and clinic callback requests requires a signed-in Sentinel account.',
      'To support low-connectivity districts, your medical profile, family vault, and reminders may be cached locally in your browser on the device you sign in with (with optional AES-256-GCM encryption via 310,000-round PBKDF2-SHA256). You are responsible for protecting access to your account credentials and shared devices, and for obtaining appropriate guardian or family consent when recording household or Under-5 child health details.',
      'You may opt out at any time from Profile → Account & Opt Out (/profile?tab=account) to permanently delete your account, Firebase Auth login, cloud Firestore records, and all device-local caches.',
    ],
  },
  {
    number: '4',
    title: 'Facility Directory & Verified Staff Submissions',
    paragraphs: [
      'Clinic listings, coordinates, services, and operating hours are compiled from public datasets and health partner directories across Zambia and may change without notice. Always confirm emergency availability directly with the facility when urgent care is needed.',
      'Submitting updates to verify clinic hours, bed capacity, or 24/7 availability is strictly restricted to registered staff accounts that have been verified as staff and reviewed by a Sentinel administrator. Submitted facility updates remain pending and are not displayed publicly until approved by an administrator. Misrepresenting medical credentials, facility affiliation, or availability is strictly prohibited and will result in immediate revocation of staff privileges.',
    ],
  },
  {
    number: '5',
    title: 'Sentinel Predict (Institutional Outbreak Forecasting)',
    paragraphs: [
      'Access to the adaptive predictive epidemiological model, district hospital-bed demand projections, spatial boundary calibration, outbreak field logging, and Situation Report (SitRep) exports under Sentinel Predict is limited to verified Health Officials, NGOs, Researchers, and Administrators.',
      'Simulation curves and reproduction-number estimates rely on user-supplied parameters and simplified mathematical compartmental assumptions. They are intended solely to support scenario planning and operational preparedness and should not be treated as guaranteed epidemiological forecasts.',
    ],
  },
  {
    number: '6',
    title: 'Natural Remedies Safety Reference',
    paragraphs: [
      'Information regarding traditional or herbal remedies and potential herb-drug interactions is summarized from published pharmacological and public health references for educational awareness. Consult a qualified clinician or pharmacist before combining herbal preparations with prescription medications, especially during pregnancy, breastfeeding, or pediatric care.',
    ],
  },
  {
    number: '7',
    title: 'Acceptable Use & Account Suspension',
    paragraphs: [
      'You agree not to attempt unauthorized access to other users’ records, bypass role or administrator approval controls, submit false emergency callbacks or fabricated outbreak incident logs, scrape or overload platform endpoints, or use Sentinel in violation of applicable laws.',
      'Administrators reserve the right to suspend or revoke staff verification, predictive role access, or account access where misuse or security risk is detected.',
    ],
  },
  {
    number: '8',
    title: 'Service Availability, Updates & Contact',
    paragraphs: [
      'We may update Sentinel features, supported offline datasets, or these Terms of Service as public health guidance and platform capabilities evolve. Continued use of Sentinel after updated terms are posted constitutes acceptance of the revised terms.',
      'For questions regarding account verification, institutional access, or these Terms of Service, please contact the Sentinel Support Desk.',
    ],
  },
]

export default function TermsOfService() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="space-y-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sentinel</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent)]">
          <ShieldCheck className="w-4 h-4" />
          <span>Legal &amp; Clinical Use Notice</span>
        </div>

        <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)]">
          Terms of Service
        </h1>
        <p className="text-xs font-mono text-[var(--text-subtle)]">
          Effective date: {EFFECTIVE_DATE} · Operated by Siwale Wanjivwa
        </p>
      </div>

      <div className="rounded-md bg-[var(--danger-soft)] border border-[rgba(185,28,28,0.2)] p-4 flex items-start gap-3 text-xs sm:text-sm text-[var(--danger)] leading-relaxed">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
        <div>
          <strong>Medical Emergency Notice:</strong> Sentinel is an educational and care-navigation
          platform, not an emergency medical provider. Call <strong>991</strong>,{' '}
          <strong>992</strong>, or <strong>112</strong> or go to the nearest hospital immediately in
          a life-threatening emergency.
        </div>
      </div>

      <div className="health-card divide-y divide-[var(--border)]">
        {SECTIONS.map((sec) => (
          <section key={sec.number} className="p-6 space-y-2.5">
            <h2 className="font-display font-normal text-lg text-[var(--text)]">
              {sec.number}. {sec.title}
            </h2>
            {sec.paragraphs.map((p, idx) => (
              <p key={idx} className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[var(--text-muted)]">
        <span>Need help with verification or account terms?</span>
        <div className="flex gap-2">
          <Link to="/support" className="btn-secondary !min-h-[38px] text-xs">
            Support Desk
          </Link>
          <Link to="/signup" className="btn-primary !min-h-[38px] text-xs">
            Create account
          </Link>
        </div>
      </div>
    </div>
  )
}
