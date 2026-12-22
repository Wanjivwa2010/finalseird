export const DEFAULT_PUBLIC_ORIGIN = 'https://sentihealth.seird.workers.dev'
export const SITE_NAME = 'Sentinel Health'
export const SITE_ALTERNATE_NAMES = ['Sentinel', 'Sentinel Zambia']

export const OG_IMAGES = {
  outreach: {
    path: '/assets/og/sentinel-zambia-outreach.jpg',
    width: '1376',
    height: '768',
    type: 'image/jpeg',
    alt: 'Zambian community immunization and primary healthcare clinic outreach team',
  },
  consultation: {
    path: '/assets/og/sentinel-clinical-consultation.jpg',
    width: '1200',
    height: '896',
    type: 'image/jpeg',
    alt: 'Doctor consulting an adult patient with blood pressure monitoring in Zambia',
  },
  hospital: {
    path: '/assets/og/sentinel-zambia-hospital.jpg',
    width: '1200',
    height: '896',
    type: 'image/jpeg',
    alt: 'District hospital and community clinic courtyard in Zambia',
  },
  preparedness: {
    path: '/assets/og/sentinel-disease-preparedness.jpg',
    width: '1200',
    height: '896',
    type: 'image/jpeg',
    alt: 'Public health disease preparedness laboratory and outbreak surveillance team in Zambia',
  },
  remedies: {
    path: '/assets/og/sentinel-remedies-safety.jpg',
    width: '1200',
    height: '896',
    type: 'image/jpeg',
    alt: 'Moringa, ginger, and hibiscus botanical safety assessment alongside clinical pharmacology',
  },
}

export const SITELINK_SECTIONS = [
  {
    path: '/doctor',
    name: 'AI Doctor Consultation',
    description:
      'Consult the Sentinel clinical chatbot for structured symptom guidance, red-flag screening, and clinic prep in 5 Zambian languages.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/hospitals',
    name: 'Zambian Hospitals Directory',
    description:
      'Search 2,843 verified Zambian clinics, district hospitals, pharmacies, and 24/7 emergency departments across all 10 provinces.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/bulletins',
    name: 'Outbreak Alerts & Health Articles',
    description:
      'Read verified public health outbreak announcements and preventive clinical guidance from Zambian institutions and hospitals.',
    priority: '0.9',
    changefreq: 'daily',
  },
  {
    path: '/services',
    name: 'Health Services & Triage',
    description:
      'Run clinical triage checks, log blood pressure and BMI, mix WHO Oral Rehydration Salts safely, and manage medications.',
    priority: '0.9',
    changefreq: 'weekly',
  },
  {
    path: '/remedies',
    name: 'Natural Remedies Safety',
    description:
      'Check evidence-based herb safety notes and prescription drug interactions for common Zambian natural remedies before use.',
    priority: '0.8',
    changefreq: 'weekly',
  },
  {
    path: '/institutions',
    name: 'Institutions & Outbreak Model',
    description:
      'Explore Sentinel adaptive SEIRD outbreak forecasting, district risk mapping, and pilot onboarding for health offices and NGOs.',
    priority: '0.8',
    changefreq: 'weekly',
  },
]

export const ROUTE_SEO = {
  '/': {
    name: 'Home',
    title: 'Sentinel Health – Zambia E-Health, Clinics & Alerts',
    description:
      'Consult Sentinel AI Doctor, find 2,843 Zambian hospitals, read outbreak alerts, check natural remedies, and carry an offline clinic QR card.',
    keywords:
      'Sentinel Health Zambia, Zambian hospitals directory, AI Doctor Lusaka, cholera malaria alerts Zambia, natural remedies safety, clinic QR card',
    imageKey: 'outreach',
    ogType: 'website',
    schemaType: 'MedicalWebPage',
    index: true,
    priority: '1.0',
    changefreq: 'weekly',
  },
  '/doctor': {
    name: 'AI Doctor',
    title: 'AI Doctor Consultation Zambia – Sentinel Health',
    description:
      'Get structured symptom guidance, emergency red-flag screening, and clinic prep in English, Bemba, Nyanja, Tonga, or Lozi anywhere in Zambia.',
    keywords:
      'AI Doctor Zambia, symptom checker Lusaka, Bemba health assistant, Nyanja clinical triage, Tonga Lozi medical guide',
    imageKey: 'consultation',
    ogType: 'website',
    schemaType: 'MedicalWebPage',
    index: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  '/hospitals': {
    name: 'Hospitals Directory',
    title: '2,843 Zambian Hospitals & Clinics – Sentinel Health',
    description:
      'Locate verified clinics, UTH referral hospitals, 24/7 emergency departments, and district facilities across Lusaka, Copperbelt, and all 10 provinces.',
    keywords:
      'Zambia hospitals directory, clinics in Lusaka, Kitwe hospitals, Ndola clinics, Livingstone hospital, 24/7 emergency clinics Zambia',
    imageKey: 'hospital',
    ogType: 'website',
    schemaType: 'CollectionPage',
    index: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  '/bulletins': {
    name: 'Outbreak Alerts & Articles',
    title: 'Zambia Outbreak Alerts & Articles – Sentinel Health',
    description:
      'Read verified disease outbreak advisories and preventive health articles published by Zambian provincial health offices, hospitals, and NGOs.',
    keywords:
      'Zambia cholera outbreak alert, ZNPHI public health advisory, Ministry of Health Zambia alerts, Lusaka malaria guidance',
    imageKey: 'preparedness',
    ogType: 'website',
    schemaType: 'CollectionPage',
    index: true,
    priority: '0.9',
    changefreq: 'daily',
  },
  '/services': {
    name: 'Health Services & Triage',
    title: 'Clinical Triage, Vitals & ORS Guide – Sentinel Health',
    description:
      'Check urgent symptoms, log blood pressure and BMI readings, mix WHO Oral Rehydration Salts accurately, and track daily medicines offline.',
    keywords:
      'WHO ORS mixing guide Zambia, clinical triage tool, blood pressure tracker Zambia, Under-5 EPI immunization tracker',
    imageKey: 'consultation',
    ogType: 'website',
    schemaType: 'MedicalWebPage',
    index: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  '/remedies': {
    name: 'Natural Remedies Safety',
    title: 'Herbal & Drug Safety Checker Zambia – Sentinel Health',
    description:
      'Verify evidence-based herb safety and prescription drug interactions for moringa, ginger, garlic, neem, and hibiscus before household use.',
    keywords:
      'Zambia herbal medicine safety, moringa drug interactions, ginger blood pressure precaution, traditional remedies Zambia clinic safety',
    imageKey: 'remedies',
    ogType: 'website',
    schemaType: 'MedicalWebPage',
    index: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  '/institutions': {
    name: 'Institutions & SEIRD Model',
    title: 'Zambia Outbreak SEIRD Modeling – Sentinel Health',
    description:
      'Explore Sentinel adaptive five-compartment SEIRD forecasting, spatial district maps, and institutional onboarding for health offices and NGOs.',
    keywords:
      'SEIRD outbreak forecasting Zambia, district health surveillance NGO, provincial epidemiology tool Lusaka',
    imageKey: 'preparedness',
    ogType: 'website',
    schemaType: 'WebPage',
    index: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  '/media': {
    name: 'Public Health Media',
    title: 'Zambia Public Health Media & Guides – Sentinel Health',
    description:
      'Browse Zambian preventive health sheets, malaria outreach materials, Child Health Week guides, and national emergency contact numbers 991/992.',
    keywords:
      'Zambia IEC health posters, Child Health Week resources, MoH Zambia outreach gallery, emergency ambulance Zambia 991 992',
    imageKey: 'outreach',
    ogType: 'website',
    schemaType: 'CollectionPage',
    index: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
  '/pilot': {
    name: 'NGO & Clinic Pilot',
    title: 'NGO & District Health Pilot Zambia – Sentinel Health',
    description:
      'Request a guided Sentinel rollout for Zambian NGOs, district health offices, and hospitals with offline clinic routing and outbreak modeling.',
    keywords:
      'NGO health tech Zambia, district health office software pilot, clinic deployment Lusaka',
    imageKey: 'hospital',
    ogType: 'website',
    schemaType: 'WebPage',
    index: true,
    priority: '0.7',
    changefreq: 'monthly',
  },
  '/about': {
    name: 'About Sentinel',
    title: 'About Sentinel Health Zambia – Mission & Standards',
    description:
      'Learn how Sentinel combines calm offline-ready E-Health care for Zambian households with verified hospital directories and outbreak readiness.',
    keywords:
      'About Sentinel Health Zambia, Zambian e-health mission, clinical privacy standards Zambia',
    imageKey: 'outreach',
    ogType: 'website',
    schemaType: 'AboutPage',
    index: true,
    priority: '0.7',
    changefreq: 'monthly',
  },
  '/subscribe': {
    name: 'Membership Plans',
    title: 'Plans & Pro Access in ZMW – Sentinel Health Zambia',
    description:
      'Compare free household E-Health care with Individual Plus, Pro Researcher, and District or NGO forecasting memberships billed cleanly in ZMW.',
    keywords:
      'Sentinel Health pricing ZMW, Zambian e-health membership, Mobile Money MTN Airtel health subscription',
    imageKey: 'hospital',
    ogType: 'website',
    schemaType: 'WebPage',
    index: true,
    priority: '0.6',
    changefreq: 'monthly',
  },
  '/signup/staff': {
    name: 'Staff Registration',
    title: 'Clinical Staff Verification Zambia – Sentinel Health',
    description:
      'Register as verified Zambian medical staff to keep clinic hours accurate and publish trusted community health advisories across provinces.',
    keywords:
      'HPCZ clinical staff verification Zambia, Zambia hospital profile admin, medical staff portal Sentinel',
    imageKey: 'consultation',
    ogType: 'website',
    schemaType: 'WebPage',
    index: true,
    priority: '0.5',
    changefreq: 'monthly',
  },
  '/terms': {
    name: 'Terms of Service',
    title: 'Terms & Medical Disclaimer – Sentinel Health Zambia',
    description:
      'Review Sentinel Health Zambia terms of service, clinical education boundaries, emergency guidance disclaimers, and household privacy rights.',
    keywords:
      'Sentinel Health terms of service, Zambia e-health medical disclaimer, patient data privacy policy',
    imageKey: 'outreach',
    ogType: 'website',
    schemaType: 'WebPage',
    index: true,
    priority: '0.3',
    changefreq: 'yearly',
  },
  '/visit-card': {
    name: 'Clinic Visit QR Card',
    title: 'Clinic Visit QR Card – Sentinel Health Zambia',
    description:
      'Private clinic intake summary card with automatic online webpage or offline plain-text QR fallback for Zambian emergency departments.',
    keywords: 'Sentinel clinic visit QR card, offline emergency health card Zambia',
    imageKey: 'hospital',
    ogType: 'website',
    schemaType: 'WebPage',
    index: false,
  },
}

export function normalizeSeoPathname(pathname = '/') {
  const raw = String(pathname || '/').split('?')[0].split('#')[0].trim()
  if (!raw || raw === '/') return '/'
  const cleaned = raw.startsWith('/') ? raw : `/${raw}`
  return cleaned.replace(/\/+$/, '') || '/'
}

export function sanitizeOrigin(origin) {
  const raw = String(origin || '').trim().replace(/\/+$/, '')
  if (!raw) return DEFAULT_PUBLIC_ORIGIN
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin
    }
  } catch {
    // fallback below
  }
  return DEFAULT_PUBLIC_ORIGIN
}

export function getRouteSeo(pathname = '/') {
  const normalized = normalizeSeoPathname(pathname)
  const matched = ROUTE_SEO[normalized]
  if (matched) {
    const image = OG_IMAGES[matched.imageKey] || OG_IMAGES.outreach
    return {
      pathname: normalized,
      ...matched,
      image,
    }
  }
  return {
    pathname: normalized,
    name: 'Sentinel Health',
    title: ROUTE_SEO['/'].title,
    description: ROUTE_SEO['/'].description,
    keywords: ROUTE_SEO['/'].keywords,
    ogType: 'website',
    schemaType: 'WebPage',
    image: OG_IMAGES.outreach,
    index: false,
  }
}

export function buildStructuredDataGraph(pathname = '/', origin = DEFAULT_PUBLIC_ORIGIN) {
  const safeOrigin = sanitizeOrigin(origin)
  const route = getRouteSeo(pathname)
  const pageUrl = route.pathname === '/' ? `${safeOrigin}/` : `${safeOrigin}${route.pathname}`
  const pageImageUrl = `${safeOrigin}${route.image.path}`

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: SITE_NAME,
      item: `${safeOrigin}/`,
    },
  ]

  if (route.pathname !== '/') {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: route.name,
      item: pageUrl,
    })
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${safeOrigin}/#website`,
        url: `${safeOrigin}/`,
        name: SITE_NAME,
        alternateName: SITE_ALTERNATE_NAMES,
        inLanguage: 'en-ZM',
        publisher: {
          '@id': `${safeOrigin}/#organization`,
        },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${safeOrigin}/hospitals?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Organization',
        '@id': `${safeOrigin}/#organization`,
        name: SITE_NAME,
        url: `${safeOrigin}/`,
        logo: {
          '@type': 'ImageObject',
          url: `${safeOrigin}/pwa-512x512.png`,
          width: 512,
          height: 512,
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Lusaka',
          addressCountry: 'ZM',
        },
        areaServed: {
          '@type': 'Country',
          name: 'Zambia',
        },
      },
      {
        '@type': 'WebApplication',
        '@id': `${safeOrigin}/#webapp`,
        name: SITE_NAME,
        url: `${safeOrigin}/`,
        applicationCategory: 'HealthApplication',
        operatingSystem: 'All',
        description: ROUTE_SEO['/'].description,
        inLanguage: ['en-ZM', 'bem', 'nya', 'toi', 'loz'],
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'ZMW',
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${safeOrigin}/#sitelinks`,
        name: 'Sentinel Health Key Sections',
        itemListElement: SITELINK_SECTIONS.map((sec, idx) => ({
          '@type': 'SiteNavigationElement',
          position: idx + 1,
          name: sec.name,
          description: sec.description,
          url: `${safeOrigin}${sec.path}`,
        })),
      },
      {
        '@type': route.schemaType || 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: route.title,
        description: route.description,
        inLanguage: 'en-ZM',
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: pageImageUrl,
          width: Number(route.image.width),
          height: Number(route.image.height),
        },
        isPartOf: {
          '@id': `${safeOrigin}/#website`,
        },
        breadcrumb: {
          '@id': `${pageUrl}#breadcrumb`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  }
}

function escapeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtmlText(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function serializeJsonLdSafely(graphObj) {
  return JSON.stringify(graphObj).replace(/</g, '\\u003c')
}

export function injectSeoIntoHtml(html, pathname = '/', origin = DEFAULT_PUBLIC_ORIGIN) {
  if (typeof html !== 'string' || !html) return html

  const safeOrigin = sanitizeOrigin(origin)
  const route = getRouteSeo(pathname)
  const canonicalUrl = route.pathname === '/' ? `${safeOrigin}/` : `${safeOrigin}${route.pathname}`
  const imageUrl = `${safeOrigin}${route.image.path}`
  const robotsContent = route.index
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow'
  const jsonLd = serializeJsonLdSafely(buildStructuredDataGraph(route.pathname, safeOrigin))

  let result = html
  result = result.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(route.title)}</title>`)

  result = result.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtmlAttr(route.description)}" />`
  )
  result = result.replace(
    /<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="keywords" content="${escapeHtmlAttr(route.keywords)}" />`
  )
  result = result.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${escapeHtmlAttr(robotsContent)}" />`
  )
  result = result.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
  )
  result = result.replace(
    /<link\s+rel="alternate"\s+hreflang="en-ZM"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="en-ZM" href="${escapeHtmlAttr(canonicalUrl)}" />`
  )
  result = result.replace(
    /<link\s+rel="alternate"\s+hreflang="x-default"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(canonicalUrl)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtmlAttr(route.ogType || 'website')}" />`
  )
  result = result.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtmlAttr(route.title)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtmlAttr(route.description)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:secure_url" content="${escapeHtmlAttr(imageUrl)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:type" content="${escapeHtmlAttr(route.image.type)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:width" content="${escapeHtmlAttr(route.image.width)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:height" content="${escapeHtmlAttr(route.image.height)}" />`
  )
  result = result.replace(
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(route.image.alt)}" />`
  )
  result = result.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:url" content="${escapeHtmlAttr(canonicalUrl)}" />`
  )
  result = result.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtmlAttr(route.title)}" />`
  )
  result = result.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtmlAttr(route.description)}" />`
  )
  result = result.replace(
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}" />`
  )
  result = result.replace(
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(route.image.alt)}" />`
  )
  result = result.replace(
    /<script\s+type="application\/ld\+json"(?:\s+id="sentinel-structured-data")?\s*>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json" id="sentinel-structured-data">${jsonLd}</script>`
  )

  return result
}

export function buildSitemapXml(origin = DEFAULT_PUBLIC_ORIGIN) {
  const safeOrigin = sanitizeOrigin(origin)
  const indexableEntries = Object.entries(ROUTE_SEO).filter(([, meta]) => Boolean(meta?.index))
  const urlsXml = indexableEntries
    .map(([routePath, meta]) => {
      const loc = routePath === '/' ? `${safeOrigin}/` : `${safeOrigin}${routePath}`
      return [
        '  <url>',
        `    <loc>${escapeHtmlText(loc)}</loc>`,
        `    <changefreq>${meta.changefreq || 'weekly'}</changefreq>`,
        `    <priority>${meta.priority || '0.7'}</priority>`,
        '  </url>',
      ].join('\n')
    })
    .join('\n')

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    '</urlset>',
    '',
  ].join('\n')
}

export function buildRobotsTxt(origin = DEFAULT_PUBLIC_ORIGIN) {
  const safeOrigin = sanitizeOrigin(origin)
  const allowed = Object.entries(ROUTE_SEO)
    .filter(([, meta]) => Boolean(meta?.index))
    .map(([routePath]) => `Allow: ${routePath}`)

  return [
    'User-agent: *',
    ...allowed,
    '',
    'Disallow: /api/',
    'Disallow: /admin',
    'Disallow: /profile',
    'Disallow: /subscribe/',
    'Disallow: /redeem',
    'Disallow: /support',
    'Disallow: /institutional',
    'Disallow: /predict',
    'Disallow: /simulate',
    'Disallow: /map',
    'Disallow: /history',
    'Disallow: /visit-card',
    '',
    `Sitemap: ${safeOrigin}/sitemap.xml`,
    '',
  ].join('\n')
}
