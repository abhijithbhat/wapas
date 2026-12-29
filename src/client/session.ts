import { useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { languages, stockVoice, type Language } from '../languages.ts'
import type { Access, ClientEvents, IdeaRequest, PersonalAction, ServerEvents, Snapshot, TranslationRequest } from '../protocol.ts'
import type { IdeaResult } from '../ideas.ts'
import { personalLine, personalText } from '../personal.ts'
import { at, draftId, sameBinding, targetOf, type QuestionRef, type Review, type Ticket } from '../room.ts'
import { binding, initialTurn, releasesHold, translationFor, turn, type Action, type Turn } from '../turn.ts'
import { practiceTranslation, type Purpose, type SpeakerGender } from '../translation.ts'
import type { Playback } from './playback.ts'

type Connection = Socket<ServerEvents, ClientEvents>
type Local = { view: Snapshot; state: Turn; hadLive: boolean }
type End = 'expired' | 'ended' | 'left'
type Launch = { owner?: boolean; liveInvite?: boolean; invite: string | null; access: Access | null; locale: Language }
const storageKey = 'wapas.tab'

export function newMessageId() {
  // getRandomValues is also available in text-only LAN Practice.
  return 'm_' + Array.from(crypto.getRandomValues(new Uint8Array(16)),
    byte => byte.toString(16).padStart(2, '0')).join('')
}

// The only persistent preference is a public, catalog-validated stock ID per language.
const speakerKey = (language: Language) => 'wapas.stock.' + language

function loadSpeakers() {
  const speakers: Partial<Record<Language, string>> = {}
  try {
    for (const { code } of languages) {
      const id = localStorage.getItem(speakerKey(code))
      if (id && stockVoice(code, id)) speakers[code] = id
    }
  } catch { /* The reducer can remember choices in memory. */ }
  return speakers
}

export function rememberSpeaker(language: Language, id: string) {
  if (!stockVoice(language, id)) return
  try { localStorage.setItem(speakerKey(language), id) }
  catch { /* Device storage is optional. */ }
}

export function remember(access: Access | null, locale: Language) {
  try {
    if (access) sessionStorage.setItem(storageKey, JSON.stringify({ access, locale }))
    else sessionStorage.removeItem(storageKey)
  } catch {
    // With storage disabled, the current document can still reconnect.
  }
}

export function launch(): Launch {
  const liveInvite = location.hash.startsWith('#live=')
  const owner = location.hash === '#owner'
  const invite = !owner && location.hash ? location.hash.slice(1).replace(/^(family|live)=/, '') : null
  history.replaceState(null, '', location.pathname)
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  // A newly opened tab can inherit a copy of sessionStorage. Resume only on
  // a reload of this document. An invitation always starts a separate join.
  if (!owner && invite === null && navigation?.type === 'reload' && !window.opener) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
      if (saved?.access?.expiresAt > Date.now() && typeof saved.access.session === 'string' &&
          languages.some(l => l.code === saved.locale)) {
        return { invite: null, access: saved.access, locale: saved.locale }
      }
    } catch { /* No usable tab session. */ }
  }
  remember(null, 'en-IN')
  return { invite, liveInvite, owner, access: null, locale: 'en-IN' }
}

export async function enter(invite: string | null, playback: boolean): Promise<Access | 'invalid' | 'unavailable'> {
  try {
    const res = await fetch(invite === null ? '/api/rooms' : '/api/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify(invite === null ? {} : { invite, playback }), signal: AbortSignal.timeout(10000),
    })
    if (res.status === 410) return 'invalid'
    return res.ok ? await res.json() : 'unavailable'
  } catch { return 'unavailable' }
}

export function useRoom(access: Access, locale: Language, onEnd: (reason: End) => void, player: Playback) {
  const [local, setLocal] = useState<Local | null>(null)
  const [online, setOnline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [speech, setSpeech] = useState<'pending' | 'generating' | 'checking' | 'failed' | 'personalFailed' | null>(null)
  const [waiting, setWaiting] = useState<Ticket | null>(null)
  const [holdBusy, setHoldBusy] = useState(false)
  const speaking = useRef<Review | null>(null)
  const attempt = useRef(0)
  const thinking = useRef<IdeaRequest | null>(null)
  const translating = useRef<Pick<TranslationRequest, 'grant' | 'attempt' | 'generation'> | null>(null)
  const socket = useRef<Connection | null>(null)
  const pending = useRef(false)
  const language = useRef(locale)
  const end = useRef(onEnd)

  function cancelIdeas() {
    const job = thinking.current
    thinking.current = null
    if (job && socket.current?.connected) {
      socket.current.emit('cancelIdeas', { grant: job.grant, attempt: job.attempt })
    }
  }

  async function getIdeas() {
    const peer = socket.current
    const { ideas, paired, role, live } = local?.view ?? {}
    if (!local || !peer?.connected || !online || !live || !paired || role !== 'participant' ||
        !ideas?.allowed || pending.current || thinking.current || speaking.current) return
    const { state } = local
    const key = binding(state)
    if (!key || key.kind || state.approval || state.drafts.get(key.questionId)?.text ||
        key.questionId !== state.room.questions.at(-1)?.id) return
    const job = {
      ...at(key), questionId: key.questionId, revision: key.revision, language: state.drafts.get(key.questionId)!.language,
      grant: ideas.grant, attempt: ++attempt.current,
    }
    thinking.current = job
    // Unlike a send, this never locks typing, cancels speech or touches a hold.
    function show(result: IdeaResult | { status: 'loading' }) {
      setLocal(prev => !prev || prev.view.ideas?.grant !== job.grant ? prev : {
        ...prev, state: turn(prev.state, { type: 'suggestions', key: key!, status: result.status,
          options: result.status === 'ready' ? result.options : [] }),
      })
    }
    show({ status: 'loading' })
    const result = await peer.timeout(8500).volatile.emitWithAck('ideas', job).catch(() => null)
    if (thinking.current !== job) return
    if (!result) cancelIdeas()
    thinking.current = null
    show(result ?? { status: 'unavailable' })
  }

  async function allowIdeas(allowed: boolean) {
    const peer = socket.current
    const grant = local?.view.ideas?.grant
    if (!peer?.connected || !grant || local?.view.role !== 'family') return
    const ok = await peer.timeout(2000).emitWithAck('allowIdeas', { grant, allowed }).catch(() => false)
    // Consent must never be ambiguous. Losing the connection revokes the lease.
    if (!ok && peer.connected) peer.disconnect()
  }

  async function allowTranslation(allowed: boolean) {
    const peer = socket.current
    const grant = local?.view.translation?.grant
    if (!peer?.connected || !grant || local?.view.role !== 'family') return
    const ok = await peer.timeout(2000).emitWithAck('allowTranslation', { grant, allowed }).catch(() => false)
    if (!ok && peer.connected) peer.disconnect()
  }

  function cancelTranslation() {
    const job = translating.current
    translating.current = null
    if (job && socket.current?.connected) {
      socket.current.emit('cancelTranslation', { grant: job.grant, attempt: job.attempt })
    }
  }

  // A private reader has no draft target. Share the grant, attempt counter
  // and single cancellable slot with the existing translation editor.
  async function readCheck(checkId: string, target: Language, signal: AbortSignal) {
    const peer = socket.current
    const view = local?.view
    if (!peer?.connected || !online || !view?.paired || view.role !== 'participant' ||
        !view.live || !view.translation?.allowed || view.room.input || view.playing ||
        pending.current || speaking.current || translating.current || signal.aborted) return null
    const job = { ...at(view.room), grant: view.translation.grant, attempt: ++attempt.current, target }
    translating.current = job
    const cancel = () => { if (translating.current === job) cancelTranslation() }
    signal.addEventListener('abort', cancel)
    const text = await peer.timeout(7000).volatile.emitWithAck('translate',
      { ...job, purpose: 'interpretation', checkId }).catch(() => null)
    signal.removeEventListener('abort', cancel)
    if (translating.current !== job) return null
    if (!text) cancelTranslation()
    translating.current = null
    return text
  }

  async function translate(purpose: Purpose, reading?: Language, gender?: SpeakerGender) {
    const peer = socket.current
    if (!local || !peer?.connected || !online || !local.view.paired || local.view.role !== 'participant' ||
        pending.current || speaking.current || (translating.current && !reading) || local.view.playing) return
    const { view } = local
    const select = reading ? { type: 'reading', language: reading } as const : null
    const state = select ? turn(local.state, select) : local.state
    if (select) act(select)
    const words = translationFor(state, purpose)
    const start = { type: 'translate', purpose } as const
    const next = turn(state, start)
    const key = binding(next)
    if (!key || !words || next === state) return
    const permission = view.translation
    if (view.live && (!permission || (purpose === 'reading' && !permission.allowed))) return
    act(start)
    function finish(text: string | null) {
      setLocal(prev => !prev || prev.view.live !== view.live ||
        prev.view.translation?.grant !== permission?.grant ? prev : {
        ...prev, state: turn(prev.state, { type: 'translated', key: key!, purpose, text, practice: !view.live }),
      })
    }
    if (!view.live) return finish(view.guest ? null : practiceTranslation(words))
    const job = { ...at(key), grant: permission!.grant, attempt: ++attempt.current, target: words.target }
    const target = targetOf(key)
    let request: TranslationRequest
    if (purpose === 'reading') {
      if (target.kind === 'message') return
      request = { ...job, ...target, purpose }
    } else request = { ...job, ...target, purpose, source: words.source, input: words.input, ...(gender && { gender }) }
    translating.current = job
    const text = await peer.timeout(7000).volatile.emitWithAck('translate', request).catch(() => null)
    if (translating.current !== job) return
    if (!text) cancelTranslation()
    translating.current = null
    finish(text)
  }

  async function changeHold(target: QuestionRef, active: boolean) {
    const peer = socket.current
    const view = local?.view
    if (!peer?.connected || !online || !view?.paired || view.role !== 'participant' || holdBusy) return
    setHoldBusy(true)
    setFailed(false)
    try {
      const ok = await peer.timeout(3000).emitWithAck('hold', {
        ...at(view.room), questionId: target.questionId, revision: target.revision,
        active, version: view.holdVersion,
      })
      if (!ok) setFailed(true)
    } catch {
      // A lost acknowledgement must not leave the family waiting indefinitely.
      // Disconnect clears both the signal and any unconfirmed delivery.
      if (peer.connected) {
        peer.disconnect()
        if (navigator.onLine) peer.connect()
      }
      setFailed(true)
    } finally { setHoldBusy(false) }
  }

  function act(action: Action) {
    cancelIdeas()
    cancelTranslation()
    const hold = local?.view.holding
    if (hold && releasesHold(hold, local.state, action)) {
      void changeHold(hold, false)
    }
    if (speaking.current && action.type !== 'approve') {
      player.stop()
      const peer = socket.current
      if (peer?.connected) peer.emit('cancelSpeech', speaking.current.draftVersion)
      speaking.current = null
    }
    setSpeech(null)
    setLocal(prev => prev && { ...prev, state: turn(prev.state, action) })
  }

  async function speak(preview = false) {
    const peer = socket.current
    if (!peer?.connected || !navigator.onLine || !online || pending.current || speaking.current ||
        !local?.view.live || local.view.playing || local.view.role !== 'participant') return
    const { state, view } = local
    const action = { type: preview ? 'pause' : 'approve' } as const
    const next = turn(state, action)
    const key = binding(next)
    const sample = key && personalLine[key.language]
    const review = preview ? key && sample && { ...key, voice: 'personal', text: sample } : next.approval
    if (!review) return
    const personal = review.voice === 'personal'
    if (personal) {
      if (view.personal?.phase !== 'ready' || !personalText(review.language, review.text)) return
      if (!preview && (view.voiceMode !== 'personal' || !view.personal.checked.includes(review.language))) return
    } else if (view.voiceMode !== 'stock' || !stockVoice(review.language, review.voice)) return
    const interim = !preview && state.drafts.get(draftId(review))!.interim
    if (preview) player.unlock()
    act(action)
    speaking.current = review
    setSpeech(preview ? 'checking' : view.guest ? 'generating' : 'pending')
    const ok = await peer.timeout(preview ? 78_000 : 48_000).volatile.emitWithAck('speak', {
      ...review, interim, ...(personal && { grant: view.personal?.grant, preview }),
    }).catch(() => false)
    if (speaking.current !== review) return
    if (ok) {
      speaking.current = null
      if (preview) setSpeech(null)
      else act({ type: 'sent', review })
    } else {
      act({ type: 'pause' })
      setSpeech(personal ? 'personalFailed' : 'failed')
    }
  }
  useEffect(() => {
    end.current = onEnd
  }, [onEnd])
  useEffect(() => {
    language.current = locale
    remember(access, locale)
    act({ type: 'locale', language: locale })
  }, [access, locale])

  useEffect(() => {
    const peer: Connection = io({
      autoConnect: false, auth: { session: access.session }, transports: ['websocket'],
      forceNew: true, reconnectionDelayMax: 4000,
    })
    socket.current = peer
    let generation = -1
    function disconnected() {
      player.stop()
      setOnline(false)
      act({ type: 'pause' })
    }
    function finish(reason: End) {
      setLocal(null)
      end.current(reason)
    }
    function offline() {
      peer.disconnect()
      disconnected()
    }
    function onlineAgain() {
      if (navigator.onLine) peer.connect()
    }
    window.addEventListener('offline', offline)
    window.addEventListener('online', onlineAgain)
    peer.on('disconnect', disconnected).on('connect_error', disconnected)
    peer.on('ended', finish)
    peer.on('current', (ticket, ack) => {
      const review = speaking.current
      const valid = !!review && peer.connected && sameBinding(review, ticket) && review.text === ticket.text
      // The server asks for this check after synthesis and again before Play.
      if (valid) setSpeech(phase => phase === 'generating' ? 'pending' : phase)
      ack(valid)
    })
    peer.on('clip', (ticket, audio) => {
      if (!speaking.current) setSpeech(null)
      player.receive(peer, ticket, audio, setWaiting, () => setSpeech('failed'), speaking.current !== null)
    })
    peer.on('stop', id => player.stop(id))
    peer.on('snapshot', view => {
      if (translating.current && (view.translation?.grant !== translating.current.grant ||
          view.room.generation !== translating.current.generation)) translating.current = null
      if (thinking.current && (view.ideas?.grant !== thinking.current.grant ||
          view.room.generation !== thinking.current.generation)) thinking.current = null
      const speakers = generation < 0 && view.role === 'participant' ? loadSpeakers() : undefined
      player.sync(view.room)
      if (view.replayId) player.pause(view.replayId)
      if (!view.live || view.voiceMode === 'unavailable') player.stop()
      if (view.room.generation > generation) {
        generation = view.room.generation
        speaking.current = null
        setSpeech(null)
      }
      setOnline(true)
      setLocal(prev => {
        if (prev && (prev.view.room.roomId !== view.room.roomId || view.holdVersion < prev.view.holdVersion ||
            view.room.generation < prev.view.room.generation)) return prev
        let state = prev ? turn(prev.state, { type: 'room', room: view.room })
          : initialTurn(view.room, language.current, speakers)
        if (prev && (prev.view.translation?.grant !== view.translation?.grant || prev.view.live !== view.live) &&
            (state.preview || state.reading)) state = turn(state, { type: 'translationAccess' })
        if (prev?.view.ideas?.grant !== view.ideas?.grant && state.ideaStatus !== 'idle') {
          state = { ...state, suggestions: [], ideaStatus: view.ideas ? 'idle' : 'unavailable' }
        }
        for (const sent of view.replies) {
          if (sent.kind === 'reply') continue
          if (sent.kind === 'message' ? sent.messageId !== state.message?.id
            : sent.messageId !== state.clarification?.id || sent.originalId !== state.clarification.originalId) continue
          state = turn(state, { type: 'receipt', messageId: sent.messageId, text: sent.text,
            language: sent.language, replacement: newMessageId() })
        }
        return { state, view, hadLive: view.live || !!prev?.hadLive }
      })
    })
    const timer = window.setTimeout(() => finish('expired'), Math.max(0, access.expiresAt - Date.now()))
    onlineAgain()
    return () => {
      player.close()
      thinking.current = null
      translating.current = null
      speaking.current = null
      clearTimeout(timer)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', onlineAgain)
      peer.auth = {}
      peer.removeAllListeners().disconnect()
      socket.current = null
    }
  }, [access, player])

  // Never buffer a submission for automatic retry after a disconnect.
  async function request(emit: (connection: Connection) => Promise<boolean>) {
    const peer = socket.current
    if (!navigator.onLine || !peer?.connected || !online || pending.current) return false
    pending.current = true
    setFailed(false)
    setBusy(true)
    try {
      const ok = await emit(peer.timeout(5000).volatile)
      setFailed(!ok)
      return ok
    } catch {
      setFailed(true)
      return false
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  async function changePersonal(event: PersonalAction, voice?: string) {
    const grant = local?.view.personal?.grant
    const peer = socket.current
    if (!grant || !peer?.connected) return
    act(voice ? { type: 'voice', voice } : { type: 'pause' })
    if (event.action === 'revoke') {
      // Revocation must not wait behind any other UI operation. Losing its
      // acknowledgement closes the socket, which also drops the entire lease.
      player.stop()
      const ok = await peer.timeout(2000).emitWithAck('personal', { grant, ...event }).catch(() => false)
      if (!ok && peer.connected) peer.disconnect()
      return
    }
    await request(s => s.emitWithAck('personal', { grant, ...event }))
  }

  async function stopLive() {
    const peer = socket.current
    player.stop()
    if (!peer?.connected) return
    const ok = await peer.timeout(2000).volatile.emitWithAck('stopLive').catch(() => false)
    if (!ok && peer.connected) peer.disconnect()
  }

  async function stopPlayback() {
    const id = local?.view.playingId
    const peer = socket.current
    if (!id || !peer?.connected) return
    if (local?.view.liveUntil || local?.view.guest) player.pause(id)
    else player.stop(id)
    const ok = await peer.timeout(2000).emitWithAck('stopPlayback', id).catch(() => null)
    if (ok === null && peer.connected) peer.disconnect()
  }

  return { local, online, failed, busy, stopPlayback, stopLive, act, request, speak,
    speech: speech === 'generating' ? 'pending' as const : speech, generating: speech === 'generating', changePersonal, waiting,
    changeHold, holdBusy, getIdeas, allowIdeas, translate, readCheck, allowTranslation, retry: () => {
    if (navigator.onLine) socket.current?.connect()
  } }
}
export type ReadCheck = ReturnType<typeof useRoom>['readCheck']
export type Request = ReturnType<typeof useRoom>['request']
export type ChangePersonal = ReturnType<typeof useRoom>['changePersonal']
export type SpeechState = ReturnType<typeof useRoom>['speech']
