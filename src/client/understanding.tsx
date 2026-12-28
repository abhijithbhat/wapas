import { useLayoutEffect, useRef, useState } from 'react'
import { htmlLang, type Language } from '../languages.ts'
import { checkable, type Original, type Reply, type Understanding } from '../protocol.ts'
import { maxText, type Room } from '../room.ts'
import { candidate, practiceTranslation, type Preview } from '../translation.ts'
import { LanguageChoice } from './controls.tsx'
import type { ReadCheck } from './session.ts'
import { translationCopy } from './translation-copy.ts'
import { understandingCopy } from './understanding-copy.ts'
import './understanding.css'

type Context = { locale: Language; original: Original }
type CheckProps = { locale: Language; check: Understanding }

export function QuotedMessage({ original, locale }: Context) {
  return <div className="check-quote">
    {original.kind === 'reply' && <p lang={htmlLang(original.source.language)}>{original.source.text}</p>}
    <small>{understandingCopy[locale].reference}</small>
    <p lang={htmlLang(original.language)}>{original.text}</p>
  </div>
}

export function Meaning({ check, locale, family = false }: CheckProps & { family?: boolean }) {
  return <div className="check-meaning">
    <small>{family ? understandingCopy[locale].label : understandingCopy[locale].interpretation}</small>
    <p lang={htmlLang(check.language)}>{check.text}</p>
  </div>
}

export function CheckRecord({ check, locale, room, replies, reopen }: CheckProps & {
  room: Room; replies: readonly Reply[]; reopen?: (() => void) | undefined
}) {
  const c = understandingCopy[locale]
  const clarified = replies.some(r => r.kind === 'clarification' && r.checkId === check.id)
  const changed = !checkable(room, replies, check.originalId)
  return <div className="check-record">
    <small>{c.title}</small>
    <p lang={htmlLang(check.language)}>{check.text}</p>
    <div role="status">
      {check.moment && <p>{c.moment}</p>}
      {check.confirmed && <strong>{c.confirmed}</strong>}
      {clarified ? <strong>{c.clarified}</strong> : changed ? <p>{c.changed}</p>
        : !check.confirmed && <strong>{c.pending}</strong>}
    </div>
    {reopen && !changed && !check.confirmed &&
      <button className="quiet" onClick={reopen}>{c.reopen}</button>}
  </div>
}

function PrivateReading({ check, locale, live, allowed, readCheck }: CheckProps & {
  live: boolean; allowed: boolean; readCheck: ReadCheck
}) {
  const c = understandingCopy[locale]
  const t = translationCopy[locale]
  const [language, choose] = useState(locale)
  const [preview, setPreview] = useState<Preview | null>(null)
  const job = useRef<AbortController | null>(null)
  useLayoutEffect(() => () => job.current?.abort(), [])
  const enabled = !live || allowed
  async function translate() {
    if (!enabled || job.current || language === check.language) return
    const controller = new AbortController()
    job.current = controller
    const words = { input: check.text, source: check.language, target: language }
    setPreview({ language, text: '', origin: 'loading' })
    const output = live ? await readCheck(check.id, language, controller.signal) : practiceTranslation(words)
    if (controller.signal.aborted) return
    job.current = null
    const text = output && candidate(words, output)
    setPreview(text ? { language, text, origin: live ? 'provider' : 'practice' }
      : { language, text: '', origin: 'unavailable' })
  }
  function reset() {
    job.current?.abort()
    job.current = null
    setPreview(null)
  }
  return <details className="check-reader" onToggle={e => { if (!e.currentTarget.open) reset() }}>
    <summary>{c.read}</summary>
    <div className="stack">
      <div className="row">
        <strong>{c.reading}</strong>
        <LanguageChoice label={c.read} value={language} change={value => { reset(); choose(value) }}/>
      </div>
      {language === check.language ? <small>{t.same}</small> : <>
        <small role="status">{t[preview?.origin ?? (enabled ? 'manual' : 'unavailable')]}</small>
        {enabled && !preview?.text && <>
          {live && <small>{t.share}</small>}
          <button className="secondary" disabled={preview?.origin === 'loading'} onClick={translate}>
            {live ? t.translate : t.example}
          </button>
        </>}
        <textarea id={'check-note-' + check.id} aria-label={c.reading} lang={htmlLang(language)}
          maxLength={maxText} placeholder={t.manual} value={preview?.text ?? ''}
          onChange={event => {
            reset()
            setPreview({ language, text: event.target.value, origin: 'manual' })
          }}/>
      </>}
    </div>
  </details>
}

export function CheckRequest({ original, check, locale, disabled, live, allowed, readCheck,
  respond, clarify, dismiss, canClarify }: CheckProps & Context & {
  disabled: boolean; canClarify: boolean; live: boolean; allowed: boolean; readCheck: ReadCheck
  respond: (action: 'moment' | 'confirm') => void; clarify: () => void; dismiss: () => void
}) {
  const c = understandingCopy[locale]
  const id = 'meaning-' + check.id
  return <section className="panel stack check-request" tabIndex={-1} id={'request-' + check.id}
    onClickCapture={event => { if (event.detail > 1) event.stopPropagation() }}
    aria-labelledby={'check-title-' + check.id}>
    <div className="row">
      <h2 id={'check-title-' + check.id}>{c.incoming}</h2>
      <button className="quiet" onClick={dismiss}>{c.dismiss}</button>
    </div>
    <div id={id} className="check-context">
      <QuotedMessage original={original} locale={locale}/>
      <Meaning check={check} locale={locale}/>
    </div>
    <PrivateReading check={check} locale={locale} live={live} allowed={allowed} readCheck={readCheck}/>
    <div className="choices">
      <button className="outline" aria-describedby={id} disabled={disabled} onClick={() => respond('confirm')}>{c.right}</button>
      <button className="secondary" aria-describedby={id} disabled={disabled || !canClarify} onClick={clarify}>{c.clarify}</button>
    </div>
    {check.moment ? <small>{c.moment} · {c.pending}</small>
      : <button className="quiet" disabled={disabled} aria-describedby={id} onClick={() => respond('moment')}>{c.moment}</button>}
  </section>
}
