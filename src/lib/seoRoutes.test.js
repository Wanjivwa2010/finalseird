import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ROUTE_SEO,
  SITELINK_SECTIONS,
  buildRobotsTxt,
  buildSitemapXml,
  buildStructuredDataGraph,
  getRouteSeo,
  injectSeoIntoHtml,
} from './seoRoutes'

test('builds complete WebSite, Organization, SiteNavigationElement, and BreadcrumbList JSON-LD graph for Zambia', () => {
  const graph = buildStructuredDataGraph('/hospitals', 'https://myclinic.example.org')
  const types = graph['@graph'].map((node) => node['@type'])

  assert.ok(types.includes('WebSite'))
  assert.ok(types.includes('Organization'))
  assert.ok(types.includes('WebApplication'))
  assert.ok(types.includes('ItemList'))
  assert.ok(types.includes('BreadcrumbList'))

  const siteNode = graph['@graph'].find((n) => n['@type'] === 'WebSite')
  assert.equal(siteNode.name, 'Sentinel Health')
  assert.equal(siteNode.inLanguage, 'en-ZM')

  const orgNode = graph['@graph'].find((n) => n['@type'] === 'Organization')
  assert.equal(orgNode.address.addressCountry, 'ZM')
  assert.equal(orgNode.address.addressLocality, 'Lusaka')

  const sitelinks = graph['@graph'].find((n) => n['@type'] === 'ItemList')
  assert.equal(sitelinks.itemListElement.length, SITELINK_SECTIONS.length)
  assert.equal(sitelinks.itemListElement[0].url, 'https://myclinic.example.org/doctor')
})

test('all indexable Zambia routes satisfy SEO title and meta description length budgets', () => {
  for (const [path, meta] of Object.entries(ROUTE_SEO)) {
    if (!meta.index) continue
    assert.ok(
      meta.title.length >= 30 && meta.title.length <= 62,
      `Title length out of budget for ${path}: "${meta.title}" (${meta.title.length})`
    )
    assert.ok(
      meta.description.length >= 115 && meta.description.length <= 165,
      `Description length out of budget for ${path}: (${meta.description.length})`
    )
  }
})

test('injectSeoIntoHtml rewrites Zambia geo, hreflang, route OG image dimensions, and JSON-LD cleanly', () => {
  const sampleHtml = `<!doctype html><html lang="en-ZM"><head>
    <title>Old</title>
    <meta name="description" content="Old desc" />
    <meta name="keywords" content="Old keys" />
    <meta name="robots" content="index" />
    <link rel="canonical" href="https://old.example.com/" />
    <link rel="alternate" hreflang="en-ZM" href="https://old.example.com/" />
    <link rel="alternate" hreflang="x-default" href="https://old.example.com/" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="https://old.example.com/" />
    <meta property="og:title" content="Old" />
    <meta property="og:description" content="Old desc" />
    <meta property="og:image" content="https://old.example.com/a.jpg" />
    <meta property="og:image:secure_url" content="https://old.example.com/a.jpg" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="100" />
    <meta property="og:image:height" content="100" />
    <meta property="og:image:alt" content="Old alt" />
    <meta name="twitter:url" content="https://old.example.com/" />
    <meta name="twitter:title" content="Old" />
    <meta name="twitter:description" content="Old desc" />
    <meta name="twitter:image" content="https://old.example.com/a.jpg" />
    <meta name="twitter:image:alt" content="Old alt" />
    <script type="application/ld+json" id="sentinel-structured-data">{}</script>
  </head></html>`

  const out = injectSeoIntoHtml(sampleHtml, '/bulletins', 'https://health.example.zm')
  assert.match(out, /<title>Zambia Outbreak Alerts &amp; Articles – Sentinel Health<\/title>/)
  assert.match(out, /<link rel="canonical" href="https:\/\/health\.example\.zm\/bulletins" \/>/)
  assert.match(out, /<link rel="alternate" hreflang="en-ZM" href="https:\/\/health\.example\.zm\/bulletins" \/>/)
  assert.match(out, /<meta property="og:image" content="https:\/\/health\.example\.zm\/assets\/og\/sentinel-disease-preparedness\.jpg" \/>/)
  assert.match(out, /<meta property="og:image:width" content="1200" \/>/)
  assert.match(out, /<meta property="og:image:height" content="896" \/>/)
  assert.ok(out.includes('"@type":"WebSite"'))
  assert.ok(!out.includes('https://old.example.com'))
})

test('dynamic sitemap.xml and robots.txt adapt to custom hosted domain and include bulletins & institutions', () => {
  const sitemap = buildSitemapXml('https://sentinel.moh.gov.zm')
  assert.ok(sitemap.includes('<loc>https://sentinel.moh.gov.zm/</loc>'))
  assert.ok(sitemap.includes('<loc>https://sentinel.moh.gov.zm/bulletins</loc>'))
  assert.ok(sitemap.includes('<loc>https://sentinel.moh.gov.zm/institutions</loc>'))
  assert.ok(!sitemap.includes('/visit-card'))

  const robots = buildRobotsTxt('https://sentinel.moh.gov.zm')
  assert.ok(robots.includes('Allow: /bulletins'))
  assert.ok(robots.includes('Disallow: /visit-card'))
  assert.ok(robots.includes('Sitemap: https://sentinel.moh.gov.zm/sitemap.xml'))
  assert.equal(getRouteSeo('/visit-card').index, false)
})
