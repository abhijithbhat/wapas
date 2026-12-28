import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { htmlLang, languageInfo, languages, type Language } from '../languages.ts'
import type { Invite } from '../protocol.ts'
import type { Words } from './copy.ts'

export function LanguageChoice({ label, value, change, auto, disabled }: {
  label: string; value: Language; change: (language: Language) => void
  disabled?: boolean
  auto?: { label: string; active: boolean; choose: () => void }
}) {
  return <label className="picker">
    <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
      <circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>
    </svg>
    <span className="current-language" aria-hidden="true" lang={htmlLang(auto?.active ? undefined : value)}>
      {auto?.active ? auto.label : languageInfo(value).label}
    </span>
    <select aria-label={label} disabled={disabled} value={auto?.active ? 'auto' : value} lang={htmlLang(auto?.active ? undefined : value)}
      onChange={event => event.target.value === 'auto' ? auto?.choose() : change(event.target.value as Language)}>
      {auto && <option value="auto">{auto.label}</option>}
      {languages.map(l => <option key={l.code} value={l.code} lang={htmlLang(l.code)}
        label={l.code === 'en-IN' ? l.label : l.label + ' · ' + l.english}>{l.label}</option>)}
    </select>
  </label>
}

export function Arrow() {
  return <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12h16m-7-7 7 7-7 7"/>
  </svg>
}

export function InvitePanel({ invite, t, available, change, live }: {
  live?: boolean
  invite: Invite | null; t: Words; available: boolean; change: (command: 'invite' | 'revoke') => void
}) {
  const [status, setStatus] = useState<'copied' | 'manual' | null>(null)
  const [expired, setExpired] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!invite) return
    const timer = setTimeout(() => setExpired(true), Math.max(0, invite.expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [invite])
  if (!invite || expired) return <section className="center panel">
    <h1>{t.noLink}</h1>
    <button disabled={!available} onClick={() => change('invite')}>{t.renew}</button>
  </section>

  const link = location.origin + (live ? '/#live=' : '/#family=') + invite.token
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('copied')
    } catch {
      field.current?.select()
      setStatus('manual')
    }
  }
  return <section className="panel center invite">
    <h1>{t.share}</h1>
    <p>{loopback ? t.local : t.scan}</p>
    <QRCodeSVG className="qr" value={link} level="M" marginSize={4} size={200}
      fgColor="#123c34" title={t.qr} role="img" aria-label={t.qr} />
    <small>{t.remaining}</small>
    <div className="share">
      <input ref={field} type="text" autoComplete="off" spellCheck={false} readOnly
        value={link} aria-label={t.link} onFocus={e => e.target.select()} />
      <button onClick={copyLink} disabled={!available}>{t.copy}</button>
    </div>
    {status && <small role="status">{t[status]}</small>}
    <div className="row links">
      <a href={link} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{t.open} ↗</a>
      <button className="quiet" disabled={!available} onClick={() => change('revoke')}>{t.revoke}</button>
    </div>
  </section>
}
