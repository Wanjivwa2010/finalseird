// Streams chat completions from the server-side AI proxy (/api/ai/*).
// Never exposes API keys in the browser; throws on offline/unconfigured/timeout/HTTP errors
// so callers can gracefully fall back to the built-in offline clinical engine.

import { getApiUrl } from './apiBase'

const FIRST_CHUNK_TIMEOUT_MS = 20000
const IDLE_CHUNK_TIMEOUT_MS = 15000

export async function streamSentinelAI({ endpoint, payload, onChunk, signal }) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('offline')
  }

  const localController = new AbortController()
  let timedOut = false

  const abortFromCaller = () => localController.abort()
  if (signal) {
    if (signal.aborted) {
      const abortErr = new Error('Aborted')
      abortErr.name = 'AbortError'
      throw abortErr
    }
    signal.addEventListener('abort', abortFromCaller, { once: true })
  }

  let timeoutId = setTimeout(() => {
    timedOut = true
    localController.abort()
  }, FIRST_CHUNK_TIMEOUT_MS)

  const resetIdleTimer = (ms) => {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => {
      timedOut = true
      localController.abort()
    }, ms)
  }

  try {
    let res
    let lastNetworkErr = null
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        res = await fetch(getApiUrl(endpoint), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream, application/json',
          },
          body: JSON.stringify({ ...payload, stream: true }),
          signal: localController.signal,
        })
        if (res.ok || (res.status !== 502 && res.status !== 503 && res.status !== 504)) {
          break
        }
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450))
        }
      } catch (fetchErr) {
        if (localController.signal.aborted || timedOut || fetchErr?.name === 'AbortError') {
          throw fetchErr
        }
        lastNetworkErr = fetchErr
        if (attempt === 0 && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          await new Promise((r) => setTimeout(r, 450))
          continue
        }
        throw fetchErr
      }
    }

    if (!res) {
      throw lastNetworkErr || new Error('Network unreachable')
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      const err = new Error(errData?.error || `HTTP ${res.status}`)
      err.status = res.status
      throw err
    }

    const contentType = res.headers.get('content-type') || ''
    if (!contentType.includes('text/event-stream') || !res.body) {
      const data = await res.json()
      if (!data?.reply) {
        throw new Error(data?.error || 'Empty AI response')
      }
      if (onChunk) onChunk(data.reply)
      return { reply: data.reply, model: data.model || 'AI' }
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    let model = 'AI'

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        resetIdleTimer(IDLE_CHUNK_TIMEOUT_MS)
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const rawLine of lines) {
          const line = rawLine.trim()
          if (!line.startsWith('data:')) continue
          const dataStr = line.slice(5).trim()
          if (!dataStr || dataStr === '[DONE]') continue
          let evt
          try {
            evt = JSON.parse(dataStr)
          } catch {
            continue
          }
          if (evt.type === 'meta' && evt.model) {
            model = evt.model
          } else if (evt.type === 'chunk' && typeof evt.text === 'string') {
            fullText += evt.text
            if (onChunk) onChunk(fullText)
          } else if (evt.type === 'done') {
            if (evt.model) model = evt.model
            if (typeof evt.reply === 'string' && evt.reply.length > fullText.length) {
              fullText = evt.reply
              if (onChunk) onChunk(fullText)
            }
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'Stream error')
          }
        }
      }
    } finally {
      reader.releaseLock?.()
    }

    if (!fullText.trim()) {
      throw new Error('AI returned an empty response')
    }

    return { reply: fullText, model }
  } catch (err) {
    if (timedOut) {
      throw new Error('AI response timed out')
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
    if (signal) {
      signal.removeEventListener('abort', abortFromCaller)
    }
  }
}
