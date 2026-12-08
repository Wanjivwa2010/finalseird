import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const ROUTE_SEO = {
  '/': {
    title: 'Sentinel Health – Zambian E-Health & Clinic Finder',
    description:
      'Consult Sentinel AI Doctor, locate 2,843 Zambian clinics and hospitals, verify natural remedies, and manage family health records.',
    index: true,
  },
  '/doctor': {
    title: 'AI Doctor Consultation – Sentinel Health Zambia',
    description:
      'Get structured symptom guidance, red-flag emergency screening, and clinic preparation in English, Bemba, Nyanja, Tonga, or Lozi.',
    index: true,
  },
  '/services': {
    title: 'Health Services, Triage & ORS Guide – Sentinel Health',
    description:
      'Check symptoms with clinical triage, log blood pressure and BMI, mix WHO Oral Rehydration Salts safely, and track medications.',
    index: true,
  },
  '/hospitals': {
    title: '2,843 Zambian Hospitals & Clinics Directory – Sentinel',
    description:
      'Search verified Zambian hospitals, clinics, emergency departments, and district health facilities across all 10 provinces.',
    index: true,
  },
  '/remedies': {
    title: 'Natural Remedies & Medication Safety – Sentinel Health',
    description:
      'Check evidence-based herb and prescription medicine safety interactions for common Zambian natural remedies before use.',
    index: true,
  },
  '/media': {
    title: 'Public Health Media & Resources – Sentinel Health',
    description:
      'Browse preventive health guides, malaria awareness briefings, maternal wellness sheets, and community emergency numbers.',
    index: true,
  },
  '/about': {
    title: 'About Sentinel Health – Mission & Clinical Standards',
    description:
      'Learn how Sentinel Health combines accessible E-Health tools for families with public health readiness across Zambia.',
    index: true,
  },
  '/terms': {
    title: 'Terms of Service & Medical Disclaimer – Sentinel Health',
    description:
      'Review Sentinel Health terms of service, clinical guidance disclaimers, and user privacy commitments.',
    index: true,
  },
  '/signup/staff': {
    title: 'Clinical Staff Registration – Sentinel Health Zambia',
    description:
      'Register as verified Zambian clinical staff to submit hospital updates and support community health directories.',
    index: true,
  },
}

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', 'canonical')
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function SeoHead() {
  const location = useLocation()

  useEffect(() => {
    const pathname = location.pathname === '/' ? '/' : location.pathname.replace(/\/+$/, '')
    const meta = ROUTE_SEO[pathname] || {
      title: 'Sentinel Health – Zambian E-Health & Clinic Finder',
      description:
        'Consult Sentinel AI Doctor, locate 2,843 Zambian clinics and hospitals, verify natural remedies, and manage family health records.',
      index: false,
    }

    const canonicalUrl = `${window.location.origin}${pathname}`
    const imageUrl = `${window.location.origin}/assets/aistudio/hero_health_bg.jpg`

    document.title = meta.title
    upsertCanonical(canonicalUrl)
    upsertMeta('name', 'description', meta.description)
    upsertMeta(
      'name',
      'robots',
      meta.index
        ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        : 'noindex, nofollow'
    )

    upsertMeta('property', 'og:title', meta.title)
    upsertMeta('property', 'og:description', meta.description)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'og:image', imageUrl)

    upsertMeta('name', 'twitter:title', meta.title)
    upsertMeta('name', 'twitter:description', meta.description)
    upsertMeta('name', 'twitter:image', imageUrl)
  }, [location.pathname])

  return null
}
