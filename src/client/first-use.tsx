import { useEffect, useRef, useState } from 'react'
import { htmlLang, languages, type Language } from '../languages.ts'
import { practiceQuestions } from '../translation.ts'
import { Arrow, LanguageChoice } from './controls.tsx'
import { copy } from './copy.ts'
import { FamilyArt } from './family-art.tsx'
import { voiceCopy } from '../voice.ts'
import { firstUse } from './first-use-copy.ts'
import { questionCopy } from './question-copy.ts'
import { Story } from './story.tsx'
import { translationCopy } from './translation-copy.ts'
import './first-use.css'

export type Entry = {
  locale: Language
  publicRooms?: boolean
  start: () => void
  working: boolean
  unavailable: boolean
  how: () => void
}

function How({ locale, close, publicRooms }: { locale: Language; close: () => void; publicRooms: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const t = firstUse[locale]
  const tr = translationCopy[locale]
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog className="guide" aria-labelledby="guide-title" ref={dialog} onClose={close}>
    <div className="row">
      <h2 id="guide-title">{t.how}</h2>
      <button className="quiet" onClick={() => dialog.current?.close()}>{t.close} <span aria-hidden="true">×</span></button>
    </div>
    <h3>{copy[locale].practice}</h3>
    <p>{t.local}</p>
    <p>{t.translate}</p>
    {publicRooms ? <>
      <h3>{voiceCopy[locale].enable}</h3>
      <p>{voiceCopy[locale].consent}</p>
      <p>{voiceCopy[locale].privacy}</p>
    </> : <><p>{t.permission}</p>
    <div className="example-note">
      <strong>{tr.practice}</strong>
      {languages.filter(({ code }) => ['kn-IN', 'ml-IN', 'en-IN', locale].includes(code)).map(({ code }) => <p lang={htmlLang(code)} key={code}>{practiceQuestions[0]![code]}</p>)}
      <strong>{t.path}</strong>
      <p>{questionCopy[locale].examples} → {copy[locale].confirm} → {tr.reading} → {tr.example}</p>
    </div>
    <p>{t.evidence}</p>
    <h3>{t.live}</h3></>}
    <ol>{[t.hear, t.suggest, t.speak, ...(publicRooms ? [] : [t.voice])].map(line => <li key={line}>{line}</li>)}</ol>
    <p>{t.unavailable}</p>
    <small>{t.rooms}</small>
  </dialog>
}

function Landing({ locale, publicRooms, working, unavailable, start, experience, how }: Entry & { experience: () => void }) {
  const t = firstUse[locale]
  const room = copy[locale]
  return <main className="landing">
    <div className="opening">
      <h1>{t.headline} <span>{t.still} <em>{t.last}</em></span></h1>
      <p>{t.intro} <strong>{t.dilemma}</strong></p>
    </div>
    <FamilyArt locale={locale} label={t.art}/>
    <div className="entry-actions">
      {publicRooms && <button className="experience" disabled={working} onClick={start}>
        {working ? room.connecting : t.start} <Arrow/>
      </button>}
      <div className="try">
        <button className={publicRooms ? 'text-link' : 'experience'} onClick={experience} disabled={working} aria-describedby="pace">
          <svg viewBox="0 0 26 26" width="25" height="25" aria-hidden="true">
            <circle cx="13" cy="13" r="11"/><path fill="currentColor" stroke="none" d="m10 7.75 8.5 5.25-8.5 5.25Z"/>
          </svg>
          {publicRooms ? voiceCopy[locale].example : t.try}
        </button>
        <small id="pace">{room.practice} · {t.duration}<span>{t.off}</span></small>
      </div>
      {!publicRooms && <button className="text-link" disabled={working} onClick={start}>
        {working ? room.connecting : t.start} <Arrow/>
      </button>}
      {unavailable && <p className="notice" role="alert">{room.unavailable}</p>}
    </div>
    <div className="footnote">
      <div className="service-note">
        <button className="text-link" onClick={how}>
          <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.5"/>
          </svg>{t.how}
        </button>
      </div>
      <p><strong>{t.link}</strong> {t.join}</p>
    </div>
  </main>
}

export function FirstUse(props: Omit<Entry, 'how'> & {
  brand: React.ReactNode
  change: (locale: Language) => void
}) {
  const { brand, locale, change, start, working } = props
  const [example, setExample] = useState(false)
  const [guide, setGuide] = useState(false)
  const t = copy[locale]
  const how = () => setGuide(true)
  return <div className="first-use">
    <header>
      {brand}
      <LanguageChoice label={t.locale} value={locale} change={change}/>
      {example
        ? <button className="quiet" disabled={working} onClick={() => {
            setExample(false)
            requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.experience')?.focus())
          }}>{t.home}</button>
        : <button className="create" disabled={working} onClick={start} aria-describedby="room-duration">
            {t.create}<Arrow/>
          </button>}
      {!example && <span className="sr-only" id="room-duration">{t.temporary}</span>}
    </header>
    {example ? <Story {...props} how={how} guideOpen={guide}/>
      : <Landing {...props} experience={() => setExample(true)} how={how}/>}
    {guide && <How publicRooms={!!props.publicRooms} locale={locale} close={() => setGuide(false)}/>}
  </div>
}
