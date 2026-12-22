import React, { useEffect, useState } from 'react'
import {
  CreditCard,
  Smartphone,
  CheckCircle,
  AlertCircle,
  Lock,
  Key,
  RefreshCw,
  X,
} from 'lucide-react'
import { useAuth } from '../lib/AuthContext.jsx'
import { submitPaymentRecord, activateUserSubscription, redeemProductKey } from '../lib/firestoreDb.js'
import { getApiUrl } from '../lib/apiBase.js'

export interface BillingModalProps {
  isOpen: boolean
  onClose: () => void
  defaultPlan?: 'individual_plus' | 'pro' | 'district'
  featureContext?: string
}

export function SubscriptionBillingManager({
  isOpen,
  onClose,
  defaultPlan = 'individual_plus',
  featureContext,
}: BillingModalProps) {
  const { user, profile, refreshProfile } = useAuth()

  const [selectedPlan, setSelectedPlan] = useState<'individual_plus' | 'pro' | 'district'>(defaultPlan)
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual')
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'momo_mtn' | 'momo_airtel' | 'license'>('card')

  useEffect(() => {
    setSelectedPlan(defaultPlan)
  }, [defaultPlan, isOpen])

  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')
  const [cardName, setCardName] = useState(profile?.username || '')

  const [phoneMomo, setPhoneMomo] = useState('')
  const [momoRef, setMomoRef] = useState('')

  const [licenseKeyInput, setLicenseKeyInput] = useState('')

  const [isProcessing, setIsProcessing] = useState(false)
  const [txSuccess, setTxSuccess] = useState<string | null>(null)
  const [txError, setTxError] = useState<string | null>(null)

  if (!isOpen) return null

  const prices = {
    individual_plus: {
      monthlyZMW: 95,
      annualZMW: 950,
      monthlyUSD: 4,
      annualUSD: 40,
    },
    pro: {
      monthlyZMW: 350,
      annualZMW: 3500,
      monthlyUSD: 14,
      annualUSD: 140,
    },
    district: {
      monthlyZMW: 2200,
      annualZMW: 22000,
      monthlyUSD: 85,
      annualUSD: 850,
    },
  }

  const currentAmountZMW =
    billingCycle === 'annual' ? prices[selectedPlan].annualZMW : prices[selectedPlan].monthlyZMW
  const currentAmountUSD =
    billingCycle === 'annual' ? prices[selectedPlan].annualUSD : prices[selectedPlan].monthlyUSD

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsProcessing(true)
    setTxError(null)
    setTxSuccess(null)

    try {
      if (paymentMethod === 'license') {
        if (!licenseKeyInput.trim()) {
          throw new Error('Please provide a valid license activation key.')
        }
        if (!user) {
          throw new Error('Please sign in to redeem your product license key.')
        }
        const res = await redeemProductKey(user.uid, licenseKeyInput.trim())
        if (!res.success) {
          throw new Error(res.message || 'Invalid or already-used product key.')
        }
        setTxSuccess(
          `Product license activated. Valid until ${new Date(res.new_expiry).toLocaleDateString()}.`
        )
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
        return
      }

      if (paymentMethod === 'card') {
        if (!cardNumber.trim() || cardNumber.replace(/\s/g, '').length < 15) {
          throw new Error('Please enter a valid 16-digit card number.')
        }
        if (!cardExpiry.trim() || !cardCvc.trim()) {
          throw new Error('Please fill in card expiration (MM/YY) and CVV security code.')
        }

        const res = await fetch(getApiUrl('/api/billing/checkout'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user?.uid,
            userEmail: user?.email,
            plan: selectedPlan,
            cycle: billingCycle,
            method: 'card',
            amount: currentAmountZMW,
            currency: 'ZMW',
            cardDetails: {
              last4: cardNumber.slice(-4),
              holder: cardName,
            },
          }),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Payment gateway verification failed.')
        }

        try {
          await submitPaymentRecord({
            userId: user?.uid,
            userEmail: user?.email,
            plan: selectedPlan,
            amount: `ZMW ${currentAmountZMW}`,
            provider: 'Stripe/Visa Gateway',
            reference: data.transactionId || `CARD-${Date.now()}`,
            status: 'completed',
          })
        } catch (logErr) {
          console.warn('Payment record notice:', logErr)
        }

        if (user?.uid) {
          const days = billingCycle === 'annual' ? 365 : 30
          await activateUserSubscription(user.uid, days)
        }
        setTxSuccess(`Payment approved. ${selectedPlan.toUpperCase()} subscription is now active on your account.`)
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
        return
      }

      if (paymentMethod === 'momo_mtn' || paymentMethod === 'momo_airtel') {
        if (!phoneMomo.trim() || phoneMomo.length < 9) {
          throw new Error('Please enter a valid Zambian mobile money number (e.g. 097... / 096...).')
        }

        const providerName = paymentMethod === 'momo_mtn' ? 'MTN Mobile Money' : 'Airtel Money'
        const genRef = momoRef.trim() || `MOMO-${Date.now().toString().slice(-6)}`

        const res = await fetch(getApiUrl('/api/billing/momo-initiate'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: user?.uid,
            userEmail: user?.email,
            phone: phoneMomo,
            provider: providerName,
            plan: selectedPlan,
            amount: currentAmountZMW,
            reference: genRef,
          }),
        })

        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.error || 'Mobile money push prompt failed.')
        }

        await submitPaymentRecord({
          userId: user?.uid,
          userEmail: user?.email,
          plan: selectedPlan,
          amount: `ZMW ${currentAmountZMW}`,
          provider: providerName,
          reference: genRef,
          phone: phoneMomo,
          status: 'completed',
        })

        if (user?.uid) {
          const days = billingCycle === 'annual' ? 365 : 30
          await activateUserSubscription(user.uid, days)
        }
        setTxSuccess(`Mobile money prompt confirmed. ${selectedPlan.toUpperCase()} license activated.`)
        if (refreshProfile) await refreshProfile()
        setTimeout(() => {
          onClose()
        }, 1800)
      }
    } catch (err: unknown) {
      console.error('Checkout error:', err)
      setTxError(err instanceof Error ? err.message : 'Transaction could not be completed.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-sm overflow-y-auto">
      <div className="bg-[var(--surface)] rounded-lg border border-[var(--border)] shadow-sm max-w-2xl w-full p-6 space-y-6 text-[var(--text)] relative my-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close billing dialog"
          className="absolute top-4 right-4 text-[var(--text-subtle)] hover:text-[var(--text)] p-1.5 rounded-md hover:bg-[var(--surface-muted)] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="pb-4 border-b border-[var(--border)] pr-8">
          <h2 className="text-lg font-display font-normal text-[var(--text)]">
            Subscription & license billing
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-1 max-w-prose">
            {featureContext
              ? `Access ${featureContext}, interactive trajectory charts, CSV data exports, and multi-turn epidemiology assistance.`
              : 'Manage district subscriptions, activate license keys, or pay via card or mobile money.'}
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setSelectedPlan('individual_plus')}
            className={`text-left p-3.5 rounded-lg border transition-colors ${
              selectedPlan === 'individual_plus'
                ? 'border-[#C9A227] bg-[var(--surface-muted)] ring-1 ring-[#C9A227]'
                : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)]'
            }`}
          >
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-mono font-semibold text-[var(--text)]">
                Individual Plus
              </span>
              <span className="text-[10px] bg-[var(--surface-muted)] text-[var(--text-muted)] px-1.5 py-0.5 rounded font-mono">
                Plus
              </span>
            </div>
            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-display font-normal text-[var(--text)]">
                ZMW {billingCycle === 'annual' ? '950' : '95'}
              </span>
              <span className="text-xs text-[var(--text-subtle)] font-mono">
                /{billingCycle === 'annual' ? 'yr' : 'mo'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1.5">
              Extended family cloud sync, priority support &amp; visit summary exports.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('pro')}
            className={`text-left p-3.5 rounded-lg border transition-colors ${
              selectedPlan === 'pro'
                ? 'border-[#C9A227] bg-[var(--surface-muted)] ring-1 ring-[#C9A227]'
                : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)]'
            }`}
          >
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-mono font-semibold text-[var(--text)]">
                Pro researcher
              </span>
              <span className="text-[10px] bg-[var(--surface-muted)] text-[var(--text-muted)] px-1.5 py-0.5 rounded font-mono">
                Officials
              </span>
            </div>
            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-display font-normal text-[var(--text)]">
                ZMW {billingCycle === 'annual' ? '3,500' : '350'}
              </span>
              <span className="text-xs text-[var(--text-subtle)] font-mono">
                /{billingCycle === 'annual' ? 'yr' : 'mo'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1.5">
              Outbreak trajectory charts, CSV exports &amp; epidemiology assistant.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSelectedPlan('district')}
            className={`text-left p-3.5 rounded-lg border transition-colors ${
              selectedPlan === 'district'
                ? 'border-[#C9A227] bg-[var(--surface-muted)] ring-1 ring-[#C9A227]'
                : 'border-[var(--border)] hover:border-[var(--border-strong)] bg-[var(--surface)]'
            }`}
          >
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs font-mono font-semibold text-[var(--text)]">
                District / NGO
              </span>
              <span className="text-[10px] bg-[var(--surface-muted)] text-[var(--text-muted)] px-1.5 py-0.5 rounded font-mono">
                Multi-site
              </span>
            </div>
            <div className="flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-display font-normal text-[var(--text)]">
                ZMW {billingCycle === 'annual' ? '22,000' : '2,200'}
              </span>
              <span className="text-xs text-[var(--text-subtle)] font-mono">
                /{billingCycle === 'annual' ? 'yr' : 'mo'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1.5">
              Batch CSV exports, spatial boundaries & multi-campus reporting.
            </p>
          </button>
        </div>

        <div className="flex items-center justify-between bg-[var(--surface-muted)] p-2.5 rounded-lg border border-[var(--border)] text-xs">
          <span className="font-mono text-[var(--text-muted)]">Billing interval</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 rounded-md transition-colors ${
                billingCycle === 'monthly'
                  ? 'bg-[var(--surface)] text-[var(--text)] font-semibold border border-[var(--border)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                billingCycle === 'annual'
                  ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] font-semibold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <span>Annual</span>
              <span className="text-[11px] font-mono opacity-90">Save 17%</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-3">
            <button
              type="button"
              onClick={() => setPaymentMethod('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                paymentMethod === 'card'
                  ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>Card</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('momo_mtn')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                paymentMethod === 'momo_mtn'
                  ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>MTN MoMo</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('momo_airtel')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                paymentMethod === 'momo_airtel'
                  ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              <span>Airtel Money</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('license')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                paymentMethod === 'license'
                  ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] border-[#1F3D2B] dark:border-[#C9A227]'
                  : 'bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border-strong)] hover:bg-[var(--surface-muted)]'
              }`}
            >
              <Key className="w-4 h-4" />
              <span>License key</span>
            </button>
          </div>

          <form onSubmit={handleCheckout} className="space-y-4">
            {paymentMethod === 'card' && (
              <div className="space-y-3 bg-[var(--surface-muted)] p-4 rounded-lg border border-[var(--border)]">
                <div>
                  <label className="field-label">Cardholder full name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Wanjivwa Siwale"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    className="field-input text-sm"
                  />
                </div>
                <div>
                  <label className="field-label">Card number (Visa / Mastercard)</label>
                  <input
                    type="text"
                    required
                    placeholder="4000 1234 5678 9010"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="field-input text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="field-label">Expiry (MM/YY)</label>
                    <input
                      type="text"
                      required
                      placeholder="12/28"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="field-input text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="field-label">Security code (CVC)</label>
                    <input
                      type="password"
                      required
                      placeholder="123"
                      maxLength={4}
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="field-input text-sm font-mono tabular-nums"
                    />
                  </div>
                </div>
              </div>
            )}

            {(paymentMethod === 'momo_mtn' || paymentMethod === 'momo_airtel') && (
              <div className="space-y-3 bg-[var(--surface-muted)] p-4 rounded-lg border border-[var(--border)]">
                <p className="text-xs font-medium text-[var(--text)]">
                  Direct push prompt ({paymentMethod === 'momo_mtn' ? 'MTN MoMo' : 'Airtel Money'})
                </p>
                <div>
                  <label className="field-label">Subscriber phone number (Zambia)</label>
                  <input
                    type="tel"
                    required
                    placeholder={paymentMethod === 'momo_mtn' ? '096X XXX XXX' : '097X XXX XXX'}
                    value={phoneMomo}
                    onChange={(e) => setPhoneMomo(e.target.value)}
                    className="field-input text-sm font-mono tabular-nums"
                  />
                  <p className="text-xs text-[var(--text-subtle)] mt-1 tabular-nums">
                    A USSD PIN prompt will be sent to your handset to authorize ZMW{' '}
                    {currentAmountZMW.toLocaleString()}.
                  </p>
                </div>
                <div>
                  <label className="field-label">Reference ID (optional)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if left blank"
                    value={momoRef}
                    onChange={(e) => setMomoRef(e.target.value)}
                    className="field-input text-sm font-mono"
                  />
                </div>
              </div>
            )}

            {paymentMethod === 'license' && (
              <div className="space-y-2 bg-[var(--surface-muted)] p-4 rounded-lg border border-[var(--border)]">
                <label className="field-label">Product license key</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="SENT-XXXX-XXXX-XXXX"
                    value={licenseKeyInput}
                    onChange={(e) => setLicenseKeyInput(e.target.value.toUpperCase())}
                    className="field-input text-sm font-mono uppercase tracking-wider !pl-9"
                  />
                  <Key className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                </div>
              </div>
            )}

            {txError && (
              <div className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-3 rounded-md border border-[rgba(var(--danger-rgb),0.28)] flex items-center gap-2" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{txError}</span>
              </div>
            )}

            {txSuccess && (
              <div className="text-xs text-[var(--accent-hover)] dark:text-[#34D399] bg-[var(--accent-soft)] p-3 rounded-md border border-[rgba(var(--accent-rgb),0.28)] flex items-center gap-2" role="status">
                <CheckCircle className="w-4 h-4 shrink-0 text-[var(--accent-text)]" />
                <span>{txSuccess}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-[var(--text-muted)] tabular-nums">
                Total:{' '}
                <span className="font-semibold text-[var(--text)]">
                  ZMW {currentAmountZMW.toLocaleString()} (~${currentAmountUSD})
                </span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-secondary text-xs flex-1 sm:flex-none"
                  disabled={isProcessing}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="btn-primary text-xs flex-1 sm:flex-none"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Processing…</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span className="tabular-nums">
                        {paymentMethod === 'license'
                          ? 'Activate license key'
                          : `Pay ZMW ${currentAmountZMW.toLocaleString()}`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
