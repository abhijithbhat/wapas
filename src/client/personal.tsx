import { useState } from 'react'
import { htmlLang, languageInfo, type Language } from '../languages.ts'
import { personalLine } from '../personal.ts'
import type { PersonalView, VoiceMode } from '../protocol.ts'
import type { Words } from './copy.ts'
import type { ChangePersonal } from './session.ts'

type Controls = {
  t: Words
  personal: PersonalView | undefined
  mode: VoiceMode
  change: ChangePersonal
  busy: boolean
}

export function VoiceBar({ t, personal, mode, change, busy }: Controls) {
  const [consent, setConsent] = useState(false)
  return <section className="panel voice-bar stack">
    <div className="row">
      <strong role="status">{mode === 'personal' ? t.personalMode : mode === 'stock' ? t.stockMode : t.voiceUnavailable}</strong>
      {personal?.phase === 'ready' && <button className="end"
        onClick={() => void change({ action: 'revoke' })}>{t.revokeVoice}</button>}
    </div>
    {personal?.phase === 'consent' && <>
      <h2>{t.ownerTitle}</h2>
      <p id="disclosure">{t.disclosure}</p>
      <label className="listen">
        <input type="checkbox" checked={consent} disabled={busy} aria-describedby="disclosure"
          onChange={e => setConsent(e.currentTarget.checked)} />
        <span>{t.ownVoice}</span>
      </label>
      <div className="row">
        <button className="quiet" disabled={busy} onClick={() => void change({ action: 'revoke' })}>{t.decline}</button>
        <button disabled={!consent || busy}
          onClick={() => void change({ action: 'consent', ownVoice: true })}>{t.allow}</button>
      </div>
    </>}
    {personal && mode === 'unavailable' && <p role="alert">{t.lostVoice}</p>}
  </section>
}

export function PrivateCheck({ t, personal, selected, change, busy, language, draftVersion, check, play, checking }: Omit<Controls, 'mode'> & {
  selected: boolean
  language: Language; draftVersion: number; check: () => void; play: (() => void) | null; checking: boolean
}) {
  if (personal?.phase !== 'ready') return null
  if (!personalLine[language]) return <small>{t.personalMode} · {t.voiceUnavailable}</small>
  const heard = personal.heard
  const checked = personal.checked.includes(language)
  if (checked && selected) return null
  return <div className="voice-options stack">
    <strong>{t.personalMode} · <span lang={htmlLang(language)}>{languageInfo(language).label}</span></strong>
    {checked ? <button className="secondary" disabled={busy}
      onClick={() => void change({ action: 'select', language }, 'personal')}>{t.usePersonal}</button> : <>
      <div>
        <small>{t.checkLine}</small>
        <blockquote lang={htmlLang(language)}>{personalLine[language]}</blockquote>
        <small id="private-check">{t.checkSend}</small>
      </div>
      {heard && heard.language === language && heard.draftVersion === draftVersion
        ? <div className="choices">
            <button disabled={busy} onClick={() => void change({ action: 'accept', sendId: heard.sendId })}>
              {t.clearVoice}
            </button>
            <button className="outline" onClick={() => void change({ action: 'revoke' })}>{t.unclear}</button>
          </div>
        : checking
          ? <div role="status">{t.privateWait}{play && <button onClick={play}>{t.play}</button>}</div>
          : <button className="outline" disabled={busy} aria-describedby="private-check" onClick={check}>{t.checkVoice}</button>}
    </>}
  </div>
}
