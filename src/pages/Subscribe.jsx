import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext.jsx'
import { Check, KeyRound, CheckCircle, CreditCard } from 'lucide-react'
import { SubscriptionBillingManager } from '../components/SubscriptionBillingManager'

const PLANS = [
  {
    id: 'individual_plus',
    name: 'Individual Plus',
    tag: 'Priority E-Health',
    monthlyZMW: 95,
    annualZMW: 950,
    blurb: 'Extended family cloud sync, priority clinician support desk, and offline visit summary exports.',
    features: [
      'Extended family & Under-5 health vault cloud sync',
      'Unlimited AI Doctor consultations & personal triage history',
      'Vitals, blood pressure, BMI & immunization schedule cloud logs',
      'Priority support desk responses',
    ],
  },
  {
    id: 'pro',
    name: 'Pro researcher',
    tag: 'Officials & Researchers',
    monthlyZMW: 350,
    annualZMW: 3500,
    blurb: 'Outbreak trajectory graphs, CSV exports, and multi-turn epidemiology assistance (official roles).',
    features: [
      'Full E-Health + adaptive outbreak forecasting tools',
      'CSV export of daily outbreak forecast time series',
      'Interactive trajectory and R_eff(t) charts',
      'Multi-turn epidemiology and policy assistant',
    ],
  },
  {
    id: 'district',
    name: 'District / NGO license',
    tag: 'Multi-campus',
    monthlyZMW: 2200,
    annualZMW: 22000,
    blurb: 'Everything in Pro, sized for health ministries, NGOs, and regional surveillance offices.',
    features: [
      'Everything in Pro researcher',
      'Automated analytical briefs and intervention summaries',
      'Saved cloud simulation run history',
      'Multi-campus institution presets and district reporting',
    ],
  },
]

export default function Subscribe() {
  const { isSubscribed, profile, isAdmin, canAccessPredictor } = useAuth()
  const [billingOpen, setBillingOpen] = useState(false)
  const [checkoutPlan, setCheckoutPlan] = useState(canAccessPredictor ? 'pro' : 'individual_plus')
  const [cycle, setCycle] = useState('annual')

  function openCheckout(planId) {
    setCheckoutPlan(planId)
    setBillingOpen(true)
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
      <SubscriptionBillingManager
        isOpen={billingOpen}
        onClose={() => setBillingOpen(false)}
        defaultPlan={checkoutPlan}
        featureContext={canAccessPredictor ? 'Pro forecasting features' : 'Individual Plus features'}
      />

      <div className="mb-10">
        <h1 className="font-display font-normal text-3xl sm:text-4xl tracking-tight text-[var(--text)]">
          Sentinel membership
        </h1>
        <p className="text-[var(--text-muted)] text-sm max-w-prose mt-2">
          Core E-Health care is free for individuals. Upgrade to Individual Plus for priority
          family support, or choose a Pro/District plan for verified health officials, NGOs, and
          researchers.
        </p>
      </div>

      {isSubscribed ? (
        <div className="field-card p-8 bg-[var(--accent-soft)] border-[rgba(var(--accent-rgb),0.28)]">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-[var(--accent-text)] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display font-normal text-xl text-[var(--text)]">
                Active Sentinel license
              </h2>
              <p className="text-[var(--text-muted)] text-sm mt-1">
                Your membership is active through{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {profile?.subscription_expiry
                    ? new Date(profile.subscription_expiry).toLocaleDateString()
                    : 'Active'}
                </span>
                .
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/doctor" className="btn-primary text-xs">
                  Open AI Doctor
                </Link>
                <Link to="/services" className="btn-secondary text-xs">
                  E-Health services
                </Link>
                {(canAccessPredictor || isAdmin) && (
                  <>
                    <Link to="/institutional/simulate" className="btn-secondary text-xs">
                      Open forecast simulator
                    </Link>
                    <Link to="/institutional/history" className="btn-secondary text-xs">
                      View saved runs
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="flex justify-start mb-6">
            <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  cycle === 'monthly' ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCycle('annual')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  cycle === 'annual' ? 'bg-[#1F3D2B] dark:bg-[#C9A227] text-[#EDE6DB] dark:text-[#132319] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                Annual (2 months free)
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan) => (
              <div key={plan.id} className="field-card p-6 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-mono font-semibold text-[var(--text)]">
                    {plan.name}
                  </span>
                  <span className="text-[11px] bg-[var(--surface-muted)] text-[var(--text-muted)] px-2 py-0.5 rounded font-mono shrink-0">
                    {plan.tag}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-2 tabular-nums">
                  <span className="font-display font-normal text-3xl text-[var(--text)]">
                    K{(cycle === 'annual' ? plan.annualZMW : plan.monthlyZMW).toLocaleString()}
                  </span>
                  <span className="text-[var(--text-subtle)] font-mono text-xs">
                    / {cycle === 'annual' ? 'year' : 'mo'}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] mb-5">{plan.blurb}</p>

                <div className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2 text-xs text-[var(--text)]">
                      <Check className="w-4 h-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => openCheckout(plan.id)}
                  className="btn-primary text-xs w-full tabular-nums"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    Select {plan.name} (K{(cycle === 'annual' ? plan.annualZMW : plan.monthlyZMW).toLocaleString()}/{cycle === 'annual' ? 'yr' : 'mo'})
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-prose">
              Note: Adaptive outbreak forecasting plans require a verified Health Official, NGO, or
              Researcher account role. Mobile money payments and license keys are supported.
            </p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link to={`/subscribe/pay?plan=${checkoutPlan}&cycle=${cycle}`} className="btn-secondary text-xs">
                <span>Manual MoMo receipt</span>
              </Link>
              <Link to="/redeem" className="btn-secondary text-xs">
                <KeyRound className="w-4 h-4" />
                <span>Redeem license key</span>
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
