import React from 'react'
import { Link } from 'react-router-dom'
import {
  Stethoscope,
  Building2,
  Leaf,
  HeartPulse,
  ShieldCheck,
  Lock,
  ArrowRight,
  Activity,
  Users,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { useLanguage } from '../lib/i18n.jsx'
import { ResilientImage } from '../components/ResilientImage.jsx'
import { HEALTH_MEDIA_ASSETS } from '../lib/publicHealthMedia.js'
import { RevealBlock, SpotlightTiltCard, StaggerGrid, StaggerItem } from '../components/MotionPrimitives.jsx'

export default function Landing() {
  const { user } = useAuth()
  const { lang, setLang, t, languages } = useLanguage()

  return (
    <div className="space-y-4">
      {/* HEALTH-RELATED BACKGROUND HERO BANNER */}
      <section className="relative overflow-hidden bg-slate-950 text-white py-16 lg:py-24">
        {/* Background photo provided by user */}
        <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src="/assets/aistudio/hero_health_bg.jpg"
            alt="Healthcare background"
            className="w-full h-full object-cover object-center sm:object-right opacity-85"
          />
          {/* Subtle contrast gradient: readable on the left, clear image view on the right */}
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/65 to-neutral-950/35" />
          <div className="absolute inset-0 bg-emerald-950/20 mix-blend-multiply" />
        </div>

        <div className="relative max-w-[1160px] mx-auto px-4 sm:px-6 grid md:grid-cols-12 gap-8 items-center">
          <RevealBlock className="md:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-xs font-mono">
              <Activity className="w-3.5 h-3.5" /> Zambian National E-Health &amp; SEIRD Sentinel
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.1] text-white">
              {t('hero_title')}
            </h1>

            <p className="text-neutral-300 text-base sm:text-lg leading-relaxed max-w-prose font-body">
              {t('hero_subtitle')}
            </p>

            {/* Language Quick Switcher */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-medium text-neutral-400 mr-1">Language:</span>
              {languages.map((l) => {
                const active = lang === l.code
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:bg-neutral-800 hover:text-white'
                    }`}
                  >
                    {l.native}
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap gap-3.5 pt-3">
              <Link to="/doctor" className="btn-primary !bg-emerald-600 hover:!bg-emerald-500 text-sm py-3 px-6">
                <Stethoscope className="w-4 h-4" />
                <span>{t('cta_doctor')}</span>
              </Link>
              <Link to="/hospitals" className="btn-secondary text-sm py-3 px-6 !bg-neutral-900 !text-white !border-neutral-700 hover:!bg-neutral-800">
                <Building2 className="w-4 h-4 text-emerald-400" />
                <span>{t('cta_hospitals')}</span>
              </Link>
            </div>
          </RevealBlock>

          {/* Right Hero Hook: Clinical Readiness & Hydration Guidance */}
          <RevealBlock delay={0.08} className="md:col-span-5">
            <div className="bg-neutral-900/90 border border-neutral-800 backdrop-blur-md rounded-2xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="font-display font-bold text-sm text-white">
                    National Clinical Readiness
                  </span>
                </div>
                <span className="text-xs font-mono text-emerald-400">
                  E-Health Care
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-neutral-950 border border-neutral-800 space-y-1.5">
                  <div className="text-xs font-semibold text-white">
                    {t('ors_title')}
                  </div>
                  <p className="text-xs text-neutral-300 leading-relaxed">
                    {t('ors_note')}
                  </p>
                </div>
                {!user && (
                  <div className="p-3.5 rounded-xl bg-neutral-800/60 flex items-center justify-between gap-3">
                    <div className="text-xs text-neutral-300">
                      Sign in to save personal medical history, family records &amp; reminders.
                    </div>
                    <Link to="/login" className="btn-secondary !min-h-[36px] !px-3 text-xs shrink-0 !bg-neutral-900 !text-white !border-neutral-700">
                      Log in
                    </Link>
                  </div>
                )}
              </div>

              <div className="p-3 rounded-xl bg-red-950/60 border border-red-900/50 text-xs text-red-300 leading-relaxed">
                {t('emergency_banner')}
              </div>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* HEALTH VISUAL BANNER CAROUSEL / PHOTO STRIP */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 py-6">
        <RevealBlock className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="health-card overflow-hidden group">
            <div className="aspect-[4/3] bg-neutral-200 overflow-hidden relative">
              <img
                src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=800"
                alt="Clinic consultation"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                <span className="text-xs font-medium text-white">Rural Clinic Triage</span>
              </div>
            </div>
          </div>

          <div className="health-card overflow-hidden group">
            <div className="aspect-[4/3] bg-neutral-200 overflow-hidden relative">
              <img
                src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=800"
                alt="Vaccination campaign"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                <span className="text-xs font-medium text-white">Under-5 Immunization</span>
              </div>
            </div>
          </div>

          <div className="health-card overflow-hidden group">
            <div className="aspect-[4/3] bg-neutral-200 overflow-hidden relative">
              <img
                src="https://images.unsplash.com/photo-1532938911079-1b06ac7ceec7?auto=format&fit=crop&q=80&w=800"
                alt="Medical laboratory"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                <span className="text-xs font-medium text-white">Diagnostic &amp; Vitals</span>
              </div>
            </div>
          </div>

          <div className="health-card overflow-hidden group">
            <div className="aspect-[4/3] bg-neutral-200 overflow-hidden relative">
              <img
                src="https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=800"
                alt="Healthcare team"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-3">
                <span className="text-xs font-medium text-white">Zambian Health Teams</span>
              </div>
            </div>
          </div>
        </RevealBlock>
      </section>

      {/* FOCAL POINT 2: SINGLE CLEAR DIRECTORY OF E-HEALTH SERVICES */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-6">
        <RevealBlock className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)]">
            Where would you like to start?
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-prose">
            Each section has a dedicated purpose so you can quickly find care, manage your account records, or look up local facilities.
          </p>
        </RevealBlock>

        <StaggerGrid className="grid sm:grid-cols-2 gap-5">
          <StaggerItem>
            <SpotlightTiltCard className="health-card p-6 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-[var(--accent)]" />
                  <h3 className="font-display font-bold text-lg text-[var(--text)]">
                    AI Doctor &amp; Local Chatbot
                  </h3>
                </div>
                <p className="text-sm text-[var(--text-muted)] max-w-prose">
                  Check symptoms, blood pressure readings, malaria risk, or urgent warning signs. Automatically works offline with the built-in clinical engine.
                </p>
              </div>
              <Link to="/doctor" className="btn-primary w-fit text-xs">
                <span>Start consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </SpotlightTiltCard>
          </StaggerItem>

          <StaggerItem>
            <SpotlightTiltCard className="health-card p-6 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-5 h-5 text-[var(--accent)]" />
                  <h3 className="font-display font-bold text-lg text-[var(--text)]">
                    Triage, Vitals &amp; First Aid
                  </h3>
                </div>
                <p className="text-sm text-[var(--text-muted)] max-w-prose">
                  Interactive symptom severity triage, BMI &amp; BP calculators, ORS mixing guide, maternal warning checklists, and dose reminders (signed-in).
                </p>
              </div>
              <Link to="/services" className="btn-secondary w-fit text-xs">
                <span>Open health services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </SpotlightTiltCard>
          </StaggerItem>

          <StaggerItem>
            <SpotlightTiltCard className="health-card p-6 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-[var(--accent)]" />
                    <h3 className="font-display font-bold text-lg text-[var(--text)]">
                      Personal &amp; Family Profile
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-subtle)]">Account required</span>
                </div>
                <p className="text-sm text-[var(--text-muted)] max-w-prose">
                  Securely store allergies, chronic conditions, Under-5 EPI immunizations, and offline prescription photos for you and your family.
                </p>
              </div>
              <Link to="/profile" className="btn-secondary w-fit text-xs">
                <span>{user ? 'Open my profile' : 'Sign in to open profile'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </SpotlightTiltCard>
          </StaggerItem>

          <StaggerItem>
            <SpotlightTiltCard className="health-card p-6 flex flex-col justify-between gap-4 h-full">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-[var(--accent)]" />
                  <h3 className="font-display font-bold text-lg text-[var(--text)]">
                    Zambian Hospitals &amp; Clinics
                  </h3>
                </div>
                <p className="text-sm text-[var(--text-muted)] max-w-prose">
                  Search 2,843 hospitals, health centers, and partner pharmacies across all 10 provinces offline. Verified staff updates require admin approval.
                </p>
              </div>
              <Link to="/hospitals" className="btn-secondary w-fit text-xs">
                <span>Find a facility</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </SpotlightTiltCard>
          </StaggerItem>
        </StaggerGrid>

        {/* Natural Remedies Full-Width Row */}
        <RevealBlock>
          <Link
            to="/remedies"
            className="health-card p-5 flex items-center justify-between gap-4"
            data-interactive="true"
          >
            <div className="flex items-center gap-3.5">
              <Leaf className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <div>
                <div className="font-display font-semibold text-base text-[var(--text)]">
                  Natural Remedies Safety Checker
                </div>
                <div className="text-xs text-[var(--text-muted)]">
                  Check herbal dosing, pregnancy cautions, and interactions with prescription medicines offline
                </div>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-[var(--text-subtle)] shrink-0" />
          </Link>
        </RevealBlock>
      </section>

      {/* FOCAL POINT 3: PUBLIC HEALTH MEDIA & IEC ARCHIVES */}
      <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-12 md:pb-16">
        <RevealBlock className="health-card p-6 md:p-8 grid md:grid-cols-12 gap-6 items-center bg-gradient-to-br from-[var(--surface)] to-[var(--surface-muted)]">
          <div className="md:col-span-6">
            <ResilientImage
              src={HEALTH_MEDIA_ASSETS.outreach.src}
              alt={HEALTH_MEDIA_ASSETS.outreach.alt}
              aspectClass="aspect-video"
              figureLabel="Fig. 1"
              sourceNote={HEALTH_MEDIA_ASSETS.outreach.sourceNote}
            />
          </div>
          <div className="md:col-span-6 space-y-3">
            <span className="text-xs font-mono text-[var(--text-subtle)]">
              IEC posters &amp; health archives
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)]">
              Public health media &amp; educational resources
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
              Explore Bemba, Nyanja, and Tonga IEC posters and clinic visuals curated from the
              Ministry of Health Zambia, ZNPHI, The Compass for SBC, and District Health Offices.
            </p>
            <div className="pt-1">
              <Link to="/media" className="btn-secondary text-xs">
                Browse media gallery
              </Link>
            </div>
          </div>
        </RevealBlock>
      </section>
    </div>
  )
}
