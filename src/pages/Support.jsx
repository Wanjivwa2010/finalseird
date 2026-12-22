import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { createSupportThread } from '../lib/firestoreDb.js'
import { db, collection, query, where, onSnapshot } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { Clock } from 'lucide-react'

export default function Support() {
  const { user, profile, isAdmin } = useAuth()
  const [threads, setThreads] = useState(null)
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('General')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) return
    const threadsRef = collection(db, 'support_threads')
    const q = isAdmin ? threadsRef : query(threadsRef, where('user_id', '==', user.uid))

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const data = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0))
        setThreads(data)
      },
      (err) => {
        console.error('Support threads listener error:', err)
        setError(err.message || 'Failed to load tickets')
      }
    )

    return () => unsubscribe()
  }, [user?.uid, isAdmin])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setCreating(true)

    try {
      const thread = await createSupportThread(
        user.uid,
        subject,
        category,
        body,
        profile?.email || user.email
      )
      setSubject('')
      setBody('')
      navigate(`/support/${thread.id}`)
    } catch (err) {
      setError(err.message || 'Failed to submit ticket')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display font-normal text-2xl sm:text-3xl tracking-tight text-[var(--text)]">
          Support desk
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Submit district inquiries, calibration questions, or payment verification requests.
        </p>
      </div>

      <div className="grid md:grid-cols-[1fr_340px] gap-8">
        <div>
          <h2 className="font-display font-normal text-base text-[var(--text)] mb-3">
            Your tickets
          </h2>

          {threads === null ? (
            <p className="text-sm font-mono text-[var(--text-muted)]">Loading tickets…</p>
          ) : threads.length === 0 ? (
            <div className="field-card p-8 text-center text-[var(--text-muted)] text-sm">
              No tickets submitted yet. Use the form to open a ticket.
            </div>
          ) : (
            <div className="field-card divide-y divide-[var(--border)] overflow-hidden">
              {threads.map((t) => (
                <Link
                  key={t.id}
                  to={`/support/${t.id}`}
                  className="flex items-center justify-between p-4 hover:bg-[var(--surface-muted)] transition-colors gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[var(--text)] flex items-center gap-2 flex-wrap">
                      <span className="truncate">{t.subject}</span>
                      <span className="text-[11px] font-mono text-[var(--text-muted)] bg-[var(--surface-muted)] px-1.5 py-0.5 rounded">
                        {t.category || 'General'}
                      </span>
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[var(--text-subtle)] mt-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 shrink-0" />
                      <span>{new Date(t.updated_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-mono uppercase px-2 py-0.5 rounded shrink-0 ${
                      t.status === 'open'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-hover)] dark:text-[#34D399] border border-[rgba(var(--accent-rgb),0.28)] font-medium'
                        : 'bg-[var(--surface-muted)] text-[var(--text-muted)]'
                    }`}
                  >
                    {t.status}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="font-display font-normal text-base text-[var(--text)] mb-3">
            Open new ticket
          </h2>
          <form onSubmit={handleCreate} className="field-card p-5 space-y-4">
            <div>
              <label className="field-label">Category</label>
              <select
                className="field-input text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="General">General inquiry</option>
                <option value="Role Verification">Health Official / NGO / Researcher verification</option>
                <option value="Billing & License">Billing & product key</option>
                <option value="E-Health Feedback">E-Health services & directory</option>
                <option value="Forecast Model">Outbreak forecasting model support</option>
              </select>
            </div>

            <div>
              <label className="field-label">Subject</label>
              <input
                required
                className="field-input text-sm"
                placeholder="e.g. Official role verification or payment confirmation"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Message</label>
              <textarea
                required
                rows={5}
                className="field-input text-sm"
                placeholder="Describe your request or issue…"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] p-2.5 rounded-md border border-[rgba(var(--danger-rgb),0.28)]" role="alert">
                {error}
              </p>
            )}

            <button type="submit" disabled={creating} className="btn-primary w-full text-xs">
              {creating ? 'Submitting…' : 'Submit ticket'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
