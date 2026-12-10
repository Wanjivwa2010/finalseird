import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSimulationRunById } from '../lib/firestoreDb.js'
import { generateSummary } from '../lib/engine.js'
import { useAuth } from '../lib/AuthContext.jsx'
import SeirdChart from '../components/SeirdChart.jsx'
import { GeminiChat } from '../components/GeminiChat.jsx'
import { ArrowLeft, MessageSquare, RefreshCw } from 'lucide-react'

export default function RunDetail() {
  const { id } = useParams()
  const { isSubscribed } = useAuth()
  const [run, setRun] = useState(undefined)
  const [error, setError] = useState('')
  const [showAi, setShowAi] = useState(false)

  useEffect(() => {
    let active = true
    getSimulationRunById(id)
      .then((data) => {
        if (!active) return
        if (!data) {
          setError('Simulation run not found.')
          setRun(null)
        } else {
          setRun(data)
        }
      })
      .catch((err) => {
        if (!active) return
        setError(err.message)
        setRun(null)
      })
    return () => {
      active = false
    }
  }, [id])

  if (run === undefined)
    return (
      <div className="text-center py-20 text-neutral-600 font-mono text-sm flex items-center justify-center gap-2">
        <RefreshCw className="w-4 h-4 animate-spin text-emerald-700" />
        <span>Loading simulation…</span>
      </div>
    )

  if (run === null)
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <p className="text-red-700 bg-red-50 p-4 rounded-md border border-red-200 text-sm">
          {error || 'Run not found.'}
        </p>
        <Link to="/institutional/history" className="btn-secondary text-xs inline-flex mt-4">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to history</span>
        </Link>
      </div>
    )

  const result = run.results_json || run

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between gap-4 mb-4">
        <Link
          to="/institutional/history"
          className="text-xs font-mono text-neutral-600 hover:text-neutral-950 inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to history</span>
        </Link>
        <button
          type="button"
          onClick={() => setShowAi((prev) => !prev)}
          className={showAi ? 'btn-primary text-xs py-1.5 px-3' : 'btn-secondary text-xs py-1.5 px-3'}
        >
          <MessageSquare className="w-4 h-4" />
          <span>{showAi ? 'Hide assistant' : 'Analyze with assistant'}</span>
        </button>
      </div>

      <div className="mb-6">
        <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-950">
          {run.disease} — {run.location}
        </h1>
        <p className="text-xs font-mono tabular-nums text-neutral-500 mt-1">
          {new Date(run.created_at).toLocaleString()} · Method: {(run.method || 'rk4').toUpperCase()}
        </p>
      </div>

      {showAi && (
        <div className="mb-8">
          <GeminiChat
            simulationContext={{
              ...result,
              disease: result.disease ?? run.disease,
              population: result.population ?? run.population,
              r0: result.r0 ?? run.r0,
              beta: result.beta ?? run.beta,
              gamma: result.gamma ?? run.gamma,
              mu: result.mu ?? run.mu,
            }}
          />
        </div>
      )}

      <div className="field-card p-5 mb-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-neutral-200 rounded-md divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
          <Stat label="R₀" value={Number(run.r0 || 0).toFixed(2)} />
          <Stat label="Population" value={Number(run.population || 0).toLocaleString()} />
          <Stat
            label="Peak active (I)"
            value={Number(result.peak_infected || 0).toLocaleString()}
          />
          <Stat
            label="Total infected"
            value={Number(result.total_infected || 0).toLocaleString()}
          />
          <Stat
            label="Fatalities"
            value={Number(result.total_deaths || 0).toLocaleString()}
          />
        </div>
        <SeirdChart result={result} />
      </div>

      <div className="field-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-base text-neutral-950">Analytical brief</h2>
          <span className="text-xs font-mono text-neutral-500">SEIRD summary</span>
        </div>
        {isSubscribed ? (
          <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-line bg-neutral-50 p-4 rounded-md border border-neutral-200 font-body max-w-prose">
            {generateSummary(result)}
          </p>
        ) : (
          <div className="text-sm text-neutral-700 bg-neutral-50 p-4 rounded-md border border-neutral-200">
            <p className="mb-3 max-w-prose">
              Detailed analytical briefs are included with an active membership.
            </p>
            <Link to="/subscribe" className="btn-primary text-xs">
              View membership plans
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="p-3">
      <div className="font-mono text-[11px] text-neutral-500">{label}</div>
      <div className="font-display text-lg font-bold tabular-nums text-neutral-950 mt-0.5">
        {value}
      </div>
    </div>
  )
}
