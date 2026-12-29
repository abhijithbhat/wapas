import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { htmlLang, type Language } from '../languages.ts'
import type { Access, Command } from '../protocol.ts'
import { copy } from './copy.ts'
import { Arrow, InvitePanel, LanguageChoice } from './controls.tsx'
import { Family, Participant } from './conversation.tsx'
import { enter, launch, remember, useRoom } from './session.ts'
import { voiceCopy } from '../voice.ts'
import { liveCopy } from './live-copy.ts'
import { questionCopy } from './question-copy.ts'
import { channel, VoiceContext } from './voice.tsx'
import { Hosted } from './hosted.tsx'
import { recordingCopy } from './recording-copy.ts'
import { Playback } from './playback.ts'
import { VoiceBar } from './personal.tsx'
import './style.css'
import { FirstUse } from './first-use.tsx'

type Exit = 'expired' | 'ended' | 'left'

function Room({ access, locale, end, player, header, owner }: {
  owner: boolean
  access: Access; locale: Language; end: (reason: Exit, hasHistory: boolean) => void
  player: Playback; header: (connected?: boolean) => React.ReactNode
}) {
  const { local, online, busy, act, request, retry, failed, speak, speech, generating, changePersonal, waiting,
    changeHold, holdBusy, getIdeas, allowIdeas, translate, readCheck, allowTranslation, stopPlayback, stopLive } =
    useRoom(access, locale, finish, player)
  function finish(reason: Exit) {
    end(reason, local?.view.role === 'participant' && !!local.view.replies.length)
  }
  // iOS can shrink the visual viewport without resizing the page. Keep the
  // current field visible without moving focus or following ordinary scrolling.
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    let frame = 0
    function reveal() {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const target = document.activeElement
        if (!viewport || !(target instanceof HTMLElement) ||
            !target.matches('textarea,input,select,button,summary')) return
        const { top, bottom, height } = target.getBoundingClientRect()
        if (height < viewport.height && (bottom > viewport.offsetTop + viewport.height || top < viewport.offsetTop)) {
          target.scrollIntoView({ block: 'center', inline: 'nearest' })
        }
      })
    }
    viewport.addEventListener('resize', reveal)
    document.addEventListener('focusin', reveal)
    return () => {
      cancelAnimationFrame(frame)
      viewport.removeEventListener('resize', reveal)
      document.removeEventListener('focusin', reveal)
    }
  }, [])
  const [confirm, setConfirm] = useState(false)
  const t = copy[locale]
  function command(action: Command) {
    if (action === 'leave') player.startInput()
    if (action === 'end') act({ type: 'pause' })
    void request(s => s.emitWithAck('command', action))
  }
  const family = local?.view.role === 'family'
  const leave = family ? t.leave : t.end
  const linked = !!local?.view.paired && online
  const live = linked && !!local?.view.live
  const voiceAttempt = useRef(0)
  const guest = local?.view.guest
  const audio = local && guest ? channel(guest, local.view.role, local.view.room, live, linked, () => ++voiceAttempt.current) : null
  const v = voiceCopy[locale]
  const textFallback = linked && local?.hadLive && !live
  const props = local && {
    t, state: local.state, act, request, busy, replies: local.view.replies, canSend: linked && !busy,
    live, hosted: live && !!(local.view.liveUntil || guest), guest: !!guest, speak, speech, generating, playing: local.view.playing,
    holding: linked ? local.view.holding : null, changeHold, holdBusy,
    ideas: linked ? local.view.ideas : undefined, getIdeas, allowIdeas,
    translation: linked ? local.view.translation : undefined, translate, allowTranslation, readCheck, checks: local.view.checks,
    mode: local.view.voiceMode, personal: local.view.personal, changePersonal,
    playCheck: waiting ? () => void player.play() : null,
  }
  return <>{header(linked)}<main className={'room stack ' + (family ? 'family' : 'participant')}>
    {!online ? <div className="row notice" role="status">
      {local ? t.reconnect : t.connecting}<button className="quiet" onClick={retry}>{t.retry}</button>
    </div> : local?.view.joined && !linked && <p className="notice" role="status">{t.disconnected}</p>}
    {failed && <p className="notice" role="alert">{t.failed}</p>}
    {local && props && <VoiceContext value={audio}>
      <div className="row room-bar">
        <span className={live ? 'mode live' : 'mode'} role="status">
          {live ? t.live : guest ? linked ? v.basic : v.waiting : t.practice + ' · ' + t.textReplies}
        </span>
        {live && guest && <button className="end" onClick={stopLive}>{liveCopy[locale].stop}</button>}
        {!confirm && <button className="quiet" onClick={() => setConfirm(true)}>{leave}</button>}
      </div>
      {linked && guest && !live && <section className="panel stack guest-consent">
        <p>{v.consent}</p>
        {guest.status !== 'open' && <p className="notice" role="status">
          {guest.status === 'full' ? v.full : guest.status === 'limit' ? v.limit : t.unavailable}
        </p>}
        <div className="row">
          {guest.accepted && guest.status === 'open' && <strong role="status">{v.waiting}</strong>}
          {guest.status !== 'offline' && guest.status !== 'limit' && (!guest.accepted || guest.status !== 'open') &&
            <button disabled={busy || local.view.room.input}
              onClick={() => request(s => s.emitWithAck('guestConsent', { grant: guest.grant, allowed: true }))}>
              {guest.status === 'open' ? v.enable : questionCopy[locale].retry}
            </button>}
          {guest.accepted && <button className="quiet" onClick={stopLive}>{t.cancel}</button>}
        </div>
      </section>}
      {online && (!guest || owner) && <Hosted view={local.view} access={access} locale={locale} request={request}
        busy={busy} stop={stopLive} />}
      {((textFallback && !guest) || speech === 'failed') && <div className="notice">
        {textFallback && !guest && <p role="status">{t.fallback}</p>}
        {speech === 'failed' && <p role="alert">{family ? t.playFailed : t.voiceFailed}</p>}
      </div>}
      {live && !guest && <VoiceBar key={props.personal?.grant} t={t} personal={props.personal} mode={props.mode}
        change={changePersonal} busy={busy || speech === 'checking' || speech === 'pending' || props.playing} />}
      {local.view.playingId && <div className="row notice playback">
        <strong role="status">{t.playing}</strong>
        <button onClick={stopPlayback}>{t.stopAudio}</button>
        <small>{t.recall}</small>
      </div>}
      {live && family && local.view.replayId && <div className="row notice">
        <button onClick={() => void player.play()}>{recordingCopy[locale].replay}</button>
        <bdi lang={htmlLang(local.view.replies.at(-1)?.language)}>{local.view.replies.at(-1)?.text}</bdi>
      </div>}
      {confirm && <section className="panel stack" role="alert">
        <p>{t.confirmEnd}</p>
        <div className="row">
          <button className="secondary" onClick={() => setConfirm(false)}>{t.cancel}</button>
          <button className="end" disabled={!online || busy} onClick={() => command(family ? 'leave' : 'end')}>{leave}</button>
        </div>
      </section>}
      {speech === 'personalFailed' && props.mode !== 'unavailable' && <p className="notice" role="alert">{t.lostVoice}</p>}
      {family ? <Family {...props} player={player} waiting={waiting} connected={linked}
        recognition={local.view.recognition} /> : local.view.joined
        ? <Participant {...props} />
        : <InvitePanel live={!!local.view.pendingLive} key={local.view.invite?.expiresAt} invite={local.view.invite} t={t}
            available={online && !busy} change={command} />}
      {linked && local.view.operatorCode && <details className="operator">
        <summary>{t.operator}</summary>
        <p>{t.operatorHelp}</p>
        <code>{local.view.operatorCode}</code>
      </details>}
    </VoiceContext>}
  </main></>
}

function App() {
  const [page, setPage] = useState(launch)
  const publicRooms = document.documentElement.dataset.guest === 'true'
  const [working, setWorking] = useState(false)
  const [listen, setListen] = useState(false)
  const [expiredHistory, setExpiredHistory] = useState(false)
  const [player] = useState(() => new Playback())
  const [message, setMessage] = useState<Exit | 'invalid' | 'unavailable' | null>(null)
  const { locale, access, invite } = page
  const t = copy[locale]
  const joining = invite !== null
  const localOperator = location.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(location.hostname)
  useEffect(() => { document.documentElement.lang = htmlLang(locale) }, [locale])
  useEffect(() => {
    function readLink() {
      if (/^#(family|live)=/.test(location.hash)) location.reload()
    }
    window.addEventListener('hashchange', readLink)
    return () => window.removeEventListener('hashchange', readLink)
  }, [])

  async function start() {
    if (working) return
    setWorking(true)
    if (joining && listen) player.unlock()
    const grant = await enter(invite, listen)
    setWorking(false)
    if (typeof grant === 'string') {
      player.close()
      if (grant === 'invalid') setPage(p => ({ ...p, invite: null }))
      setMessage(grant)
    } else {
      remember(grant, locale)
      setPage(p => ({ ...p, access: grant, invite: null }))
      setMessage(null)
    }
  }

  function end(reason: Exit, hasHistory: boolean) {
    setExpiredHistory(reason === 'expired' && hasHistory)
    remember(null, locale)
    setListen(false)
    setPage({ access: null, invite: null, locale })
    setMessage(reason)
  }

  const brand = <div className="brand" lang="en">
    <svg width="38" height="38" viewBox="0 0 36 36" aria-hidden="true">
      <path fill="currentColor" d="M3 15C3 7 9 2 18 2s15 5 15 14-6 15-15 15c-2 0-4-.2-6-1l-8 4 1.6-9A17 17 0 0 1 3 15Z"/>
      <path d="m10 13 4 9 4-8 4 8 4-9" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
    Wapas
  </div>
  const change = (language: Language) => setPage(p => ({ ...p, locale: language }))
  const header = (connected?: boolean) => <header className={access ? 'in-room' : ''}>
      <div className="identity">
        {brand}
        {connected && <span className="presence" role="status">{t.paired}</span>}
      </div>
      {!access && <span className="mode" role="status">{publicRooms ? voiceCopy[locale].basic : t.practice + ' · ' + t.textReplies}</span>}
      <LanguageChoice label={t.locale} value={locale} change={change} />
    </header>

  if (access) return <Room owner={!!page.owner} access={access} end={end} locale={locale} player={player} header={header} />
  if (!joining && (!message || message === 'unavailable')) return <FirstUse publicRooms={publicRooms} brand={brand} locale={locale}
    change={change} working={working} start={start} unavailable={message === 'unavailable'} />
  return <>
    {header(false)}
    {message && message !== 'unavailable' ? <main className="room">
        <section className="center panel">
          <h1><span role="status">{message === 'ended' ? t.closed : t[message]}</span></h1>
          {message === 'expired' && expiredHistory && <>
            <p>{t.expiredOriginal}</p>
            <button disabled={working} onClick={start}>{t.startSeparate}</button>
          </>}
          <button onClick={() => setMessage(null)}>{t.home}</button>
        </section>
      </main>
      : <main className="hero">
        <div className="welcome">
          <h1>{t.joinTitle}</h1>
          <p>{t.joinHelp}</p>
          {((localOperator && !publicRooms) || page.liveInvite) && <label className="listen">
            <input type="checkbox" checked={listen} disabled={working} onChange={e => setListen(e.target.checked)} />
            <span>{t.listen}</span>
          </label>}
          <button className="start" onClick={start} disabled={working}>
            {working ? t.connecting : t.join} <Arrow />
          </button>
          {message && <p className="notice" role="alert">{t.unavailable}</p>}
        </div>
        <Example />
      </main>}
  </>
}

function Example() {
  return <div className="example" aria-hidden="true">
    <svg className="art" viewBox="0 0 440 440">
      <circle cx="220" cy="220" r="196" fill="#e6eee1" />
      <circle cx="220" cy="220" r="162" fill="none" stroke="#d7e4d2" strokeWidth="1.3"/>
      <path d="M60 130C90 52 236 53 294 74c46 16 26 52 1 38-29-16 23-59 76-57M346 303c-17 60-123 104-191 65-42-24-6-55 9-34 22 31-38 58-88 43"
        fill="none" stroke="#387764" strokeWidth="2" strokeLinecap="round" strokeDasharray="5 8"/>
      <g transform="translate(338 43) rotate(-13)">
        <path d="m0 7 75-7-45 51-5-29Z" fill="#f2af64"/>
        <path d="m25 22 50-22-43 28-2 23Z" fill="#a14e28"/>
        <path d="m32 28 43-28-21 47Z" fill="#f7be7b"/>
      </g>
      <path d="M85 346c-5-16-28-11-24 5 2 11 28 26 28 26s20-20 19-31c-2-17-22-13-23 0Z" fill="#df7755"/>
      <path d="M41 296v26m-13-13h26m320-149v20m-10-10h20" stroke="#d39439" strokeWidth="4" strokeLinecap="round"/>
    </svg>
    <div className="bubble ask" lang="kn-IN">ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?</div>
    <div className="bubble reply" lang="ml-IN">ഞായറാഴ്ച വാ.</div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
