import { useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { languages, type Language } from '../languages.ts'
import type { Access, ClientEvents, ServerEvents, Snapshot } from '../protocol.ts'
import { initialTurn, turn, type Action, type Turn } from '../turn.ts'

type Connection = Socket<ServerEvents, ClientEvents>
type Local = { view: Snapshot; state: Turn }
type End = 'expired' | 'ended' | 'left'
type Launch = { invite: string | null; access: Access | null; locale: Language }
const storageKey = 'wapas.tab'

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

export async function enter(invite: string | null): Promise<Access | 'invalid' | 'unavailable'> {
  try {
    const res = await fetch(invite === null ? '/api/rooms' : '/api/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify(invite === null ? {} : { invite }), signal: AbortSignal.timeout(10000),
    })
    if (res.status === 410) return 'invalid'
    return res.ok ? await res.json() : 'unavailable'
  } catch { return 'unavailable' }
}

export function useRoom(access: Access, locale: Language, onEnd: (reason: End) => void) {
  const [local, setLocal] = useState<Local | null>(null)
  const [online, setOnline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const socket = useRef<Connection | null>(null)
  const pending = useRef(false)
  const language = useRef(locale)
  const end = useRef(onEnd)

  function act(action: Action) {
    setLocal(prev => prev && { ...prev, state: turn(prev.state, action) })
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
    function disconnected() {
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
    peer.on('snapshot', view => {
      setOnline(true)
      setLocal(prev => {
        if (prev && (prev.view.room.roomId !== view.room.roomId ||
            view.room.generation < prev.view.room.generation)) return prev
        const state = prev ? turn(prev.state, { type: 'room', room: view.room })
          : initialTurn(view.room, language.current)
        return { state, view }
      })
    })
    const timer = window.setTimeout(() => finish('expired'), Math.max(0, access.expiresAt - Date.now()))
    onlineAgain()
    return () => {
      clearTimeout(timer)
      window.removeEventListener('offline', offline)
      window.removeEventListener('online', onlineAgain)
      peer.auth = {}
      peer.removeAllListeners().disconnect()
      socket.current = null
    }
  }, [access])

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

  return { local, online, failed, busy, act, request, retry: () => {
    if (navigator.onLine) socket.current?.connect()
  } }
}
export type Request = ReturnType<typeof useRoom>['request']
