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
          <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-neutral-950">
            Simulation history
          </h1>
          <p className="text-sm text-neutral-600 mt-1">
            Saved SEIRD runs associated with your account.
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
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700" role="alert">
          {error}
        </div>
      )}

      {runs === null ? (
        <div className="p-12 text-center text-neutral-600 text-sm flex items-center justify-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-700" />
          <span>Loading saved runs…</span>
        </div>
      ) : runs.length === 0 ? (
        <div className="field-card p-12 text-center text-neutral-600 text-sm space-y-3">
          <div className="w-10 h-10 rounded-md bg-neutral-100 mx-auto flex items-center justify-center text-neutral-700">
            <Activity className="w-5 h-5" />
          </div>
          <p className="font-display font-semibold text-neutral-950 text-base">
            No saved simulations yet
          </p>
          <p className="text-xs text-neutral-600 max-w-sm mx-auto">
            Configure disease parameters and execute a run in the simulator to save it to your
            history.
          </p>
          <Link to="/institutional/simulate" className="btn-primary text-xs inline-flex mt-2">
            <span>Open simulator</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="field-card divide-y divide-neutral-200 overflow-hidden">
          {runs.map((run) => (
            <div
              key={run.id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-neutral-50 transition-colors"
            >
              <Link to={`/institutional/history/${run.id}`} className="flex-1 min-w-[240px] group">
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-base text-neutral-950 group-hover:text-emerald-700 transition-colors">
                    {run.disease} — {run.location}
                  </span>
                  <span className="text-[11px] font-mono uppercase bg-neutral-100 px-1.5 py-0.5 rounded text-neutral-700">
                    {run.method || 'rk4'}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-neutral-500 mt-1">
                  {new Date(run.created_at).toLocaleString()} · N = {Number(run.population).toLocaleString()} · {run.days} days
                </div>
              </Link>

              <div className="flex items-center gap-6 text-xs font-mono tabular-nums">
                <div>
                  <span className="text-[11px] text-neutral-500 block">R₀</span>
                  <span className="font-semibold text-neutral-950">
                    {Number(run.r0 || 0).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-neutral-500 block">Peak (I)</span>
                  <span className="font-semibold text-neutral-950">
                    {Number(run.peak_infected || 0).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-neutral-500 block">Deaths</span>
                  <span className="font-semibold text-red-700">
                    {Number(run.total_deaths || 0).toLocaleString()}
                  </span>
                </div>

                <button
                  onClick={() => handleDelete(run.id)}
                  disabled={deletingId === run.id}
                  className="p-1.5 text-neutral-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors disabled:opacity-50"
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
