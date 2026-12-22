import React, { createContext, useContext, useEffect, useState, useMemo } from 'react'

const STORAGE_KEY = 'sentinel_theme_v1'
const VALID_MODES = ['system', 'light', 'dark']

const ThemeContext = createContext({
  mode: 'system',
  resolvedTheme: 'light',
  setMode: () => {},
  cycleMode: () => {},
})

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredMode() {
  try {
    const val = localStorage.getItem(STORAGE_KEY)
    return VALID_MODES.includes(val) ? val : 'system'
  } catch {
    return 'system'
  }
}

function applyThemeToDocument(resolved) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.style.colorScheme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) {
    meta.setAttribute('content', resolved === 'dark' ? '#0D1411' : '#E7ECE9')
  }
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(readStoredMode)
  const [systemTheme, setSystemTheme] = useState(getSystemTheme)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e) => setSystemTheme(e.matches ? 'dark' : 'light')
    setSystemTheme(mq.matches ? 'dark' : 'light')
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange)
      return () => mq.removeEventListener('change', onChange)
    }
    mq.addListener(onChange)
    return () => mq.removeListener(onChange)
  }, [])

  const resolvedTheme = mode === 'system' ? systemTheme : mode

  useEffect(() => {
    applyThemeToDocument(resolvedTheme)
  }, [resolvedTheme])

  const setMode = (next) => {
    const safe = VALID_MODES.includes(next) ? next : 'system'
    setModeState(safe)
    try {
      localStorage.setItem(STORAGE_KEY, safe)
    } catch {
      // ignore storage errors
    }
  }

  const cycleMode = () => {
    setMode(resolvedTheme === 'dark' ? 'light' : 'dark')
  }

  const value = useMemo(
    () => ({ mode, resolvedTheme, setMode, cycleMode }),
    [mode, resolvedTheme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  return useContext(ThemeContext)
}
