import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { type Operation, processingProblem, VoiceFailure, voiceProblem, Wording } from './voice-feedback.tsx'
import type { SpeakerGender } from '../translation.ts'
import type { Guest, Role, VoiceNote } from '../protocol.ts'
import { at, maxText, type Room } from '../room.ts'
import { htmlLang, languageInfo, languages, speakable, type Language } from '../languages.ts'
import { originalOnly, processConsent, voiceCopy } from '../voice.ts'
import { LanguageChoice } from './controls.tsx'
import { copy } from './copy.ts'
import { recordingCopy } from './recording-copy.ts'
import { translationCopy } from './translation-copy.ts'
import { questionCopy } from './question-copy.ts'

export function channel(guest: Guest, role: Role, room: Room, live: boolean, connected: boolean,
  attempt: () => number) {
  async function post(data: object, signal: AbortSignal, clip?: Uint8Array<ArrayBuffer>) {
    if (!connected) throw new Error()
    const body = JSON.stringify({ ...at(room), attempt: attempt(), ...data })
    const response = await fetch('/api/voice', {
      method: 'POST', redirect: 'error', cache: 'no-store',
      headers: { Authorization: 'Bearer ' + guest.grant,
        ...(clip ? { 'Content-Type': 'audio/wav', 'X-Voice': body } : { 'Content-Type': 'application/json' }) },
      body: clip ?? body, signal: AbortSignal.any([signal, AbortSignal.timeout(32_000)]),
    })
    if (!response.ok) throw new VoiceFailure(response)
    return response
  }
  return { guest, live, role, room, connected, post }
}
export const VoiceContext = createContext<ReturnType<typeof channel> | null>(null)

export function preferred(kind: 'read' | 'listen', fallback: Language) {
  try {
    const value = sessionStorage.getItem('wapas.' + kind)
    return languages.find(l => l.code === value)?.code ?? fallback
  } catch { return fallback }
}
export function rememberPreference(kind: 'read' | 'listen', language: Language) {
  try { sessionStorage.setItem('wapas.' + kind, language) } catch { /* Optional tab preference. */ }
}

export function Speaker({ language, speaker, choose, locale, busy = false }: {
  language: Language; speaker: string; choose: (id: string) => void; locale: Language; busy?: boolean
}) {
  return <label className="row">{copy[locale].synthetic}
    <select lang="en" disabled={busy} value={speaker} onChange={e => choose(e.target.value)}>
      {languageInfo(language).voices.map(v => <option key={v.speaker} value={v.speaker}>{v.name}</option>)}
    </select>
  </label>
}

// Only a deliberate gesture can start audio. Drop the object URL and stop
// the element on interruption, changed grant, disconnect or unmount.
function Player({ id, seconds, generated, label, locale }: {
  id?: string; seconds?: number; generated?: Blob; label: string; locale: Language
}) {
  const link = useContext(VoiceContext)
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(seconds ?? 0)
  const [phase, setPhase] = useState<'ready'|'loading'|'playing'|'paused'|'ended'|'error'>('ready')
  const audio = useRef<HTMLAudioElement | null>(null)
  const task = useRef<AbortController | null>(null)
  const t = recordingCopy[locale]
  useLayoutEffect(() => () => {
    task.current?.abort()
    const element = audio.current
    if (!element) return
    element.pause()
    URL.revokeObjectURL(element.src)
    element.removeAttribute('src')
    element.load()
  }, [])
  async function play() {
    if (!link?.connected || !audio.current || phase === 'loading') return
    const element = audio.current
    if (phase === 'playing') {
      element.pause()
      return
    }
    const abort = new AbortController()
    task.current = abort
    setPhase('loading')
    try {
      if (!element.src) {
        const blob = generated ?? await (await link.post({ op: 'read', id }, abort.signal)).blob()
        if (abort.signal.aborted) return
        element.src = URL.createObjectURL(blob)
      }
      for (const other of document.querySelectorAll<HTMLAudioElement>('.voice-player audio')) {
        if (other !== element && !other.paused) other.pause()
      }
      if (element.ended) element.currentTime = 0
      await element.play()
    } catch (error) {
      if (abort.signal.aborted) return
      if (error instanceof DOMException && error.name === 'AbortError' && element.paused && element.src) setPhase('paused')
      else setPhase('error')
    }
  }
  return <div className="voice-player stack">
    <audio ref={audio} preload="none" onPlaying={() => setPhase('playing')}
      onPause={e => setPhase(e.currentTarget.ended ? 'ended' : 'paused')}
      onEnded={() => setPhase('ended')} onTimeUpdate={e => setPosition(e.currentTarget.currentTime)}
      onDurationChange={e => { if (Number.isFinite(e.currentTarget.duration)) setDuration(e.currentTarget.duration) }}/>
    <div className="row">
      <button disabled={!link?.connected || phase === 'loading'} onClick={play}>
        {phase === 'playing' ? t.pause : phase === 'paused' ? t.resume : phase === 'ended' ? t.replay : label}
      </button>
      <span>{position.toFixed(1)} / {duration.toFixed(1)} s</span>
    </div>
    <progress aria-label={label} value={position} max={duration || 1}/>
    {phase === 'error' && <small role="alert">{copy[locale].playFailed}</small>}
  </div>
}

type Reading = { transcript: string; language: Language; target?: Language; text?: string }
function Assistance({ note, locale }: { note: VoiceNote; locale: Language }) {
  const link = useContext(VoiceContext)!
  const t = voiceCopy[locale]
  const mic = questionCopy[locale]
  const tr = translationCopy[locale]
  const [consent, setConsent] = useState(false)
  const [read, setRead] = useState(() => preferred('read', locale))
  const [listen, setListen] = useState(() => preferred('listen', locale))
  const [speaker, choose] = useState<string>(() => languageInfo(listen).voices[0].speaker)
  const [result, setResult] = useState<Reading | null>(null)
  const [sound, setSound] = useState<Blob | null>(null)
  const [busy, setBusy] = useState('')
  const [failed, setFailed] = useState('')
  const [source, setSource] = useState<Language | 'unknown'>()
  const [retry, setRetry] = useState(false)
  const job = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => job.current?.abort(), [])
  async function process(target?: Language, voice?: string) {
    if (!consent || job.current || !link.live) return
    const request = new AbortController()
    job.current = request
    const base = { op: 'process', id: note.id, consent: true, source }
    let step: Operation = 'saaras'
    async function words(language?: Language) {
      const res = await link.post({ ...base, target: language }, request.signal)
      const data: Reading = await res.json()
      request.signal.throwIfAborted()
      setResult(data)
    }
    setFailed('')
    setSound(null)
    try {
      if (!result) {
        setBusy(mic.pending)
        await words()
      }
      // Read then Listen for the same language already has a checked reading.
      // Synthesis still goes through the server, which rechecks the current grant.
      if (target && !(voice && result?.target === target && result.text)) {
        step = 'translate'
        setBusy(tr.loading)
        await words(target)
      }
      if (voice) {
        step = 'bulbul'
        setBusy(t.generating)
        const res = await link.post({ ...base, target, speaker: voice }, request.signal)
        const blob = await res.blob()
        request.signal.throwIfAborted()
        setSound(blob)
      }
    } catch (error) {
      if (!request.signal.aborted) {
        if (step === 'saaras') setRetry(true)
        setFailed(processingProblem(error, locale, step))
      }
    } finally {
      if (job.current === request) {
        setBusy('')
        job.current = null
      }
    }
  }
  if (!note.process) return <small>{originalOnly[locale]}</small>
  if (!link.live) return <small>Sarvam · {link.guest.status === 'limit' ? t.limit : t.consent}</small>
  if (link.room.input) return <small>{copy[locale].paused}</small>
  return <details className="voice-tools">
    <summary>{mic.transcribe} · {t.read} · {t.listen}</summary>
    <div className="stack">
      <label className="listen">
        <input type="checkbox" checked={consent} onChange={e => {
          setConsent(e.target.checked)
          job.current?.abort()
          setResult(null)
          setSource(undefined)
          setRetry(false)
          setFailed('')
          setSound(null)
        }}/>{processConsent[locale]}
      </label>
      {consent && <>
        {!result && retry && <label className="row">{mic.language}
          <select aria-label={mic.language} value={source ?? ''} disabled={!!busy} onChange={e => {
            const value = e.target.value
            setSource(value === 'unknown' ? value : languages.find(l => l.code === value)?.code)
          }}>
            <option value="">{tr.original}</option>
            <option value="unknown">{copy[locale].auto}</option>
            {languages.map(l => <option key={l.code} lang={htmlLang(l.code)} value={l.code}>
              {l.label}{l.code !== 'en-IN' && ' · ' + l.english}
            </option>)}
          </select>
        </label>}
        {!result && <button className="outline" disabled={!!busy} onClick={() => process()}>
          {retry ? mic.retry : mic.transcribe}
        </button>}
        {result && <div><small>{t.transcript} · <span lang={htmlLang(result.language)}>{languageInfo(result.language).label}</span></small><p lang={htmlLang(result.language)}>{result.transcript}</p></div>}
        <div className="row">
          <LanguageChoice label={t.read} value={read} disabled={!!busy} change={lang => {
            setRead(lang)
            rememberPreference('read', lang)
          }}/>
          <button className="secondary" disabled={!!busy} onClick={() => process(read)}>{t.read}</button>
        </div>
        {result?.text && <div><small>{tr.provider} · {languageInfo(result.target!).label}</small>
          <p lang={htmlLang(result.target)}>{result.text}</p></div>}
        <LanguageChoice label={t.listen} value={listen} disabled={!!busy} change={lang => {
          setListen(lang)
          rememberPreference('listen', lang)
          choose(languageInfo(lang).voices[0].speaker)
          setSound(null)
        }}/>
        <Speaker language={listen} locale={locale} busy={!!busy} speaker={speaker} choose={v => {
          choose(v)
          setSound(null)
        }}/>
        <button disabled={!!busy} onClick={() => process(listen, speaker)}>{t.listen}</button>
        {sound && <Player label={copy[locale].play} generated={sound} locale={locale}/>}
        {busy && <div className="row"><p role="status">{busy}</p>
          <button className="quiet" onClick={() => job.current?.abort()}>{copy[locale].cancel}</button>
        </div>}
        {failed && <small role="alert">{failed}</small>}
      </>}
    </div>
  </details>
}

export function ReceivedVoice({ note, locale }: { note: VoiceNote; locale: Language }) {
  const link = useContext(VoiceContext)
  if (!link?.connected) return null
  const speaker = note.speaker
  const name = languages.flatMap(l => [...l.voices]).find(v => v.speaker === speaker)?.name
  const t = voiceCopy[locale]
  return <div className="voice-note stack" key={note.id + link.guest.grant + link.room.generation}>
    {speaker && <strong>{copy[locale].synthetic} · {name}</strong>}
    <Player label={speaker ? copy[locale].play : t.play} locale={locale} seconds={note.seconds} id={note.id}/>
    {!speaker && <Assistance note={note} locale={locale}/>}
  </div>
}

export function FamilySpeech({ text, language, locale, busy, lock, sent, apply }: {
  text: string; language: Language; locale: Language; busy: boolean; lock: (busy: boolean) => void
  sent: () => void; apply: (text: string, language: Language) => void
}) {
  const link = useContext(VoiceContext)!
  const t = copy[locale]
  const tr = translationCopy[locale]
  const [speaker, choose] = useState<string>(() => languageInfo(language).voices[0].speaker)
  const [target, setTarget] = useState(language)
  const [translated, setTranslated] = useState('')
  const [pending, setPending] = useState('')
  const [failed, setFailed] = useState('')
  const [gender, setGender] = useState<SpeakerGender>()
  const job = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => {
    job.current?.abort()
    lock(false)
  }, [lock])
  useEffect(() => { setTranslated('') }, [text, target])
  async function run(speak: boolean) {
    if (job.current || !link.live || busy) return
    const abort = new AbortController()
    job.current = abort
    lock(true)
    setFailed('')
    setPending(speak ? voiceCopy[locale].generating : tr.loading)
    try {
      const response = await link.post(speak ? { op: 'speak', language, text, speaker }
        : { op: 'translate', language, target, text, gender }, abort.signal)
      abort.signal.throwIfAborted()
      if (speak) sent()
      else {
        const result = await response.json()
        if (!abort.signal.aborted) setTranslated(result.text)
      }
    } catch (error) {
      if (!abort.signal.aborted) setFailed(voiceProblem(error, locale))
    } finally {
      job.current = null
      setPending('')
      lock(false)
    }
  }
  return <div className="voice-tools stack">
    <details>
      <summary>{tr.written}</summary>
      <div className="stack">
        <LanguageChoice label={tr.written} disabled={busy} value={target} change={setTarget}/>
        {target !== language && <>
          <Wording locale={locale} disabled={busy || !!translated} value={gender} change={setGender}/>
          <button className="outline" disabled={busy} onClick={() => run(false)}>{tr.translate}</button>
          {translated && <>
            <textarea aria-label={tr.preview} lang={htmlLang(target)} value={translated} disabled={busy}
              maxLength={maxText} onChange={e => setTranslated(e.target.value)}/>
            <button disabled={busy || !translated.trim()} onClick={() => apply(translated, target)}>{tr.approve}</button>
          </>}
        </>}
      </div>
    </details>
    <Speaker language={language} locale={locale} speaker={speaker} choose={choose} busy={busy}/>
    <small>{t.voiceHelp}</small>
    <button disabled={busy || !speakable(text)} onClick={() => run(true)}>{t.speak}</button>
    {!speakable(text) && <small>{t.tooLong}</small>}
    {pending && <div className="row"><p role="status">{pending}</p>
      <button className="quiet" onClick={() => job.current?.abort()}>{t.cancel}</button>
    </div>}
    {failed && <p role="alert">{failed}</p>}
  </div>
}
