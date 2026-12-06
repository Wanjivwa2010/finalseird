import React, { useState } from 'react'
import { Download, Smartphone, WifiOff, X } from 'lucide-react'
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall.js'

export function PWAInstallButton({ compact = false }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall()
  const [showIOSGuide, setShowIOSGuide] = useState(false)

  if (isInstalled) return null

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`btn-secondary min-h-[44px] ${compact ? '!px-3 !py-1.5 text-xs' : 'text-xs'}`}
        title="Install Sentinel for offline clinics & local triage"
      >
        <Download className="w-4 h-4 text-[var(--accent)]" />
        <span>Install app</span>
      </button>
    )
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`btn-secondary min-h-[44px] ${compact ? '!px-3 !py-1.5 text-xs' : 'text-xs'}`}
        >
          <Smartphone className="w-4 h-4 text-[var(--accent)]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
          >
            <div className="health-card w-full max-w-sm p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h3 id="ios-pwa-title" className="font-display font-bold text-lg text-[var(--text)]">
                  Install Sentinel on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--surface-muted)]"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[var(--text-muted)] space-y-2 list-decimal pl-4">
                <li>
                  Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and select <strong>Add to Home Screen</strong>.
                </li>
                <li>
                  Launch Sentinel from your home screen with offline access to 2,843 clinics and the Local Health Chatbot.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-primary w-full text-xs"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    )
  }

  return null
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus()
  if (isOnline) return null

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[var(--warning)] text-white px-3.5 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Local Chatbot &amp; 2,843 Cached Clinics Active</span>
    </div>
  )
}
