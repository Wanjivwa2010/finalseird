import { useEffect, useState } from 'react'

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isInstalled, setIsInstalled] = useState(false)
  const [isIOS, setIsIOS] = useState(false)

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    setIsInstalled(isStandalone)

    const ua = window.navigator.userAgent.toLowerCase()
    setIsIOS(/iphone|ipad|ipod/.test(ua))

    const onBeforeInstall = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    const onAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const install = async () => {
    if (!deferredPrompt) return false
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setIsInstalled(true)
      setDeferredPrompt(null)
      return true
    }
    return false
  }

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  }
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )

  useEffect(() => {
    let active = true

    const probeConnectivity = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (active) setIsOnline(false)
        return
      }
      if (typeof fetch !== 'function') {
        if (active) setIsOnline(true)
        return
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 3500)
      try {
        const res = await fetch('/api/health', {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        })
        if (active) setIsOnline(res.ok || res.status < 500)
      } catch {
        // Fallback to navigator.onLine if local endpoint unavailable in static preview,
        // otherwise mark offline on network failure.
        if (active) setIsOnline(false)
      } finally {
        clearTimeout(timer)
      }
    }

    const onOnline = () => {
      setIsOnline(true)
      probeConnectivity()
    }
    const onOffline = () => setIsOnline(false)
    const onFocus = () => probeConnectivity()

    probeConnectivity()
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('focus', onFocus)

    return () => {
      active = false
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('focus', onFocus)
    }
  }, [])

  return isOnline
}

export function useConnectionStatus() {
  const isOnline = useOnlineStatus()
  const [isSlow, setIsSlow] = useState(false)
  const [justReconnected, setJustReconnected] = useState(false)

  useEffect(() => {
    const conn = typeof navigator !== 'undefined' ? navigator.connection : null
    if (!conn) return undefined

    const evaluate = () => {
      const type = conn.effectiveType || ''
      setIsSlow(type === 'slow-2g' || type === '2g' || Boolean(conn.saveData))
    }
    evaluate()
    conn.addEventListener?.('change', evaluate)
    return () => conn.removeEventListener?.('change', evaluate)
  }, [])

  useEffect(() => {
    let timer = null
    const onOnline = () => {
      setJustReconnected(true)
      clearTimeout(timer)
      timer = setTimeout(() => setJustReconnected(false), 3000)
    }
    window.addEventListener('online', onOnline)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('online', onOnline)
    }
  }, [])

  return { isOnline, isSlow, justReconnected }
}
