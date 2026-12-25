import { useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { languages, stockVoice, type Language } from '../languages.ts'
import type { Access, ClientEvents, ServerEvents, Snapshot } from '../protocol.ts'
import { sameBinding, type Review, type Ticket } from '../room.ts'
import { initialTurn, turn, type Action, type Turn } from '../turn.ts'
import type { Playback } from './playback.ts'

type Connection = Socket<ServerEvents, ClientEvents>
type Local = { view: Snapshot; state: Turn }
type End = 'expired' | 'ended' | 'left'
type Launch = { invite: string | null; access: Access | null; locale: Language }
const storageKey = 'wapas.tab'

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
  const invite = location.hash ? location.hash.slice(1).replace(/^family=/, '') : null
  history.replaceState(null, '', location.pathname)
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  // A newly opened tab can inherit a copy of sessionStorage. Resume only on
  // a reload of this document. An invitation always starts a separate join.
  if (invite === null && navigation?.type === 'reload' && !window.opener) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')
      if (saved?.access?.expiresAt > Date.now() && typeof saved.access.session === 'string' &&
          languages.some(l => l.code === saved.locale)) {
        return { invite: null, access: saved.access, locale: saved.locale }
      }
    } catch { /* No usable tab session. */ }
  }
  remember(null, 'en-IN')
  return { invite, access: null, locale: 'en-IN' }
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
  const [speech, setSpeech] = useState<'pending' | 'failed' | null>(null)
  const [waiting, setWaiting] = useState<Ticket | null>(null)
  const speaking = useRef<Review | null>(null)
  const socket = useRef<Connection | null>(null)
  const pending = useRef(false)
  const language = useRef(locale)
  const end = useRef(onEnd)

  function act(action: Action) {
    if (speaking.current && action.type !== 'approve') {
      const peer = socket.current
      if (peer?.connected) peer.emit('cancelSpeech', speaking.current.draftVersion)
      speaking.current = null
    }
    setSpeech(null)
    setLocal(prev => prev && { ...prev, state: turn(prev.state, action) })
  }

  async function speak() {
    const peer = socket.current
    if (!peer?.connected || !navigator.onLine || !online || pending.current || speaking.current ||
        !local?.view.live || local.view.playing || local.view.role !== 'participant') return
    const review = turn(local.state, { type: 'approve' }).approval
    if (!review || !stockVoice(review.language, review.voice)) return
    const interim = local.state.drafts.get(review.questionId)!.interim
    act({ type: 'approve' })
    speaking.current = review
    setSpeech('pending')
    const ok = await peer.timeout(48_000).volatile.emitWithAck('speak', { ...review, interim }).catch(() => false)
    if (speaking.current !== review) return
    if (ok) {
      speaking.current = null
      act({ type: 'sent', review })
    } else {
      act({ type: 'pause' })
      setSpeech('failed')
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
      ack(!!review && peer.connected && sameBinding(review, ticket) && review.text === ticket.text)
    })
    peer.on('clip', (ticket, audio) => {
      setSpeech(null)
      player.receive(peer, ticket, audio, setWaiting, () => setSpeech('failed'))
    })
    peer.on('stop', id => player.stop(id))
    peer.on('snapshot', view => {
      const speakers = generation < 0 && view.role === 'participant' ? loadSpeakers() : undefined
      if (view.role === 'family') {
        player.sync(view.room)
        if (!view.live) player.stop()
      }
      if (view.room.generation > generation) {
        generation = view.room.generation
        speaking.current = null
        setSpeech(null)
      }
      setOnline(true)
      setLocal(prev => {
        if (prev && (prev.view.room.roomId !== view.room.roomId ||
            view.room.generation < prev.view.room.generation)) return prev
        const state = prev ? turn(prev.state, { type: 'room', room: view.room })
          : initialTurn(view.room, language.current, speakers)
        return { state, view }
      })
    })
    const timer = window.setTimeout(() => finish('expired'), Math.max(0, access.expiresAt - Date.now()))
    onlineAgain()
    return () => {
      player.close()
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

  return { local, online, failed, busy, act, request, speak, speech, waiting, retry: () => {
    if (navigator.onLine) socket.current?.connect()
  } }
}
export type Request = ReturnType<typeof useRoom>['request']
