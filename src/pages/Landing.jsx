import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useLanguage } from '../lib/i18n.jsx'
import { ResilientImage } from '../components/ResilientImage.jsx'
import { HEALTH_MEDIA_ASSETS } from '../lib/publicHealthMedia.js'
import { RevealBlock } from '../components/MotionPrimitives.jsx'
import heroEditorialImg from '../assets/images/sentinel_editorial_hero_1797912575273.jpg'

export default function Landing() {
  const { t } = useLanguage()

  const services = [
    { num: '01', title: t('svc_01_title'), to: '/doctor' },
    { num: '02', title: t('svc_02_title'), to: '/services' },
    { num: '03', title: t('svc_03_title'), to: '/hospitals' },
    { num: '04', title: t('svc_04_title'), to: '/remedies' },
    { num: '05', title: 'Outbreak Alerts & Health Articles', to: '/bulletins' },
  ]

  return (
    <div className="bg-[var(--bg)] text-[var(--text)]">
      {/* FULL-BLEED EDITORIAL HERO */}
      <section className="relative overflow-hidden border-b border-[var(--border)] min-h-[min(860px,100svh)] flex items-center">
        <img
          src={heroEditorialImg}
          alt="Sunlit architectural clinic courtyard in Zambia with a physician in a linen coat"
          className="absolute inset-0 w-full h-full object-cover object-[72%_70%] sm:object-[64%_68%] lg:object-[50%_62%]"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#EDE6DB]/90 via-[#EDE6DB]/60 to-[#EDE6DB]/10 dark:from-[#132319]/95 dark:via-[#132319]/70 dark:to-[#132319]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-32 pointer-events-none bg-gradient-to-b from-[#EDE6DB]/75 via-[#EDE6DB]/30 to-transparent dark:from-[#132319]/80 dark:via-[#132319]/40 dark:to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-24 pointer-events-none bg-gradient-to-t from-[#EDE6DB]/50 to-transparent dark:from-[#132319]/50 dark:to-transparent"
        />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-16 pt-28 pb-16 lg:pt-32 lg:pb-24">
          <RevealBlock className="max-w-2xl space-y-8">
            <h1 className="font-display font-normal uppercase text-[var(--text)] text-[clamp(3.4rem,8.4vw,8rem)] leading-[0.88] tracking-[-0.03em] select-none">
              Sentinel
            </h1>

            <p className="font-display text-lg sm:text-xl leading-[1.45] text-[var(--text)] max-w-[32ch]">
              Clinical clarity. Verified clinics. Calm, accessible care across Zambia.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Link
                to="/doctor"
                className="btn-editorial !bg-[#EDE6DB]/50 dark:!bg-[#132319]/50 backdrop-blur-[2px] !border-[#1F3D2B]/40 dark:!border-[#EDE6DB]/40 hover:!bg-[#1F3D2B] hover:!text-[#EDE6DB] hover:!border-[#1F3D2B] dark:hover:!bg-[#C9A227] dark:hover:!text-[#132319] dark:hover:!border-[#C9A227]"
              >
                <span>Explore Care</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/hospitals"
                className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--text)] hover:text-[var(--accent-text)] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>{t('cta_hospitals')}</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* MINIMAL CARE INDEX */}
      <section className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 py-20 md:py-28">
        <div className="border-t border-[var(--border)]">
          {services.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group flex items-center justify-between gap-6 py-7 md:py-9 border-b border-[var(--border)] transition-colors"
            >
              <div className="flex items-baseline gap-6 sm:gap-10 min-w-0">
                <span className="text-xs font-mono text-[var(--accent-text)] tabular-nums shrink-0">
                  {item.num}
                </span>
                <h2 className="font-display text-xl sm:text-3xl md:text-4xl font-normal tracking-tight text-[var(--text)] group-hover:text-[var(--accent-text)] transition-colors [text-wrap:balance]">
                  {item.title}
                </h2>
              </div>
              <ArrowRight
                className="w-5 h-5 text-[var(--text-subtle)] group-hover:text-[var(--accent-text)] group-hover:translate-x-1 transition-all shrink-0"
                strokeWidth={1.25}
              />
            </Link>
          ))}
        </div>
      </section>

      {/* QUIET EDITORIAL FEATURE — INSTITUTIONS & MEDIA */}
      <section className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 pb-20 md:pb-28">
        <div className="grid md:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="md:col-span-6">
            <ResilientImage
              src={HEALTH_MEDIA_ASSETS.outreach.src}
              alt={HEALTH_MEDIA_ASSETS.outreach.alt}
              aspectClass="aspect-[4/3]"
            />
          </div>
          <div className="md:col-span-6 space-y-6">
            <h2 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--text)] [text-wrap:balance]">
              Public health &amp; institutional modeling
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed max-w-[42ch]">
              Access district outbreak forecasting tools and Zambian outreach archives.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-6">
              <Link to="/institutions" className="btn-editorial">
                <span>Institutions</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </Link>
              <Link
                to="/media"
                className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--text)] hover:text-[var(--accent-text)] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Media gallery</span>
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SINGLE-LINE EMERGENCY NOTICE */}
      <div className="border-t border-[var(--border)]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-16 py-6 text-center">
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            <span className="font-medium uppercase tracking-[0.08em] text-[var(--danger)] mr-2">
              Emergency
            </span>
            Call 991 / 992 / 112 or visit the nearest hospital immediately.
          </p>
        </div>
      </div>
    </div>
  )
}
