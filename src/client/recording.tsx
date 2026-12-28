import { useLayoutEffect, useRef, useState } from 'react'
import { htmlLang, type Language } from '../languages.ts'
import { copy } from './copy.ts'
import { recordingCopy } from './recording-copy.ts'
import recording from './sunday-kn.wav?url'

export function RecordingLabel({ locale }: { locale: Language }) {
  const t = recordingCopy[locale]
  return <>
    {locale !== 'kn-IN' && <span className="gloss" lang={htmlLang(locale)}>{t.meaning}</span>}
    <small id="recording-label">{t.voice} · <span lang="en">Chaitra</span></small>
  </>
}

type Mode = 'play' | 'pause' | 'resume' | 'replay' | 'failed'

type Playback = { clip: HTMLAudioElement; paused: boolean }

function release(ref: { current: Playback | null }) {
  const clip = ref.current?.clip
  if (!clip) return
  ref.current = null
  clip.onerror = clip.onended = null
  clip.pause()
  clip.removeAttribute('src')
  clip.load()
}

// Mounted only for the approved receipt. Leaving the screen also cancels
// a pending load. No media element or request until a deliberate Play.
export function Recording({ locale, questionId }: { locale: Language; questionId: string }) {
  const t = recordingCopy[locale]
  const [mode, setMode] = useState<Mode>('play')
  const audio = useRef<Playback | null>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    function leave() {
      release(audio)
      setMode('play')
    }
    function visibility() { if (document.hidden) leave() }
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', leave)
      release(audio)
    }
  }, [])

  function stop() {
    release(audio)
    setMode('play')
    toggle.current?.focus({ preventScroll: true })
  }

  function change(clicks: number) {
    if (document.hidden || (!audio.current && clicks > 1)) return
    if (audio.current && !audio.current.paused) {
      audio.current.paused = true
      audio.current.clip.pause()
      setMode('resume')
      return
    }
    const clip = audio.current?.clip ?? document.createElement('audio')
    // Each Resume supersedes the previous play promise, even on the same element.
    const attempt = { clip, paused: false }
    audio.current = attempt
    function finish(result: 'replay' | 'failed') {
      if (audio.current !== attempt) return
      release(audio)
      setMode(result)
    }
    clip.onended = () => finish('replay')
    clip.onerror = () => finish('failed')
    if (!clip.src) clip.src = recording
    setMode('pause')
    void clip.play().catch(() => {
      if (!attempt.paused) finish('failed')
    })
  }
  const active = mode === 'pause' || mode === 'resume'
  return <div className="recording">
    <RecordingLabel locale={locale}/>
    <div className="sample-actions">
      <button ref={toggle} onClick={event => change(event.detail)} aria-describedby={'q-' + questionId + ' recorded-words recording-label'}>
        <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
          <path fill="currentColor" stroke="none" d={mode === 'pause' ? 'M4 3h4v14H4zM12 3h4v14h-4z' : 'M5 2l13 8-13 8Z'}/>
        </svg>
        {mode === 'play' || mode === 'failed' ? copy[locale].play : t[mode]}
      </button>
      <button disabled={!active} onClick={stop}>{t.stop}</button>
    </div>
    <span role="status">{mode === 'failed' && t.failed}</span>
  </div>
}
