import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getUserSimulationRuns, deleteSimulationRun } from '../lib/firestoreDb.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { Activity, Trash2, ArrowRight, PlusCircle, RefreshCw } from 'lucide-react'

export default function History() {
  const { user, isAdmin } = useAuth()
  const [runs, setRuns] = useState(null)
  const [error, setError] = useState('')
  const [deletingId, setDeletingId] = useState(null)

  const loadRuns = async () => {
    if (!user) return
    try {
      setError('')
      const data = await getUserSimulationRuns(user.uid, isAdmin)
      setRuns(data)
    } catch (err) {
      console.error('Fetch runs error:', err)
      setError(err.message || 'Failed to fetch history')
    }
  }

  useEffect(() => {
    loadRuns()
  }, [user?.uid, isAdmin])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this simulation run?')) return
    setDeletingId(id)
    try {
      await deleteSimulationRun(id)
      setRuns((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setError(err.message || 'Failed to delete run')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
            Simulation history
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Saved outbreak forecast runs associated with your account.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadRuns} className="btn-secondary text-xs">
            <RefreshCw className="w-4 h-4" />
            <span>Refresh</span>
          </button>
          <Link to="/institutional/simulate" className="btn-primary text-xs">
            <PlusCircle className="w-4 h-4" />
            <span>New simulation</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-[var(--danger-soft)] border border-[rgba(var(--danger-rgb),0.28)] rounded-md text-xs text-[var(--danger)]" role="alert">
          {error}
        </div>
      )}

      {runs === null ? (
        <div className="p-12 text-center text-[var(--text-muted)] text-sm flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-[var(--accent-text)]" />
          <span>Loading saved runs…</span>
        </div>
      ) : runs.length === 0 ? (
        <div className="field-card p-12 text-center text-[var(--text-muted)] text-sm space-y-3">
          <div className="w-10 h-10 rounded-md bg-[var(--surface-muted)] mx-auto flex items-center justify-center text-[var(--text-muted)]">
            <Activity className="w-5 h-5" />
          </div>
          <p className="font-display font-semibold text-[var(--text)] text-base">
            No saved simulations yet
          </p>
          <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            Configure disease parameters and execute a run in the simulator to save it to your
            history.
          </p>
          <Link to="/institutional/simulate" className="btn-primary text-xs inline-flex mt-2">
            <span>Open simulator</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="field-card divide-y divide-[var(--border)] overflow-hidden">
          {runs.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors"
            >
              <Link to={`/institutional/history/${run.id}`} className="flex-1 min-w-[240px] group">
                <div className="flex items-center gap-2">
                  <span className="font-display font-normal text-base text-[var(--text)] group-hover:text-[var(--accent-text)] transition-colors">
                    {run.disease} — {run.location}
                  </span>
                  <span className="text-[11px] font-mono uppercase bg-[var(--surface-muted)] px-1.5 py-0.5 rounded text-[var(--text-muted)]">
                    {run.method || 'rk4'}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-[var(--text-subtle)] mt-1">
                  {new Date(run.created_at).toLocaleString()} · N = {Number(run.population).toLocaleString()} · {run.days} days
                </div>
              </Link>

              <div className="flex items-center gap-6 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-[11px] text-[var(--text-subtle)] block">R₀</span>
                  <span className="font-semibold text-[var(--text)]">
                    {Number(run.r0 || 0).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-subtle)] block">Peak (I)</span>
                  <span className="font-semibold text-[var(--text)]">
                    {Number(run.peak_infected || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[var(--text-subtle)] block">Deaths</span>
                  <span className="font-semibold text-[var(--danger)]">
                    {Number(run.total_deaths || 0).toLocaleString()}
                  </span>
                </div>

                <button
                  onClick={() => handleDelete(run.id)}
                  disabled={deletingId === run.id}
                  className="p-1.5 text-neutral-400 hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] rounded-md transition-colors disabled:opacity-50"
                  title="Delete run"
                  aria-label="Delete run"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
