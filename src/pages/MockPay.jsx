import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { createMockPayment } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { CheckCircle, ArrowRight, RefreshCw } from 'lucide-react'

const PLAN_OPTIONS = [
  { id: 'individual_plus', label: 'Individual Plus', monthly: 95, annual: 950 },
  { id: 'pro', label: 'Pro Researcher', monthly: 350, annual: 3500 },
  { id: 'district', label: 'District / NGO License', monthly: 2200, annual: 22000 },
]

export default function MockPay() {
  const { user, profile } = useAuth()
  const [searchParams] = useSearchParams()
  const initialPlan = PLAN_OPTIONS.some((p) => p.id === searchParams.get('plan'))
    ? searchParams.get('plan')
    : 'individual_plus'
  const initialCycle = searchParams.get('cycle') === 'monthly' ? 'monthly' : 'annual'

  const [selectedPlan, setSelectedPlan] = useState(initialPlan)
  const [cycle, setCycle] = useState(initialCycle)
  const [network, setNetwork] = useState('MTN Mobile Money')
  const [phone, setPhone] = useState('')
  const [referenceInput, setReferenceInput] = useState('')
  const [submittedRef, setSubmittedRef] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const planObj = PLAN_OPTIONS.find((p) => p.id === selectedPlan) || PLAN_OPTIONS[0]
  const amountZmw = cycle === 'monthly' ? planObj.monthly : planObj.annual

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setLoading(true)

    const genRef =
      referenceInput.trim().toUpperCase() || `MOM-${Date.now().toString(36).toUpperCase()}`

    try {
      await createMockPayment({
        userId: user.uid,
        userEmail: profile?.email || user.email || '',
        plan: `${planObj.id}_${cycle}`,
        amount: `ZMW ${amountZmw}`,
        provider: network,
        phone,
        reference: genRef,
        status: 'pending',
      })
      setSubmittedRef(genRef)
    } catch (err) {
      setError(err.message || 'Payment request failed')
    } finally {
      setLoading(false)
    }
  }

  if (submittedRef) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="health-card p-6 space-y-4">
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <h1 className="font-display font-bold text-xl text-[var(--text)]">
              Payment request recorded
            </h1>
          </div>
          <p className="text-[var(--text-muted)] text-sm leading-relaxed">
            Your {network} submission for{' '}
            <span className="font-mono font-semibold tabular-nums text-[var(--text)]">{phone}</span>{' '}
            (ref <span className="font-mono font-semibold text-[var(--text)]">{submittedRef}</span>)
            is queued for verification. Once confirmed, administrators will issue your activation
            key for <strong>{planObj.label}</strong> ({cycle}).
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/redeem" className="btn-primary text-xs w-full">
              <span>Redeem activation key</span>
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
        <h1 className="font-display font-bold text-2xl text-[var(--text)]">
          Mobile money checkout
        </h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          Submit your Zambian mobile money transfer details for verification and license key issue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="health-card p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="field-label" htmlFor="mp-plan">Plan</label>
            <select
              id="mp-plan"
              className="field-input text-sm"
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
            >
              {PLAN_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="mp-cycle">Billing cycle</label>
            <select
              id="mp-cycle"
              className="field-input text-sm"
              value={cycle}
              onChange={(e) => setCycle(e.target.value)}
            >
              <option value="annual">Annual (12 mo)</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="mp-network">Mobile network</label>
          <select
            id="mp-network"
            className="field-input text-sm"
            value={network}
            onChange={(e) => setNetwork(e.target.value)}
          >
            <option value="MTN Mobile Money">MTN Mobile Money (MoMo)</option>
            <option value="Airtel Money">Airtel Money</option>
            <option value="Zamtel Kwacha">Zamtel Kwacha</option>
          </select>
        </div>

        <div>
          <label className="field-label" htmlFor="mp-phone">Sender phone number</label>
          <input
            id="mp-phone"
            className="field-input font-mono text-sm tabular-nums"
            placeholder="09XXXXXXXX or 07XXXXXXXX"
            required
            pattern="^0[0-9]{9}$"
            title="10 digits, starting with 0"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div>
          <label className="field-label" htmlFor="mp-ref">Transaction reference (optional)</label>
          <input
            id="mp-ref"
            className="field-input font-mono text-sm"
            placeholder="e.g. SMS transaction ID"
            maxLength={80}
            value={referenceInput}
            onChange={(e) => setReferenceInput(e.target.value)}
          />
        </div>

        <div className="p-3 bg-[var(--bg)] rounded-lg border border-[var(--border)] text-xs text-[var(--text-muted)] space-y-1 tabular-nums">
          <div className="flex justify-between font-mono">
            <span>{planObj.label}</span>
            <span className="font-semibold text-[var(--text)]">K{amountZmw.toLocaleString()} ZMW</span>
          </div>
          <div className="flex justify-between font-mono text-[var(--text-subtle)]">
            <span>Validity</span>
            <span>{cycle === 'monthly' ? '30 days' : '365 days'}</span>
          </div>
        </div>

        {error && (
          <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-2.5 rounded-md border border-[rgba(var(--danger-rgb),0.28)]" role="alert">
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

        <Link
          to="/subscribe"
          className="block text-center text-xs text-[var(--text-subtle)] hover:text-[var(--accent)]"
        >
          Back to plans &amp; pricing
        </Link>
      </form>
    </div>
  )
}
