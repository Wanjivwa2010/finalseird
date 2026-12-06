import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { createMockPayment } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { CheckCircle, ArrowRight, RefreshCw } from 'lucide-react'

export default function MockPay() {
  const { user, profile } = useAuth()
  const [network, setNetwork] = useState('mtn')
  const [phone, setPhone] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setLoading(true)

    try {
      await createMockPayment({
        user_id: user.uid,
        user_email: profile?.email || user.email,
        network,
        phone_number: phone,
        amount_zmw: 550,
        status: 'pending',
        reference: `MOM-${Date.now().toString(36).toUpperCase()}`,
      })
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Payment request failed')
    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="field-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <h1 className="font-display font-bold text-xl text-neutral-950">
              Payment request recorded
            </h1>
          </div>
          <p className="text-neutral-700 text-sm leading-relaxed">
            Your {network === 'mtn' ? 'MTN' : 'Airtel'} Money reference for{' '}
            <span className="font-mono font-semibold tabular-nums text-neutral-950">{phone}</span>{' '}
            has been recorded. District administrators can verify the transaction and issue your
            activation key.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/redeem" className="btn-primary text-xs w-full">
              <span>Redeem key</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/support" className="btn-secondary text-xs w-full">
              Contact support desk
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl text-neutral-950">
          Mobile money checkout
        </h1>
        <p className="text-neutral-600 text-sm mt-1">
          Submit your mobile money transaction for verification.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="field-card p-6 space-y-4">
        <div>
          <label className="field-label">Mobile network</label>
          <select
            className="field-input text-sm"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
          >
            <option value="mtn">MTN Mobile Money (MoMo)</option>
            <option value="airtel">Airtel Money</option>
          </select>
        </div>

        <div>
          <label className="field-label">Sender phone number</label>
          <input
            className="field-input font-mono text-sm tabular-nums"
            placeholder="09XXXXXXXX or 07XXXXXXXX"
            required
            pattern="^0[0-9]{9}$"
            title="10 digits, starting with 0"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="p-3 bg-neutral-50 rounded-md border border-neutral-200 text-xs text-neutral-700 space-y-1 tabular-nums">
          <div className="flex justify-between font-mono">
            <span>Annual license</span>
            <span className="font-semibold text-neutral-950">K550.00 ZMW</span>
          </div>
          <div className="flex justify-between font-mono text-neutral-500">
            <span>Validity</span>
            <span>365 days</span>
          </div>
        </div>

        {error && (
          <p className="text-xs text-red-700 bg-red-50 p-2.5 rounded-md border border-red-200" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full text-xs"
        >
          {loading && <RefreshCw className="w-4 h-4 animate-spin" />}
          <span>{loading ? 'Submitting…' : 'Submit payment request'}</span>
        </button>
      </form>
    </div>
  )
}
