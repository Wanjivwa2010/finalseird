const PREDICTIVE_HOST_PREFIXES = ['institutional.', 'predict.', 'model.', 'models.', 'epi.']

export function isPredictiveSubdomainHost() {
  if (typeof window === 'undefined') return false
  const host = (window.location.hostname || '').toLowerCase()
  if (PREDICTIVE_HOST_PREFIXES.some((prefix) => host.startsWith(prefix))) {
    return true
  }
  try {
    const params = new URLSearchParams(window.location.search)
    return params.get('portal') === 'institutional' || params.get('portal') === 'predict'
  } catch {
    return false
  }
}

export function getPredictivePortalHref(subPath = '') {
  const configuredSubdomain = (import.meta.env.VITE_PREDICTIVE_SUBDOMAIN_URL || '').trim().replace(/\/$/, '')
  const cleanSubPath = subPath ? (subPath.startsWith('/') ? subPath : `/${subPath}`) : ''
  if (configuredSubdomain) {
    return `${configuredSubdomain}${cleanSubPath}`
  }
  return `/institutional${cleanSubPath}`
}
