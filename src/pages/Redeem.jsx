import React, { useState } from 'react'
import { redeemProductKey } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'

export default function Redeem() {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)
  const { user, refreshProfile } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setMessage(null)
    setLoading(true)

    try {
      const res = await redeemProductKey(user.uid, code)
      if (res.success) {
        setMessage({
          ok: true,
          text: `${res.message} Active until ${new Date(res.new_expiry).toLocaleDateString()}.`,
        })
        setCode('')
        await refreshProfile()
      } else {
        setMessage({ ok: false, text: res.message || 'Could not redeem that key.' })
      }
    } catch (err) {
      setMessage({ ok: false, text: err.message || 'Failed to redeem key.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="mb-6">
        <h1 className="font-display font-normal text-2xl text-[var(--text)]">Redeem product key</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Enter your 16-character license key issued by district administration.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="field-card p-6 space-y-4">
        <div>
          <label className="field-label" htmlFor="code">
            Product license key
          </label>
          <input
            id="code"
            required
            className="field-input font-mono uppercase text-center tracking-widest text-base tabular-nums"
            placeholder="SENT-XXXX-XXXX-XXXX"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </div>

        {message && (
          <div
            className={`p-3 rounded-md text-xs flex items-center gap-2 ${
              message.ok
                ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)]'
                : 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[rgba(var(--danger-rgb),0.28)]'
            }`}
            role="alert"
          >
            {message.ok ? <CheckCircle className="w-4 h-4 text-[var(--accent-text)] shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || !code.trim()}
          className="btn-primary w-full text-xs"
        >
          {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
          <span>{loading ? 'Validating key…' : 'Redeem key'}</span>
        </button>
      </form>
    </div>
  )
}
