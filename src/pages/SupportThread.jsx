import React, { useEffect, useState, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { addSupportMessage, updateSupportThreadStatus } from '../lib/firestoreDb.js'
import { db, doc, onSnapshot, collection, query, where } from '../lib/firebase.js'
import { useAuth } from '../lib/AuthContext.jsx'
import { ArrowLeft, Send } from 'lucide-react'

export default function SupportThread() {
  const { id } = useParams()
  const { user, profile, isAdmin } = useAuth()
  const [thread, setThread] = useState(undefined)
  const [messages, setMessages] = useState([])
  const [reply, setReply] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    const threadRef = doc(db, 'support_threads', id)
    const unsubscribe = onSnapshot(
      threadRef,
      (snap) => {
        if (!snap.exists()) {
          setError('Ticket not found.')
          setThread(null)
          return
        }
        setThread({ id: snap.id, ...snap.data() })
      },
      (err) => {
        setError(err.message || 'Failed to load thread')
        setThread(null)
      }
    )
    return () => unsubscribe()
  }, [id])

  useEffect(() => {
    const msgsRef = collection(db, 'support_messages')
    const q = query(msgsRef, where('thread_id', '==', id))
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const msgs = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
        setMessages(msgs)
      },
      (err) => setError(err.message || 'Failed to load messages')
    )
    return () => unsubscribe()
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages.length])

  const handleReply = async (e) => {
    e.preventDefault()
    if (!reply.trim() || !user) return
    setSending(true)
    try {
      await addSupportMessage(id, user.uid, reply.trim(), profile?.username || user.email)
      setReply('')
    } catch (err) {
      setError(err.message || 'Failed to send reply')
    } finally {
      setSending(false)
    }
  }

  const toggleStatus = async () => {
    if (!thread) return
    const next = thread.status === 'open' ? 'closed' : 'open'
    try {
      await updateSupportThreadStatus(id, next)
    } catch (err) {
      setError(err.message || 'Failed to toggle status')
    }
  }

  if (thread === undefined)
    return <p className="text-center py-16 text-neutral-600 font-mono text-sm">Loading ticket…</p>
  if (thread === null)
    return <p className="text-center py-16 text-red-700 text-sm">{error || 'Ticket not found.'}</p>

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <Link
        to={isAdmin ? '/admin' : '/support'}
        className="text-xs font-mono text-neutral-600 hover:text-neutral-950 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to tickets</span>
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 mb-6">
        <div>
          <h1 className="font-display font-bold text-2xl text-neutral-950">{thread.subject}</h1>
          <p className="text-xs font-mono text-neutral-500 mt-1">
            Category: {thread.category || 'General'} · Status:{' '}
            <span
              className={`font-semibold uppercase ${
                thread.status === 'open' ? 'text-emerald-700' : 'text-neutral-600'
              }`}
            >
              {thread.status}
            </span>
          </p>
        </div>
        {isAdmin && (
          <button onClick={toggleStatus} className="btn-secondary text-xs py-1.5 px-3">
            Mark as {thread.status === 'open' ? 'closed' : 'open'}
          </button>
        )}
      </div>

      <div className="field-card divide-y divide-neutral-200 mb-6 overflow-hidden">
        {messages.map((m) => {
          const isSenderAdmin =
            m.sender_email === 'wanjivwasiwale@gmail.com' ||
            m.sender_email === 'admin@sentinel.org' ||
            m.sender === 'user-demo-admin-1'
          return (
            <div
              key={m.id}
              className={`p-4 ${isSenderAdmin ? 'bg-neutral-50' : 'bg-white'}`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-neutral-950">
                    {m.sender_email || 'User'}
                  </span>
                  {isSenderAdmin && (
                    <span className="text-[11px] font-mono px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                      Staff
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-neutral-500">
                  {new Date(m.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-neutral-800 whitespace-pre-line leading-relaxed font-body max-w-prose">
                {m.body}
              </p>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {thread.status === 'open' ? (
        <form onSubmit={handleReply} className="field-card p-4 space-y-3">
          <label className="field-label">Post a reply</label>
          <textarea
            required
            rows={3}
            className="field-input text-sm"
            placeholder="Write your response…"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
          {error && <p className="text-xs text-red-700" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={sending || !reply.trim()}
            className="btn-primary text-xs"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? 'Sending…' : 'Send reply'}</span>
          </button>
        </form>
      ) : (
        <div className="p-4 bg-neutral-100 border border-neutral-200 rounded-md text-xs font-mono text-neutral-600 text-center">
          This support thread has been resolved and closed.
        </div>
      )}
    </div>
  )
}
