import { useRef, useState } from 'react'
import { htmlLang, languageInfo, languages, type Language } from '../languages.ts'
import type { TranslationPermission } from '../protocol.ts'
import { maxText } from '../room.ts'
import { checks, needsTranslation, readingQuestion, translationFor, verified, type Action, type Turn } from '../turn.ts'
import type { Profile, Purpose, SpeakerGender } from '../translation.ts'
import { LanguageChoice } from './controls.tsx'
import { copy } from './copy.ts'
import { Wording } from './voice-feedback.tsx'
import { preferred, rememberPreference } from './voice.tsx'
import { questionCopy } from './question-copy.ts'
import { liveCopy } from './live-copy.ts'
import { translationCopy } from './translation-copy.ts'

type Local = { state: Turn; act: (action: Action) => void; disabled: boolean }
type Controls = Local & {
  purpose: Purpose
  live: boolean
  translation: TranslationPermission | undefined
  guest: boolean
  hosted: boolean
  translate: (purpose: Purpose, reading?: Language, gender?: SpeakerGender) => void
  composing: (value: boolean) => void
}

function LanguageButtons({ label, language, change, disabled }: {
  label: string; language: Language; change: (value: Language) => void; disabled: boolean
}) {
  return <div className="choices languages" role="group" aria-label={label}>
    {languages.map(({ code, label, english }) =>
      <button key={code} lang={htmlLang(code)} className={code === language ? 'secondary' : 'outline'}
        disabled={disabled} aria-pressed={code === language} onClick={() => change(code)}>
        {label}{code !== 'en-IN' && <small lang="en-IN" aria-hidden="true">{english}</small>}
      </button>)}
  </div>
}

function Editor({ state, index, act, disabled, close }: Local & { index: number; close: () => void }) {
  const t = translationCopy[state.locale]
  const existing = state.profiles[index]
  const [label, setLabel] = useState(existing?.label ?? '')
  const [words, setWords] = useState<Profile['words']>(existing?.words ?? {})
  const [language, setLanguage] = useState(state.locale)
  const entry = words[language] ?? { address: '', phrases: [] }
  const valid = label.trim() && !state.profiles.some((p, i) => i !== index && p.label === label.trim())
  return <div className="stack profile-editor">
    <label>{t.name}
      <input value={label} autoComplete="off" disabled={!!existing} maxLength={48} onChange={e => setLabel(e.target.value)} />
    </label>
    <small>{t.phraseLanguage}</small>
    <LanguageChoice label={t.phraseLanguage} value={language} change={setLanguage} disabled={disabled} />
    <label>{t.address}
      <input value={entry.address} autoComplete="off" lang={htmlLang(language)} maxLength={48}
        onChange={e => setWords({ ...words, [language]: { ...entry, address: e.target.value } })} />
    </label>
    {[0, 1, 2].map(i => <label key={i}>{t.phrase} {i + 1}
      <input value={entry.phrases[i] ?? ''} lang={htmlLang(language)} autoComplete="off" maxLength={100}
        onChange={e => {
          const phrases = entry.phrases.slice()
          phrases[i] = e.target.value
          setWords({ ...words, [language]: { ...entry, phrases } })
        }} />
    </label>)}
    <div className="row">
      <button className="quiet" onClick={close}>{copy[state.locale].cancel}</button>
      <button disabled={disabled || !valid} onClick={() => {
        act({ type: 'profile', index, save: { label: label.trim(), words } })
        close()
      }}>{t.save}</button>
    </div>
  </div>
}

export function Profiles(props: Local) {
  const { state, act, disabled } = props
  const { profiles, profile } = state
  const [editing, setEditing] = useState<number | null>(null)
  const t = translationCopy[state.locale]
  return <details className="profiles" onToggle={e => { if (!e.currentTarget.open) setEditing(null) }}>
    <summary>{t.profiles}{profile !== null && <> · <bdi>{profiles[profile]!.label}</bdi></>}</summary>
    <div className="panel stack">
      <small>{t.local}</small>
      {editing !== null ? <Editor {...props} index={editing} close={() => setEditing(null)} /> : <>
        {!!profiles.length && <div className="choices" role="group" aria-label={t.profiles}>
          {[null, ...profiles.keys()].map(index =>
            <button key={index ?? 'none'} className={profile === index ? 'secondary' : 'outline'} disabled={disabled}
              aria-pressed={profile === index} onClick={() => act({ type: 'profile', index })}>
              <bdi>{index === null ? t.none : profiles[index]!.label}</bdi>
            </button>)}
        </div>}
        <div className="row">
          {profile !== null && <button className="outline" onClick={() => setEditing(profile)}>{t.edit}</button>}
          {profiles.length < 2 && <button disabled={disabled} onClick={() => setEditing(profiles.length)}>{t.add}</button>}
        </div>
      </>}
    </div>
  </details>
}

export function Shortcuts({ state, act, disabled, target = false }: Local & { target?: boolean }) {
  if (state.profile === null) return null
  const draft = state.drafts.get(state.selected!)!
  const language = target ? draft.spoken! : draft.language
  const profile = state.profiles[state.profile]!
  const words = profile.words[language]
  if (!words) return null
  const options = [...new Set([words.address, ...words.phrases].map(s => s?.trim()).filter(Boolean))]
  if (!options.length) return null
  const original = target ? state.preview?.text ?? '' : draft.text
  const t = translationCopy[state.locale]
  return <div className="shortcuts">
    <small>{t.insert} · <bdi>{profile.label}</bdi> · <span lang={htmlLang(language)}>{languageInfo(language).label}</span></small>
    <div className="choices" lang={htmlLang(language)}>
      {options.map(option => {
        const text = original + (original && !/\s$/u.test(original) ? ' ' : '') + option
        return <button key={option} className="outline" disabled={disabled || text.length > maxText}
          onClick={() => act(target ? { type: 'manual', purpose: 'spoken', text } : { type: 'edit', text })}>
          {option}
        </button>
      })}
    </div>
  </div>
}

export function TranslationPanel(props: Controls) {
  const { state, act, disabled, purpose, translation, live, translate, composing } = props
  const t = translationCopy[state.locale]
  const question = readingQuestion(state)
  const draft = state.drafts.get(state.selected!)!
  const reading = purpose === 'reading'
  const preview = reading ? state.reading : state.preview
  const source = reading ? question!.language : draft.language
  const label = reading || (live && !props.hosted) ? t[purpose] : t.written
  const hint = liveCopy[state.locale]
  const chosen = reading ? state.reading?.language : draft.spoken
  const language = chosen ?? source
  const request = translationFor(state, purpose)
  const enabled = live ? translation && (!reading || translation.allowed) : !props.guest
  const saved = preferred('read', source)
  const toggle = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [gender, setGender] = useState<SpeakerGender>()
  const pending = preview?.origin === 'loading'
  const status = preview?.origin ?? (enabled ? 'manual' : 'unavailable')
  return <div className={'translation stack ' + purpose}>
    <button ref={toggle} className="language-toggle quiet" aria-expanded={open} disabled={disabled}
      onClick={() => setOpen(!open)}>
      <span>{label}</span>
      <span>{!chosen && t.original + ' · '}<bdi lang={htmlLang(language)}>{languageInfo(language).label}</bdi></span>
    </button>
    {props.guest && live && reading && enabled && !chosen && saved !== source &&
      <button className="outline" disabled={disabled} onClick={() => translate('reading', saved)}>
        {label} · {languageInfo(saved).label}
      </button>}
    {!props.guest && !live && (open || (request && !preview?.text)) && <small>{hint.examples}</small>}
    {reading && props.hosted && !enabled && <small>{hint.permission}</small>}
    {open && reading && props.hosted && enabled && <small>{hint.read}</small>}
    {open && <LanguageButtons label={label} language={language} disabled={disabled}
      change={value => {
        if (reading && props.guest) rememberPreference('read', value)
        if (value !== chosen) {
          if (props.hosted && reading && enabled && value !== source) translate('reading', value)
          else act({ type: purpose, language: value })
        }
        setOpen(false)
        toggle.current?.focus()
      }} />}
    {chosen === source && <small>{t.same}</small>}
    {request && <div className="stack translation-editor">
      <div>
        <strong>{reading ? t.note : t.preview} · <span lang={htmlLang(language)}>{languageInfo(language).label}</span></strong>
        <small role="status">{props.hosted && enabled && status === 'manual' && !preview?.text ? t.translate
          : !enabled && status === 'manual' && !preview?.text ? t.unavailable : t[status]}</small>
      </div>
      {enabled && !preview?.text && !pending && <>
        {live && (reading ? <small>{t.share}</small> :
          <Wording locale={state.locale} disabled={disabled} value={gender} change={setGender}/>)}
        <button disabled={disabled || state.reading?.origin === 'loading' || state.preview?.origin === 'loading'}
          className="secondary" onClick={() => translate(purpose, undefined, reading ? undefined : gender)}>{live ? props.hosted && status === 'unavailable' ? questionCopy[state.locale].retry : t.translate : t.example}</button>
      </>}
      <textarea lang={htmlLang(language)} aria-label={reading ? t.note : t.preview}
        maxLength={maxText} placeholder={t.manual} value={preview?.text ?? ''} readOnly={disabled}
        onCompositionStart={() => { composing(true); act({ type: 'pause' }) }}
        onCompositionEnd={e => { composing(false); act({ type: 'manual', purpose, text: e.currentTarget.value }) }}
        onChange={e => act({ type: 'manual', purpose, text: e.target.value })} />
      {!reading && <Shortcuts {...props} target />}
    </div>}
    {!reading && needsTranslation(draft) && <small>{t.unsure}</small>}
    {chosen && <button disabled={disabled} className="outline" onClick={() => {
      if (props.guest && reading) rememberPreference('read', source)
      act({ type: purpose, language: null })
    }}>
      {reading ? t.original : t.useOriginal}
    </button>}
  </div>
}

export function Verification({ state, act, disabled, children }: Local & { children: React.ReactNode }) {
  const t = translationCopy[state.locale]
  if (!state.preview?.text.trim()) return null
  const draft = state.drafts.get(state.selected!)!
  return <div role="group" className="stack verification" aria-label={t.verify}>
    <strong>{t.verify}</strong>
    <div className="held">
      {children}
      <div className="comparison">
        <div>
          <small>{t.original} · <span lang={htmlLang(draft.language)}>{languageInfo(draft.language).label}</span></small>
          <p lang={htmlLang(draft.language)}>{draft.text}</p>
        </div>
        <div>
          <small role="status">{verified(state) ? t.ready : t.unverified} · <span lang={htmlLang(state.preview.language)}>{languageInfo(state.preview.language).label}</span></small>
          <blockquote tabIndex={-1} id="outgoing" lang={htmlLang(state.preview.language)}>{state.preview.text}</blockquote>
        </div>
      </div>
    </div>
    {checks.map(item => <label key={item} className="listen">
      <input type="checkbox" checked={state.checked.includes(item)}
        disabled={disabled || (item === 'approve' && state.checked.length < 2)}
        onChange={e => act({ type: 'check', item, checked: e.currentTarget.checked })} />
      <span>{t[item]}</span>
    </label>)}
  </div>
}
