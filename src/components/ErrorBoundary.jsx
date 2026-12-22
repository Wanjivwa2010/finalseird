import React from 'react'
import { WifiOff, RefreshCw } from 'lucide-react'
import { SentinelLogo } from './SentinelLogo.jsx'

function isChunkLoadError(error) {
  const msg = String(error?.message || error || '')
  return (
    /ChunkLoadError/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /Loading chunk/i.test(msg)
  )
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, isNetwork: false }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      isNetwork: isChunkLoadError(error) || (typeof navigator !== 'undefined' && !navigator.onLine),
    }
  }

  componentDidCatch(error) {
    console.warn('UI boundary caught error:', error?.message || error)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    this.setState({ hasError: false, isNetwork: false })
    window.location.assign('/')
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const { isNetwork } = this.state

    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--text)] px-6 py-16 text-center">
        <div className="max-w-md space-y-6">
          <div className="flex justify-center">
            {isNetwork ? (
              <WifiOff className="w-7 h-7 text-[var(--accent-text)]" strokeWidth={1.5} />
            ) : (
              <SentinelLogo size={32} />
            )}
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-[var(--text)]">
              {isNetwork ? 'Connection interrupted' : 'Something interrupted this view'}
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {isNetwork
                ? 'This page could not finish downloading on your current connection. Check your signal and try again, or return home for cached offline tools.'
                : 'Try reloading the page to restore your session.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-editorial"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="text-xs font-medium tracking-[0.08em] uppercase text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
            >
              Return home
            </button>
          </div>
        </div>
      </div>
    )
  }
}
