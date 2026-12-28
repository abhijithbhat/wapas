import { useRef, useState } from 'react'
import type { Language } from '../languages.ts'
import type { Access, Snapshot } from '../protocol.ts'
import type { Request } from './session.ts'
import { liveCopy } from './live-copy.ts'
import { copy } from './copy.ts'

export function Hosted({ view, locale, access, busy, request, stop }: {
  view: Snapshot; locale: Language; access: Access; busy: boolean; request: Request; stop: () => void
}) {
  const t = liveCopy[locale]
  const token = useRef<HTMLInputElement>(null)
  const [checking, setChecking] = useState(false)
  const [failed, setFailed] = useState(false)
  const [verified, setVerified] = useState(false)
  const { pendingLive, usage, invite } = view
  const code = pendingLive?.code
  async function prepare() {
    if (!token.current || !invite || checking) return
    const secret = token.current.value.trim()
    token.current.value = ''
    setChecking(true)
    const result = /^[a-f0-9]{64}$/.test(secret) && await fetch('/api/live/invite', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
      body: JSON.stringify({ session: access.session, invite: invite.token }),
      cache: 'no-store', signal: AbortSignal.timeout(8000), redirect: 'error',
    }).then(res => res.status === 204).catch(() => false)
    setChecking(false)
    setFailed(!result)
  }
  if (view.canInviteLive) return <details className="operator">
    <summary>{t.owner}</summary>
    <div className="stack">
      <label>{t.token}
        <input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false}
          ref={token} disabled={checking} maxLength={64}/>
      </label>
      <button disabled={checking || busy} onClick={prepare}>{t.invite}</button>
      {failed && <p role="alert">{copy[locale].unavailable}</p>}
    </div>
  </details>
  const end = view.liveUntil ?? pendingLive?.expiresAt
  if (!end) return null
  return <section className="notice live-panel stack">
    <div className="row">
      <strong>{view.liveUntil ? copy[locale].live : t.pending} · <time dateTime={new Date(end).toISOString()}>
        ≤ {new Date(end).toLocaleTimeString(locale)}
      </time></strong>
      <button className="end" onClick={stop}>{t.stop}</button>
    </div>
    {usage && <small role="status">{t.usage} · {usage.attempts}/10 · {usage.reserved}/10</small>}
    {code && view.paired && <>
      <strong role="status">{t.match} <code>{code}</code></strong>
      {view.role === 'participant' && <>
        <label className="listen">
          <input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} />
          <span>{t.verify}</span>
        </label>
        <button disabled={busy || !verified || view.room.input}
          onClick={() => void request(s => s.emitWithAck('activateLive', { code, verified: true }))}>{t.activate}</button>
      </>}
    </>}
  </section>
}
