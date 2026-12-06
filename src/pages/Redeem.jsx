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
        <h1 className="font-display font-bold text-2xl text-neutral-950">Redeem product key</h1>
        <p className="text-neutral-600 text-sm mt-1">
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
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
            role="alert"
          >
            {message.ok ? <CheckCircle className="w-4 h-4 text-emerald-700 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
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
