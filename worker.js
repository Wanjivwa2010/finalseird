import { onRequest as handleApiRequest } from './functions/api/[[path]].js'
import { buildRobotsTxt, buildSitemapXml, injectSeoIntoHtml } from './src/lib/seoRoutes.js'

function withSecurityHeaders(response, isHtml = false) {
  const headers = new Headers(response.headers)
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)')
  if (isHtml) {
    headers.set(
      'Content-Security-Policy',
      "default-src 'self' https:; script-src 'self' https://apis.google.com https://accounts.google.com https://www.gstatic.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; connect-src 'self' https: wss:; frame-src 'self' https://accounts.google.com https://*.firebaseapp.com; object-src 'none'; base-uri 'self';"
    )
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url)

    if (url.pathname.startsWith('/api/')) {
      const apiRes = await handleApiRequest({ request, env, ctx })
      return withSecurityHeaders(apiRes, false)
    }

    if (url.pathname === '/robots.txt') {
      return withSecurityHeaders(
        new Response(buildRobotsTxt(url.origin), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        }),
        false
      )
    }

    if (url.pathname === '/sitemap.xml') {
      return withSecurityHeaders(
        new Response(buildSitemapXml(url.origin), {
          headers: { 'Content-Type': 'application/xml; charset=utf-8' },
        }),
        false
      )
    }

    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request)
      const contentType = assetRes.headers.get('Content-Type') || ''
      if (contentType.includes('text/html')) {
        const html = injectSeoIntoHtml(await assetRes.text(), url.pathname, url.origin)
        const headers = new Headers(assetRes.headers)
        headers.delete('content-length')
        const htmlRes = new Response(html, {
          status: assetRes.status,
          statusText: assetRes.statusText,
          headers,
        })
        return withSecurityHeaders(htmlRes, true)
      }
      return withSecurityHeaders(assetRes, false)
    }

    return new Response('Static assets binding (ASSETS) is not configured.', { status: 500 })
  },
}
