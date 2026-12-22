import React from 'react'
import { Link } from 'react-router-dom'
import { Activity, Stethoscope, Building2, Leaf, LifeBuoy, Camera } from 'lucide-react'
import { ResilientImage } from '../components/ResilientImage.jsx'
import { HEALTH_MEDIA_ASSETS } from '../lib/publicHealthMedia.js'
import { RevealBlock, StaggerGrid, StaggerItem } from '../components/MotionPrimitives.jsx'

const PRINCIPLES = [
  {
    icon: Stethoscope,
    title: 'Everyday E-Health care for individuals',
    body: 'Individuals can consult the AI Doctor, run symptom urgency triage, log blood pressure and BMI readings, and review maternal, child hydration, and emergency first-aid guidance.',
  },
  {
    icon: Building2,
    title: 'Hospital & clinic connectivity',
    body: 'Verified regional and teaching hospital directories surface 24/7 emergency phone lines, departments, hours, and OpenStreetMap coordinates in one place.',
  },
  {
    icon: Leaf,
    title: 'Natural remedies & interaction screening',
    body: 'Individuals can cross-check herbal and home remedies against clinical evidence levels, contraindications, and prescription medication interactions.',
  },
  {
    icon: Activity,
    title: 'Adaptive predictive outbreak modeling',
    body: 'Our adaptive and predictive epidemiological model and spatial crowding calculators help Health Officials, NGOs, and Researchers estimate hospital bed demand and plan district response.',
  },
]

export default function AboutUs() {
  return (
    <div className="space-y-6 pb-16">
      {/* Hero Header with Background Banner */}
      <div className="relative overflow-hidden bg-slate-950 text-white py-14">
        <div className="absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src="/assets/aistudio/hero_health_bg.jpg"
            alt="Healthcare background"
            className="w-full h-full object-cover object-center sm:object-right opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-neutral-950/90 via-neutral-950/70 to-neutral-950/40" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-white leading-tight [text-wrap:balance]">
            E-Health access for communities and outbreak intelligence for health teams.
          </h1>
          <p className="text-neutral-200 text-sm sm:text-base leading-relaxed max-w-prose">
            Sentinel pairs practical everyday personal health tools with an adaptive and predictive epidemiological model for authorized public health personnel.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <RevealBlock className="grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--text)]">
              Built for Zambia&apos;s healthcare ecosystem
            </h2>
            <p className="text-[var(--text-muted)] text-sm leading-relaxed max-w-prose">
              Designed with offline PWA support, local language support (Bemba, Nyanja, Tonga, Lozi), and 2,843 cached Zambian healthcare facilities, Sentinel ensures critical medical guidance is always within reach.
            </p>
          </div>
          <div className="md:col-span-5">
            <ResilientImage
              src={HEALTH_MEDIA_ASSETS.laboratory.src}
              alt={HEALTH_MEDIA_ASSETS.laboratory.alt}
              aspectClass="aspect-[4/3]"
              figureLabel={HEALTH_MEDIA_ASSETS.laboratory.figureNumber}
              caption={HEALTH_MEDIA_ASSETS.laboratory.caption}
              sourceNote={HEALTH_MEDIA_ASSETS.laboratory.sourceNote}
            />
          </div>
        </RevealBlock>

        <RevealBlock>
          <div className="health-card divide-y divide-[var(--border)] overflow-hidden">
            {PRINCIPLES.map((p) => (
              <div key={p.title} className="p-6 flex items-start gap-4">
                <p.icon className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                <div>
                  <h3 className="font-display font-normal text-base text-[var(--text)] mb-1">
                    {p.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
        </RevealBlock>

        <RevealBlock className="health-card p-6 space-y-3">
          <h2 className="font-display font-normal text-lg text-[var(--text)]">Author</h2>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-prose">
            Sentinel is developed and maintained by <strong>Siwale Wanjivwa</strong>. Built originally
            as an applied mathematical epidemiology project, it has grown into an integrated E-Health
            and public health intelligence platform.
          </p>
          <div className="pt-2 flex flex-wrap gap-2.5">
            <Link to="/support" className="btn-secondary text-xs">
              <LifeBuoy className="w-4 h-4" />
              <span>Contact support</span>
            </Link>
            <Link to="/media" className="btn-secondary text-xs">
              <Camera className="w-4 h-4 text-[var(--accent)]" />
              <span>Media gallery &amp; IEC sources</span>
            </Link>
            <Link to="/pilot" className="btn-primary text-xs">
              <span>Request NGO / Health Office Pilot</span>
            </Link>
          </div>
        </RevealBlock>
      </div>
    </div>
  )
}
