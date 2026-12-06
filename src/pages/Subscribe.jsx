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
    blurb: 'SEIRD trajectory graphs, CSV exports, and multi-turn epidemiology assistance (official roles).',
    features: [
      'Full E-Health + institutional SEIRD modeling tools',
      'CSV export of daily SEIRD compartment time series',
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
  const { isSubscribed, profile, isAdmin } = useAuth()
  const [billingOpen, setBillingOpen] = useState(false)
  const [checkoutPlan, setCheckoutPlan] = useState(isAdmin ? 'pro' : 'individual_plus')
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
        featureContext={isAdmin ? 'Pro modeling features' : 'Individual Plus features'}
      />

      <div className="mb-10">
        <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-neutral-950">
          Sentinel membership
        </h1>
        <p className="text-neutral-600 text-sm max-w-prose mt-2">
          Core E-Health care is free for individuals. Upgrade to Individual Plus for priority
          family support, or choose a Pro/District plan for verified health officials, NGOs, and
          researchers.
        </p>
      </div>

      {isSubscribed ? (
        <div className="field-card p-8 bg-emerald-50/60 border-emerald-200">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display font-bold text-xl text-neutral-950">
                Active Sentinel license
              </h2>
              <p className="text-neutral-700 text-sm mt-1">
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
                {isAdmin && (
                  <>
                    <Link to="/institutional/simulate" className="btn-secondary text-xs">
                      Open simulator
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
            <div className="inline-flex rounded-md border border-neutral-200 bg-white p-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  cycle === 'monthly' ? 'bg-emerald-700 text-white font-semibold' : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCycle('annual')}
                className={`px-3 py-1.5 rounded transition-colors ${
                  cycle === 'annual' ? 'bg-emerald-700 text-white font-semibold' : 'text-neutral-600 hover:text-neutral-950'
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
                  <span className="text-xs font-mono font-semibold text-neutral-950">
                    {plan.name}
                  </span>
                  <span className="text-[11px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded font-mono shrink-0">
                    {plan.tag}
                  </span>
                </div>

                <div className="flex items-baseline gap-1 mb-2 tabular-nums">
                  <span className="font-display font-bold text-3xl text-neutral-950">
                    K{(cycle === 'annual' ? plan.annualZMW : plan.monthlyZMW).toLocaleString()}
                  </span>
                  <span className="text-neutral-500 font-mono text-xs">
                    / {cycle === 'annual' ? 'year' : 'mo'}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 mb-5">{plan.blurb}</p>

                <div className="space-y-2.5 mb-6 flex-1">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-2 text-xs text-neutral-800">
                      <Check className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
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

          <div className="mt-8 pt-6 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-neutral-600 leading-relaxed max-w-prose">
              Note: Predictive SEIRD modeling plans require a verified Health Official, NGO, or
              Researcher account role. Mobile money payments and license keys are supported.
            </p>
            <Link to="/redeem" className="btn-secondary text-xs shrink-0">
              <KeyRound className="w-4 h-4" />
              <span>Redeem license key</span>
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
