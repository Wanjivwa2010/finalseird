import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  buildStructuredDataGraph,
  getRouteSeo,
  serializeJsonLdSafely,
} from '../lib/seoRoutes.js'

function upsertMeta(attrName, attrValue, content) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLinkRel(rel, href, extraAttrs = {}) {
  const selectorParts = Object.entries(extraAttrs)
    .map(([k, v]) => `[${k}="${v}"]`)
    .join('')
  let el = document.head.querySelector(`link[rel="${rel}"]${selectorParts}`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    Object.entries(extraAttrs).forEach(([k, v]) => el.setAttribute(k, v))
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function upsertStructuredData(graphObj) {
  let el = document.getElementById('sentinel-structured-data')
  if (!el) {
    el = document.createElement('script')
    el.setAttribute('type', 'application/ld+json')
    el.setAttribute('id', 'sentinel-structured-data')
    document.head.appendChild(el)
  }
  el.textContent = serializeJsonLdSafely(graphObj)
}

export function SeoHead() {
  const location = useLocation()

  useEffect(() => {
    const meta = getRouteSeo(location.pathname)
    const origin = window.location.origin
    const canonicalUrl = meta.pathname === '/' ? `${origin}/` : `${origin}${meta.pathname}`
    const imageUrl = `${origin}${meta.image.path}`

    document.title = meta.title
    upsertLinkRel('canonical', canonicalUrl)
    upsertLinkRel('alternate', canonicalUrl, { hreflang: 'en-ZM' })
    upsertLinkRel('alternate', canonicalUrl, { hreflang: 'x-default' })

    upsertMeta('name', 'description', meta.description)
    upsertMeta('name', 'keywords', meta.keywords)
    upsertMeta('name', 'geo.region', 'ZM')
    upsertMeta('name', 'geo.country', 'ZM')
    upsertMeta('name', 'geo.placename', 'Lusaka, Zambia')
    upsertMeta(
      'name',
      'robots',
      meta.index
        ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        : 'noindex, nofollow'
    )

    upsertMeta('property', 'og:type', meta.ogType || 'website')
    upsertMeta('property', 'og:site_name', 'Sentinel Health')
    upsertMeta('property', 'og:locale', 'en_ZM')
    upsertMeta('property', 'og:title', meta.title)
    upsertMeta('property', 'og:description', meta.description)
    upsertMeta('property', 'og:url', canonicalUrl)
    upsertMeta('property', 'og:image', imageUrl)
    upsertMeta('property', 'og:image:secure_url', imageUrl)
    upsertMeta('property', 'og:image:type', meta.image.type)
    upsertMeta('property', 'og:image:width', meta.image.width)
    upsertMeta('property', 'og:image:height', meta.image.height)
    upsertMeta('property', 'og:image:alt', meta.image.alt)

    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:url', canonicalUrl)
    upsertMeta('name', 'twitter:title', meta.title)
    upsertMeta('name', 'twitter:description', meta.description)
    upsertMeta('name', 'twitter:image', imageUrl)
    upsertMeta('name', 'twitter:image:alt', meta.image.alt)

    upsertStructuredData(buildStructuredDataGraph(meta.pathname, origin))
  }, [location.pathname])

  return null
}
