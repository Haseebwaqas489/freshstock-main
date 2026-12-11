import { useCallback, useEffect, useRef, useState } from 'react'

// Voice input for Talk2Bill, with two engines:
//
// 1. Browser speech recognition (Web Speech API): used on your own deployment
//    (GitHub Pages, Netlify, localhost). Chrome, Edge and Safari support it, Firefox
//    does not. Chrome sends audio to Google's speech service, so it needs internet,
//    an https page and microphone permission. No API key is involved.
//
// 2. Claude dictation: used when FreshStock runs as a claude.ai artifact, where the
//    page is sandboxed and cannot open the microphone itself. The platform listens
//    and hands the page the words. It is only present inside Claude (window.claude).

const Rec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
const inClaude = () => typeof window !== 'undefined' && typeof window.claude?.use === 'function'

const BROWSER_ERRORS = {
  'not-allowed': 'denied',
  'service-not-allowed': 'denied',
  'no-speech': 'noSpeech',
  'audio-capture': 'noMic',
  network: 'network',
}

const DICTATION_ERRORS = {
  not_granted: 'denied',
  unavailable: 'unavailable',
  rate_limited: 'busy',
  upstream_error: 'generic',
}

export function useSpeech({ lang, onResult }) {
  const [status, setStatus] = useState('idle') // idle | listening | error
  const [interim, setInterim] = useState('')
  const [error, setError] = useState(null)
  const [dict, setDict] = useState(null) // Claude dictation namespace, when available
  const rec = useRef(null)
  const finals = useRef([])
  const failed = useRef(false)
  const spoken = useRef('')
  const cb = useRef(onResult)
  cb.current = onResult
  const langRef = useRef(lang)
  langRef.current = lang

  // Look for Claude dictation once; outside Claude this does nothing
  useEffect(() => {
    if (!inClaude()) return
    let alive = true
    window.claude.use('dictation').then((d) => alive && d && setDict(d)).catch(() => {})
    return () => { alive = false }
  }, [])

  // Wire the dictation events
  useEffect(() => {
    if (!dict) return
    const offs = [
      dict.onPartial(({ text }) => setInterim((spoken.current + ' ' + text).trim())),
      dict.onFinal(({ text }) => {
        spoken.current = (spoken.current + text).trim()
        setInterim(spoken.current)
      }),
      dict.onState(({ state, reason }) => {
        if (state === 'starting' || state === 'listening' || state === 'finishing') {
          setStatus('listening')
          return
        }
        // Back to idle: hand over what was said
        const text = spoken.current.trim()
        spoken.current = ''
        const code = DICTATION_ERRORS[reason] || (reason && !['stopped', 'viewer_stopped', 'hidden', 'time_limit', 'dismissed'].includes(reason) ? 'generic' : null)
        if (code) {
          setError(code === 'unavailable' && langRef.current === 'ur-PK' ? 'urUnavailable' : code)
          setStatus('error')
        } else {
          setStatus('idle')
        }
        if (text) cb.current([text])
      }),
    ]
    return () => {
      offs.forEach((off) => off?.())
      if (dict.active?.()) dict.stop().catch(() => {})
    }
  }, [dict])

  useEffect(() => () => rec.current?.abort(), [])

  const startBrowser = useCallback(async () => {
    if (!window.isSecureContext) { setError('insecure'); setStatus('error'); return }
    // A permission already denied in the browser fails silently on some phones: say so up front
    try {
      const p = await navigator.permissions?.query({ name: 'microphone' })
      if (p?.state === 'denied') { setError(inClaude() ? 'preview' : 'denied'); setStatus('error'); return }
    } catch {}

    rec.current?.abort()
    const r = new Rec()
    r.lang = langRef.current
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 3
    finals.current = []
    failed.current = false

    r.onresult = (e) => {
      let live = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) {
          // Keep every alternative so the screen can pick the one that matches the most products
          finals.current.push(Array.from(res, (alt) => alt.transcript.trim()))
        } else {
          live += res[0].transcript
        }
      }
      setInterim(live || finals.current.map((f) => f[0]).join(' '))
    }
    r.onerror = (e) => {
      if (e.error === 'aborted') return
      failed.current = true
      const code = BROWSER_ERRORS[e.error] || 'generic'
      // Inside a sandboxed preview the browser always refuses the microphone
      setError(code === 'denied' && inClaude() ? 'preview' : code)
      setStatus('error')
    }
    r.onend = () => {
      rec.current = null
      if (!failed.current) setStatus('idle')
      if (finals.current.length) {
        const rest = finals.current.slice(1).map((f) => f[0]).join(' ')
        const alts = finals.current[0].map((a) => `${a} ${rest}`.trim())
        finals.current = []
        cb.current(alts)
      }
    }
    rec.current = r
    try {
      r.start()
      setStatus('listening')
    } catch {
      setError('generic')
      setStatus('error')
    }
  }, [])

  // Must run straight from the click: dictation refuses a start after an await
  const start = useCallback(() => {
    setInterim('')
    setError(null)
    if (dict) {
      spoken.current = ''
      setStatus('listening')
      const options = langRef.current === 'ur-PK' ? { language: 'ur' } : undefined
      dict.start(options).catch((e) => {
        if (e?.code === 'stopped') return
        if (e?.code === 'dismissed') { setStatus('idle'); return }
        const code = DICTATION_ERRORS[e?.code] || 'generic'
        setError(code === 'unavailable' && options ? 'urUnavailable' : code)
        setStatus('error')
      })
      return
    }
    if (!Rec) return
    startBrowser()
  }, [dict, startBrowser])

  const stop = useCallback(() => {
    if (dict) { dict.stop().catch(() => {}); return }
    rec.current?.stop()
  }, [dict])

  const reset = useCallback(() => { setError(null); setStatus('idle'); setInterim('') }, [])

  return { supported: Boolean(Rec) || Boolean(dict), engine: dict ? 'claude' : 'browser', status, interim, error, start, stop, reset }
}
