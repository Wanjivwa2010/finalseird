import React, { useState, useEffect, useRef } from 'react'
import { MailCheck, RefreshCw, ShieldCheck, AlertCircle, LogOut, Trash2 } from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'

export function EmailVerificationModal({
  open,
  email,
  autoSend = true,
  allowDeletePending = false,
  onVerified,
  onCancel,
}) {
  const { sendVerificationEmail, checkEmailVerified, cancelUnverifiedAccount, signOut } = useAuth()
  const [sending, setSending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const autoSentKeyRef = useRef('')

  useEffect(() => {
    if (!open) {
      setError('')
      setInfo('')
      setSending(false)
      setChecking(false)
      setLeaving(false)
      autoSentKeyRef.current = ''
    }
  }, [open])

  useEffect(() => {
    if (cooldown <= 0) return
    const id = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [cooldown])

  useEffect(() => {
    if (!open || !autoSend || !email) return
    if (autoSentKeyRef.current === email) return
    autoSentKeyRef.current = email
    handleSend()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoSend, email])

  if (!open) return null

  async function handleSend() {
    if (sending || cooldown > 0) return
    setSending(true)
    setError('')
    setInfo('')
    const { sent, error: sendErr } = await sendVerificationEmail()
    setSending(false)
    if (!sent) {
      setError(sendErr || 'Could not send verification email right now.')
      return
    }
    setCooldown(60)
    setInfo(
      `Verification link sent to ${email}. Open your inbox (or spam folder), click the link, then press the button below.`
    )
  }

  async function handleCheck() {
    setChecking(true)
    setError('')
    const { verified, error: checkErr } = await checkEmailVerified()
    setChecking(false)
    if (checkErr) {
      setError(checkErr)
      return
    }
    if (!verified) {
      setError(
        'Your email is not verified yet. Open the email from Firebase, click the verification link, and try again.'
      )
      return
    }
    await onVerified?.()
  }

  async function handleCancelPending() {
    setLeaving(true)
    setError('')
    if (allowDeletePending) {
      await cancelUnverifiedAccount()
    } else {
      await signOut()
    }
    setLeaving(false)
    onCancel?.()
  }

  return (
    <div
      className="min-h-[calc(100dvh-3.5rem)] w-full flex items-center justify-center p-4 sm:p-6 bg-[var(--bg)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-email-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-[var(--shadow-popover)] p-6 sm:p-7 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[rgba(var(--accent-rgb),0.25)] flex items-center justify-center">
              <MailCheck className="w-5 h-5" />
            </div>
          </div>
          <h1 id="verify-email-title" className="font-display font-bold text-xl sm:text-2xl text-[var(--text)] pt-1">
            Confirm your email to activate your account
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
            Your account is <strong className="text-[var(--text)]">not active yet</strong>. Click the verification link Firebase sent to{' '}
            <span className="font-medium text-[var(--text)] break-all">{email}</span> before continuing.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] text-xs text-[var(--text-muted)] leading-relaxed space-y-1">
          <p className="font-semibold text-[var(--text)]">To activate your account:</p>
          <p>1. Open the email sent by Firebase (check Spam / Promotions if you don&apos;t see it).</p>
          <p>2. Click the verification link inside that email.</p>
          <p>3. Return here and tap <strong>I&apos;ve verified my email</strong>.</p>
        </div>

        {info && (
          <div className="p-2.5 rounded-lg bg-[var(--accent-soft)] border border-[rgba(var(--accent-rgb),0.25)] text-xs text-[var(--accent-hover)] dark:text-[#34D399] flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{info}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-2.5 rounded-lg bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.25)] text-xs text-[var(--danger)] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking || leaving}
            className="btn-primary w-full"
          >
            {checking ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Checking verification…</span>
              </>
            ) : (
              <span>I&apos;ve verified my email</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleSend}
            disabled={sending || cooldown > 0 || leaving}
            className="btn-secondary w-full text-xs"
          >
            {sending ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Sending link…</span>
              </>
            ) : cooldown > 0 ? (
              <span>Resend verification link in {cooldown}s</span>
            ) : (
              <span>Send / Resend verification link</span>
            )}
          </button>
        </div>

        <div className="pt-3 border-t border-[var(--border)] flex flex-col gap-2 text-center">
          <button
            type="button"
            onClick={handleCancelPending}
            disabled={leaving}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--danger)] hover:underline disabled:opacity-50"
          >
            {allowDeletePending ? (
              <>
                <Trash2 className="w-3.5 h-3.5" />
                <span>{leaving ? 'Removing…' : 'Wrong email? Cancel & delete pending account'}</span>
              </>
            ) : (
              <>
                <LogOut className="w-3.5 h-3.5" />
                <span>{leaving ? 'Signing out…' : 'Sign out and use another account'}</span>
              </>
            )}
          </button>
          <p className="text-[11px] text-[var(--text-subtle)]">
            Note: Firebase creates a locked pending entry first so it can send the verification link. You cannot enter Sentinel until the link is clicked.
          </p>
        </div>
      </div>
    </div>
  )
}
