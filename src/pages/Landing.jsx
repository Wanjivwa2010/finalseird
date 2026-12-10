import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { ResilientImage } from '../components/ResilientImage.jsx'
import { HEALTH_MEDIA_ASSETS } from '../lib/publicHealthMedia.js'
import { RevealBlock } from '../components/MotionPrimitives.jsx'

const CORE_SERVICES = [
  {
    num: '01',
    title: 'Clinical Health Chatbot',
    description:
      'Organize symptoms, classify blood pressure readings, and check malaria warning signs offline with the built-in local guide.',
    to: '/doctor',
    cta: 'Start consultation',
  },
  {
    num: '02',
    title: 'Triage, Vitals & First Aid',
    description:
      'Run structured severity checks, track blood pressure and BMI trends, calculate pediatric ORS, and manage dose reminders.',
    to: '/services',
    cta: 'Open health services',
  },
  {
    num: '03',
    title: 'Zambian Hospitals Directory',
    description:
      'Search 2,843 hospitals, clinics, and partner pharmacies across all 10 provinces offline with 24/7 emergency contacts.',
    to: '/hospitals',
    cta: 'Find a facility',
  },
  {
    num: '04',
    title: 'Natural Remedies Checker',
    description:
      'Verify herbal preparation guidance, pregnancy cautions, and potential interactions with common prescription medicines.',
    to: '/remedies',
    cta: 'Check remedies',
  },
]

export default function Landing() {
  const { user } = useAuth()
  const { t } = useLanguage()

  return (
    <div className="space-y-12 md:space-y-16 pb-16">
      {/* HERO */}
      <section className="relative overflow-hidden bg-[#0B1310] text-white py-16 lg:py-24">
        <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src="/assets/aistudio/hero_health_bg.jpg"
            alt="Healthcare background"
            className="w-full h-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B1310]/95 via-[#0B1310]/80 to-[#0B1310]/45" />
        </div>

        <div className="relative max-w-[1160px] mx-auto px-4 sm:px-6">
          <RevealBlock className="max-w-2xl space-y-6">
            <p className="text-xs font-mono text-emerald-300">
              Zambian E-Health · Offline Clinical Companion
            </p>

            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-white [text-wrap:balance]">
              {t('hero_title')}
            </h1>

            <p className="text-neutral-300 text-base sm:text-lg leading-relaxed max-w-prose font-body">
              {t('hero_subtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/doctor"
                className="btn-primary !bg-emerald-600 hover:!bg-emerald-500 !border-emerald-600 text-sm py-2.5 px-5"
              >
                <span>{t('cta_doctor')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/hospitals"
                className="text-sm font-medium text-neutral-200 hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <span>{t('cta_hospitals')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* QUIET READINESS & EMERGENCY STRIP */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 -mt-6">
        <div className="health-card grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border)]">
          <div className="p-5 sm:p-6 space-y-1">
            <div className="text-xs font-semibold text-[var(--text)]">
              {t('ors_title')}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              {t('ors_note')}
            </p>
          </div>
          <div className="p-5 sm:p-6 space-y-1">
            <div className="text-xs font-semibold text-[var(--danger)]">
              Emergency escalation
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              {t('emergency_banner')}
            </p>
          </div>
        </div>
      </section>

      {/* CORE E-HEALTH SERVICES */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[var(--border)]">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
              Care tools &amp; directories
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Focused workflows for daily care, safe dosing, and local facility navigation.
            </p>
          </div>
          <Link
            to="/profile"
            className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>{user ? 'Open family health vault' : 'Sign in for family records'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {CORE_SERVICES.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              data-interactive="true"
              className="health-card p-6 flex flex-col justify-between gap-5 group"
            >
              <div className="space-y-2">
                <div className="text-xs font-mono text-[var(--text-subtle)]">{item.num}</div>
                <h3 className="font-display font-bold text-lg text-[var(--text)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
                  {item.description}
                </p>
              </div>
              <span className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1.5 group-hover:gap-2 transition-all">
                <span>{item.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* PUBLIC HEALTH MEDIA */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6">
        <div className="health-card p-6 md:p-8 grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5">
            <ResilientImage
              src={HEALTH_MEDIA_ASSETS.outreach.src}
              alt={HEALTH_MEDIA_ASSETS.outreach.alt}
              aspectClass="aspect-video"
              figureLabel="Fig. 1"
              sourceNote={HEALTH_MEDIA_ASSETS.outreach.sourceNote}
            />
          </div>
          <div className="md:col-span-7 space-y-3">
            <p className="text-xs font-mono text-[var(--text-subtle)]">
              IEC posters · Ministry of Health Zambia &amp; ZNPHI
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)]">
              Public health media &amp; educational archives
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
              Browse Bemba, Nyanja, and Tonga health posters and outreach visuals for households and
              district clinics.
            </p>
            <div className="pt-1">
              <Link to="/media" className="btn-secondary text-xs">
                Browse media gallery
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
