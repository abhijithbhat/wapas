import { useContext, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { liveCopy } from './live-copy.ts'
import { languages, type Language } from '../languages.ts'
import { recordingConsent, voiceCopy } from '../voice.ts'
import { voiceProblem } from './voice-feedback.tsx'
import { VoiceContext } from './voice.tsx'
import { maxText, type Room, type Target } from '../room.ts'
import { questionRate, questionSeconds } from '../question-audio.ts'
import { capture, microphone, type CaptureError } from './capture.ts'
import { LanguageChoice } from './controls.tsx'
import { copy } from './copy.ts'
import { questionCopy } from './question-copy.ts'

type Phase = 'ready' | 'opening' | 'recording' | 'preparing' | 'review' | 'pending'
type Job = { abort: AbortController; release: AbortController; hold: boolean; start: number }
type Clip = Uint8Array<ArrayBuffer>
type Props = {
  hosted: boolean
  delivery?: { target?: Target; draftVersion?: number; blocked: boolean; sent: () => void } | undefined
  room: Room
  locale: Language
  language: Language
  permission: string | null
  change: (language: Language) => void
  nextAttempt: () => number
  edit: (text?: string, sample?: boolean, detected?: Language) => void
  cancel: () => void
}

async function recognize(room: Room, permission: string, attempt: number, language: Language | 'unknown',
  clip: Clip, signal: AbortSignal) {
  const res = await fetch('/api/transcribe', {
    method: 'POST', redirect: 'error', cache: 'no-store',
    headers: {
      'Content-Type': 'audio/wav', Authorization: 'Bearer ' + permission, 'X-Room': room.roomId,
      'X-Generation': String(room.generation), 'X-Attempt': String(attempt), 'X-Language': language,
    },
    body: clip, signal: AbortSignal.any([signal, AbortSignal.timeout(27_000)]),
  })
  if (!res.ok) throw new Error(res.headers.get('X-Wapas-Issue') ?? '')
  const { transcript, language: detected } = await res.json()
  if (typeof transcript !== 'string' || !transcript.trim() || transcript.length > maxText) throw new Error()
  const result = language === 'unknown' ? languages.find(l => l.code === detected)?.code : language
  if (!result) throw new Error()
  return { transcript, language: result }
}

export function QuestionMic({ hosted, delivery, room, locale, language, permission, change, nextAttempt, edit, cancel }: Props) {
  // A Practice recording can never turn into an upload if the operator changes mode.
  const link = useContext(VoiceContext)
  const v = voiceCopy[locale]
  const [sharing, setSharing] = useState(false)
  const [sending, setSending] = useState(false)
  const [unavailable, setUnavailable] = useState('')
  const action = useRef<AbortController | null>(null)
  const [auto, setAuto] = useState(hosted)
  const [grant] = useState(permission)
  const [format] = useState(microphone)
  const [consent, setConsent] = useState(false)
  const [phase, setPhase] = useState<Phase>('ready')
  const [error, setError] = useState<CaptureError | 'failed' | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const job = useRef<Job | null>(null)
  const clip = useRef<Clip | null>(null)
  const preview = useRef<HTMLAudioElement | null>(null)
  const t = questionCopy[locale]
  const holding = useRef<number | 'keyboard' | null>(null)

  function stopPreview() {
    const audio = preview.current
    preview.current = null
    if (audio) {
      audio.onended = audio.onerror = null
      audio.pause()
      URL.revokeObjectURL(audio.src)
      audio.removeAttribute('src')
      audio.load()
    }
  }
  function clear() {
    action.current?.abort()
    action.current = null
    const current = job.current
    job.current = null
    holding.current = null
    current?.abort.abort()
    stopPreview()
    clip.current?.fill(0)
    clip.current = null
  }
  function reset() {
    clear()
    setPhase('ready')
    setPlaying(false)
    setError(null)
    setSharing(false)
    setUnavailable('')
    setSending(false)
  }
  function discard() {
    clear()
    cancel()
  }
  useLayoutEffect(() => clear, [])
  const leave = useEffectEvent(() => {
    if (job.current) discard()
  })
  useEffect(() => {
    const hidden = () => { if (document.hidden) leave() }
    window.addEventListener('pagehide', leave)
    window.addEventListener('offline', leave)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('offline', leave)
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  useEffect(() => {
    if (phase !== 'recording') return
    const timer = setInterval(() => {
      const start = job.current?.start
      if (start) setElapsed(Math.min(questionSeconds, Math.floor((performance.now() - start) / 1000)))
    }, 250)
    return () => clearInterval(timer)
  }, [phase])
  // On the last permitted upload the server can return to Practice just before
  // the HTTP response arrives. Only that response can finish the pending job.
  const changed = permission !== grant
  useLayoutEffect(() => {
    if (changed && phase !== 'pending') clear()
  }, [changed, phase])

  async function start(hold: boolean) {
    if (job.current || !consent || phase !== 'ready' || changed || !grant || document.hidden) return
    const current = { abort: new AbortController(), release: new AbortController(), hold, start: 0 }
    job.current = current
    setPhase('opening')
    setElapsed(0)
    try {
      const bytes = await capture(format, current.abort.signal, current.release.signal, () => {
        current.start = performance.now()
        setPhase('recording')
      }, () => {
        holding.current = null
        setPhase('preparing')
      })
      if (job.current !== current) {
        bytes?.fill(0)
        return
      }
      if (!bytes) {
        reset()
        setError('empty')
        return
      }
      clip.current = bytes
      const audio = new Audio()
      preview.current = audio
      audio.src = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }))
      audio.onended = () => setPlaying(false)
      audio.onerror = () => { reset(); setError('unsupported') }
      setPhase('review')
    } catch (err) {
      if (job.current !== current) return
      reset()
      setError(err instanceof DOMException && err.name === 'NotAllowedError' ? 'denied' : 'unavailable')
    }
  }
  function stop() {
    const current = job.current
    if (!current) return
    if (!current.start) discard()
    else current.release.abort()
  }
  function release(id: number | 'keyboard', cancelled = false) {
    if (holding.current !== id) return
    holding.current = null
    if (cancelled) discard()
    else stop()
  }
  async function listen() {
    const audio = preview.current
    if (!audio) return
    if (playing) { audio.pause(); setPlaying(false); return }
    try {
      await audio.play()
      if (preview.current === audio) setPlaying(true)
    } catch {
      if (preview.current === audio) { reset(); setError('unsupported') }
    }
  }
  // A new turn pauses the reviewed clip. It never changes its destination.
  useLayoutEffect(() => {
    if (action.current) {
      action.current.abort()
      action.current = null
      setSending(false)
      setPhase('review')
    }
  }, [room.generation, link?.guest.grant, delivery?.blocked])

  async function upload(send: boolean) {
    const bytes = clip.current
    if (!link || !delivery || delivery.blocked || action.current || !bytes || phase !== 'review') return
    const abort = new AbortController()
    action.current = abort
    preview.current?.pause()
    setPlaying(false)
    setSending(send)
    setPhase('pending')
    setUnavailable('')
    try {
      const res = await link.post({
        op: send ? 'send' : 'draft', language, auto, target: delivery.target, draftVersion: delivery.draftVersion,
        ...(send && { process: sharing }),
      }, abort.signal, bytes)
      const result = send ? null : await res.json()
      if (abort.signal.aborted) return
      action.current = null
      clear()
      if (send) delivery.sent()
      else edit(result.transcript, false, result.language)
    } catch (error) {
      if (abort.signal.aborted) return
      action.current = null
      setPhase('review')
      setSending(false)
      setUnavailable(voiceProblem(error, locale))
    }
  }

  async function confirm() {
    if (delivery?.target) return upload(false)
    const current = job.current
    const bytes = clip.current
    if (!current || !bytes || !grant || changed || phase !== 'review') return
    preview.current?.pause()
    setPlaying(false)
    setUnavailable('')
    setPhase('pending')
    try {
      const sample = grant === 'practice'
      const result = sample ? { transcript: questionCopy[language].fixture, language }
        : await recognize(room, grant, nextAttempt(), auto ? 'unknown' : language, bytes, current.abort.signal)
      if (job.current !== current) return
      clear()
      edit(result.transcript, sample, result.language)
    } catch (error) {
      if (job.current !== current) return
      if (delivery) {
        setPhase('review')
        setUnavailable(voiceProblem(error, locale))
      } else {
        reset()
        setError('failed')
      }
    }
  }
  const problem = error ?? (changed && phase !== 'pending' ? 'failed' : !grant ? 'unavailable'
    : format === 'unsupported' || format === 'insecure' ? format : null)
  const active = phase === 'opening' || phase === 'recording'
  const hold = active && job.current?.hold
  return <div className="stack mic">
    {problem ? <>
      <p className="notice" role="alert">{t[problem]}</p>
      {!changed && grant && error && <button className="outline" onClick={reset}>{t.retry}</button>}
    </> : <>
      {hosted && <label className="listen">
        <input type="checkbox" checked={auto} disabled={phase !== 'ready' && phase !== 'review'}
          onChange={e => setAuto(e.target.checked)}/>
        <span>{liveCopy[locale].auto}</span>
      </label>}
      {!auto && <div className="row">
        <strong>{t.language}</strong>
        <LanguageChoice value={language} label={t.language} disabled={phase !== 'ready' && phase !== 'review'} change={change} />
      </div>}
      {delivery && <small>{v.privacy}</small>}
      {(!link || link.live) && <small>{link ? v.consent : grant === 'practice' ? t.practice : t.live}</small>}
      {(phase === 'ready' || active) && <>
        {!auto && <small>{t.mixed}</small>}
        <label className="listen">
          <input type="checkbox" checked={consent} disabled={active} onChange={e => setConsent(e.target.checked)} />
          <span>{delivery ? recordingConsent[locale] : t.consent}</span>
        </label>
        <div className="choices">
          <button className="hold" disabled={!consent || (active && !hold)}
            onContextMenu={e => e.preventDefault()}
            onPointerDown={e => {
              if (e.button !== 0 || !e.isPrimary || job.current) return
              e.currentTarget.setPointerCapture(e.pointerId)
              holding.current = e.pointerId
              void start(true)
            }}
            onPointerUp={e => release(e.pointerId)}
            onPointerCancel={e => release(e.pointerId, true)}
            onLostPointerCapture={e => release(e.pointerId, true)}
            onKeyDown={e => {
              if (![' ', 'Enter'].includes(e.key)) return
              e.preventDefault()
              if (e.repeat || job.current) return
              holding.current = 'keyboard'
              void start(true)
            }}
            onKeyUp={e => { if ([' ', 'Enter'].includes(e.key)) release('keyboard') }}
            onBlur={() => release('keyboard', true)}>{t.hold}</button>
          <button className="outline" disabled={!consent || !!hold}
            onClick={() => active ? stop() : void start(false)}>{active && !hold ? t.stop : t.start}</button>
        </div>
      </>}
      {phase !== 'ready' && <div role="status" className="mic-status">
        <strong>{sending ? v.sending : t[phase]}</strong>
        {phase === 'recording' && <span role="timer" aria-live="off">{elapsed} / {questionSeconds} s</span>}
        {phase === 'review' && clip.current && <span>{((clip.current.length - 44) / (2 * questionRate)).toFixed(1)} s</span>}
      </div>}
      {phase === 'review' && <>
        <div className="choices">
          <button className="outline" onClick={listen}>{playing ? t.pause : t.listen}</button>
          <button className="outline" onClick={reset}>{unavailable ? v.record : t.retry}</button>
        </div>
        {unavailable && <small role="alert">{unavailable}</small>}
        {delivery && <>
          <label className="listen">
            <input type="checkbox" checked={sharing} onChange={e => setSharing(e.target.checked)}/>
            {v.share}
          </label>
          <button disabled={delivery.blocked} onClick={() => upload(true)}>{v.send}</button>
        </>}
        {(!link || link.live) && <button disabled={delivery?.blocked} onClick={confirm}>
          {grant === 'practice' ? t.example : unavailable ? t.retry + ' · ' + t.transcribe : t.transcribe}
        </button>}
      </>}
    </>}
    <div className="row">
      <button className="quiet" disabled={sending} onClick={discard}>{copy[locale].cancel}</button>
      <button className="secondary" disabled={sending} onClick={() => { clear(); edit() }}>{t.type}</button>
    </div>
  </div>
}
