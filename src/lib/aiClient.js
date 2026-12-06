/**
 * Resilient AI endpoint caller that handles proxy 302 auth/cookie redirects
 * (which browsers convert from POST to GET) and falls back cleanly if needed.
 */
export async function fetchAiEndpoint(url, payload, { accept = 'application/json' } = {}) {
  const doPost = () =>
    fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Accept: accept,
      },
      body: JSON.stringify(payload),
    })

  let res = await doPost()
  const contentType = res.headers.get('content-type') || ''
  const looksLikeRedirectedPost =
    res.redirected ||
    res.status === 404 ||
    res.status === 405 ||
    contentType.includes('text/html')

  if (!res.ok && looksLikeRedirectedPost) {
    // Warm up session/proxy cookies via GET /api/health, then retry POST once
    try {
      await fetch('/api/health', { credentials: 'same-origin', cache: 'no-store' })
    } catch {
      // ignore warmup network errors
    }

    res = await doPost()
    const retryType = res.headers.get('content-type') || ''
    const stillRejectedPost =
      !res.ok &&
      (res.redirected ||
        res.status === 404 ||
        res.status === 405 ||
        retryType.includes('text/html'))

    // Final fallback: if proxy continues converting POST -> GET, encode payload in GET query
    if (stillRejectedPost) {
      const compactPayload = {
        ...payload,
        messages: Array.isArray(payload?.messages) ? payload.messages.slice(-12) : [],
      }
      const encoded = encodeURIComponent(JSON.stringify(compactPayload))
      if (encoded.length <= 6000) {
        return fetch(`${url}?q=${encoded}`, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: {
            Accept: accept,
          },
        })
      }
    }
  }

  return res
}
