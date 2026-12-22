// Resolves API endpoints cleanly for both same-origin dev (empty VITE_API_URL)
// and split hosting (Vercel frontend calling a Render backend via VITE_API_URL).

export function getApiUrl(path) {
  const normalizedPath = String(path || '').startsWith('/') ? String(path) : `/${path}`
  const rawBase =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_API_URL || ''
      : ''
  const base = String(rawBase).trim().replace(/\/+$/, '')

  if (!base) return normalizedPath

  try {
    const parsed = new URL(base)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return normalizedPath
    }
    return `${base}${normalizedPath}`
  } catch {
    return normalizedPath
  }
}
