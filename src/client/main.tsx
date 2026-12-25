import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { io, type Socket } from 'socket.io-client'
import { languages, type Language } from '../languages.ts'
import type { ClientEvents, ServerEvents } from '../protocol.ts'
import { Receiver } from '../receiver.ts'
import { at, maxQuestions, maxText, sameBinding, type Question, type Room, type Ticket } from '../room.ts'
import { binding, initialTurn, turn, type Action, type Turn } from '../turn.ts'
import { copy } from './copy.ts'
import './style.css'

const roomId = location.hash.slice(1) || undefined
const socket: Socket<ServerEvents, ClientEvents> = io({
  auth: { roomId }, autoConnect: false, reconnection: false,
})

function LanguageChoice({ label, value, change }: {
  label: string; value: Language; change: (language: Language) => void
}) {
  return <select aria-label={label} value={value} onChange={event => change(event.target.value as Language)}>
    {languages.map(l => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
  </select>
}

function App() {
  const [state, setState] = useState<Turn | null>(null)
  const [paired, setPaired] = useState(false)
  const [offline, setOffline] = useState(false)
  const [ticket, setTicket] = useState<Ticket | null>(null)
  const [requested, setRequested] = useState('')
  const [replies, setReplies] = useState(new Map<string, Ticket>())
  const receiver = useRef<Receiver | null>(null)

  useEffect(() => {
    function sync(room: Room, connected: boolean) {
      if (!receiver.current) receiver.current = new Receiver(room)
      receiver.current.sync(room)
      setPaired(connected)
      setState(prev => prev ? turn(prev, { type: 'room', room }) : initialTurn(room, 'en-IN'))
      if (room.closed) {
        setReplies(new Map())
        setTicket(null)
      }
    }
    function delivery(packet: Ticket) {
      if (!receiver.current?.queue(packet)) return
      socket.emit('play', packet, allowed => {
        // This is the last local check before displaying the silent stand-in for playback.
        if (receiver.current?.finish(packet, allowed)) {
          setReplies(prev => new Map(prev).set(packet.questionId, packet))
        }
      })
    }
    function unavailable() {
      receiver.current?.startInput()
      setOffline(true)
      setPaired(false)
      setTicket(null)
    }
    socket.on('room', sync).on('delivery', delivery)
      .on('disconnect', unavailable).on('connect_error', unavailable).connect()
    return () => { socket.removeAllListeners().disconnect() }
  }, [])

  const locale = state?.locale ?? 'en-IN'
  const t = copy[locale]
  useEffect(() => { document.documentElement.lang = locale }, [locale])

  function act(action: Action) {
    if (!state) return
    const next = turn(state, action)
    if (state === next) return
    // A server interruption queued before this tap wins over the old render.
    setState(current => current === state ? next : current)
    setTicket(null)
    const key = binding(next)
    if (!roomId && paired && key && (state.approval || next.approval)) {
      socket.emit('track', key)
      if (next.approval) socket.emit('approve', next.approval, setTicket)
    }
  }

  const approved = state?.approval
  const ready = approved && ticket && sameBinding(approved, ticket) && approved.text === ticket.text
  const familyLink = state && !paired && !offline && <a className="button" href={'#' + state.room.roomId}
    target="_blank" rel="noopener noreferrer">{t.open} <span aria-hidden="true">↗</span></a>
  function speak() {
    if (!ready || requested === ticket.sendId || !socket.connected) return
    setRequested(ticket.sendId)
    socket.emit('speak', ticket.sendId, dispatched => {
      if (!dispatched) setTicket(current => current === ticket ? null : current)
    })
  }

  return <>
    <header>
      <div className="brand">
        <svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path fill="currentColor" d="M3 15C3 7 9 2 18 2s15 5 15 14-6 15-15 15c-2 0-4-.2-6-1l-8 4 1.6-9A17 17 0 0 1 3 15Z"/>
          <path d="m10 13 4 9 4-8 4 8 4-9" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        Wapas
      </div>
      <LanguageChoice label={t.locale} value={locale} change={language => act({ type: 'locale', language })} />
    </header>
    <main>
      <div className="mode" role="status">{offline ? t.unavailable : t.practice}</div>
      {!state || state.room.closed ? <h1>{state?.room.closed ? t.closed : offline ? t.unavailable : t.connecting}</h1>
        : roomId ? <Family state={state} replies={replies} offline={offline}
            pause={() => receiver.current?.startInput()} />
        : !state.room.questions.length ? <div className="intro">
            <Bubbles />
            <h1>{paired ? t.wait : t.start}</h1>
            <p>{paired ? t.private : t.help}</p>
            {familyLink}
          </div>
        : <>
          <h1>{t.replies}</h1>
          <p role="status">{state.room.input ? t.paused : state.selected ? t.private : t.choose}</p>
          {familyLink}
          {state.room.questions.toReversed().map(q => {
            const draft = state.drafts.get(q.id)!
            const selected = state.selected === q.id
            return <article key={q.id}>
              <h2 lang={q.language}>{q.text}</h2>
              {selected ? <>
                <textarea aria-label={t.draft} placeholder={t.draft} lang={draft.language}
                  value={draft.text} maxLength={maxText} onChange={e => act({ type: 'edit', text: e.target.value })} />
                <div className="row">
                  <LanguageChoice label={t.language} value={draft.language}
                    change={language => act({ type: 'language', language })} />
                  <small>{t.voice}</small>
                </div>
                {/* Keep these targets separate. A repeat tap on Approve must never hit Speak. */}
                <button className="review" disabled={!paired || !draft.text.trim() || !!approved}
                  onClick={() => act({ type: 'approve' })}>
                  <span aria-hidden={!!ready}>{t.approve}</span>
                  <span aria-hidden={!ready}>{t.approved}</span>
                </button>
                <button disabled={!paired || !ready || requested === ticket.sendId} onClick={speak}>
                  {ready && requested === ticket.sendId ? t.requested : t.speak}
                </button>
              </> : <>
                {draft.text && <>
                  <blockquote lang={draft.language}>{draft.text}</blockquote>
                  <small><span lang={draft.language}>{languages.find(l => l.code === draft.language)?.label}</span>
                    {' · '}{t.voice}</small>
                </>}
                <button className="secondary" disabled={state.room.input}
                  onClick={() => act(paired
                    ? { type: 'reselect', questionId: q.id }
                    : { type: 'select', questionId: q.id, text: draft.text })}>
                  {paired && draft.text.trim() ? t.reselect : t.answer}
                </button>
              </>}
            </article>
          })}
        </>}
    </main>
  </>
}

function Family({ state, replies, offline, pause }: {
  state: Turn; replies: ReadonlyMap<string, Ticket>; offline: boolean; pause: () => void
}) {
  const { room, locale } = state
  const t = copy[locale]
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<Question>()
  const full = room.questions.length >= maxQuestions
  const empty = !room.questions.length
  function begin(question?: Question) {
    pause()
    setEditing(question)
    setText(question?.text ?? '')
    socket.emit('input', { ...at(room), type: 'inputStarted' })
  }
  function confirm() {
    const data = { ...at(room), text, language: locale }
    socket.emit('input', editing
      ? { ...data, type: 'corrected', id: editing.id, revision: editing.revision }
      : { ...data, type: 'confirmed' })
  }
  return <>
    <div className={empty && !room.input ? 'intro' : ''}>
      {empty && !room.input && <Bubbles />}
      <h1>{empty ? t.ask : t.family}</h1>
      {room.input ? <article>
        <textarea aria-label={t.ask} placeholder={t.ask} autoFocus maxLength={maxText}
          value={text} onChange={e => setText(e.target.value)} />
        <div className="row">
          <button disabled={offline || !text.trim()} onClick={confirm}>{t.confirm}</button>
          <button className="secondary" disabled={offline}
            onClick={() => socket.emit('input', { ...at(room), type: 'inputCancelled' })}>{t.cancel}</button>
        </div>
      </article> : <>
        <p>{full ? t.full : t.hint}</p>
        <button disabled={offline || full} onClick={() => begin()}>{t.next}</button>
      </>}
    </div>
    <div aria-live="polite">
      {room.questions.toReversed().map(q => {
        const reply = replies.get(q.id)
        return <article key={q.id}>
          <h2 lang={q.language}>{q.text}</h2>
          {reply && reply.revision === q.revision ? <>
            <blockquote lang={reply.language}>{reply.text}</blockquote>
            <small>{t.voice}</small>
          </> : <button disabled={offline || full || room.input} className="secondary"
            onClick={() => begin(q)}>{t.correct}</button>}
        </article>
      })}
    </div>
  </>
}

function Bubbles() {
  return <svg className="bubbles" viewBox="0 0 180 116" fill="none" aria-hidden="true">
    <path d="M68 79c-6 0-11-1-16-3l-21 9 5-20c-6-6-9-13-9-21C27 24 45 9 70 9s44 15 44 35-21 35-46 35Z" fill="#ffd29c"/>
    <path d="M112 101c7 0 13-1 18-3l21 10-5-20c6-6 9-13 9-21 0-20-19-36-44-36S66 47 66 67s20 34 46 34Z" fill="#126253" stroke="#faf9f5" strokeWidth="5"/>
    <path d="M96 67h.5m14 0h.5m14 0h.5" stroke="white" strokeWidth="7" strokeLinecap="round"/>
    <path d="m139 19 5-9m5 16 10-5M18 60l-8 4" stroke="#b16a37" strokeWidth="3.5" strokeLinecap="round"/>
  </svg>
}

createRoot(document.getElementById('root')!).render(<App />)
