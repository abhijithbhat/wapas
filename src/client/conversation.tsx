import { useState } from 'react'
import { at, maxQuestions, maxText, type Question } from '../room.ts'
import { turn, type Turn, type Action } from '../turn.ts'
import type { Language } from '../languages.ts'
import type { Reply } from '../protocol.ts'
import { copy, suggestions, type Words } from './copy.ts'
import { LanguageChoice, Arrow } from './controls.tsx'
import type { Request } from './session.ts'

type Props = {
  state: Turn
  t: Words
  act: (action: Action) => void
  request: Request
  canSend: boolean
  busy: boolean
  replies: readonly Reply[]
}

function RoomReplies({ replies, label, correction }: {
  replies: readonly Reply[]; label: string; correction?: (reply: Reply) => React.ReactNode
}) {
  return <section className="stack" aria-live="polite" aria-relevant="additions">
    {replies.length > 0 && <h2 className="section-title">{label}</h2>}
    {replies.toReversed().map(reply => <article className="panel pair" key={reply.sendId}>
      <h3 lang={reply.source.language}>{reply.source.text}</h3>
      <blockquote lang={reply.language}>{reply.text}</blockquote>
      {correction?.(reply)}
    </article>)}
  </section>
}

function pending({ state, replies }: Props) {
  return state.room.questions.filter(q =>
    !replies.some(r => r.source.id === q.id && r.source.revision === q.revision && !r.interim))
}

type Writing = { question?: Question; text: string; language: Language }
export function Family(props: Props) {
  const { state, t, canSend, busy, request, replies } = props
  const { room, locale } = state
  const [writing, setWriting] = useState<Writing | null>(null)
  const [composing, setComposing] = useState(false)
  const full = room.questions.length >= maxQuestions
  const questions = pending(props)
  const begin = () => request(s => s.emitWithAck('input', { ...at(room), type: 'inputStarted' }))
  function edit(q?: Question) {
    setWriting(q ? { question: q, text: q.text, language: q.language } : { text: '', language: locale })
    void begin()
  }
  async function submit() {
    if (composing || !writing || !room.input || !canSend) return
    const { question, text, language } = writing
    const data = { ...at(room), text, language }
    const ok = await request(s => s.emitWithAck('input', question
      ? { ...data, type: 'corrected', id: question.id, revision: question.revision }
      : { ...data, type: 'confirmed' }))
    if (ok) setWriting(null)
  }
  async function cancel() {
    if (!room.input || await request(s => s.emitWithAck('input', { ...at(room), type: 'inputCancelled' }))) {
      setWriting(null)
      setComposing(false)
    }
  }
  return <>
    <section className="panel stack">
      <h1>{t.family}</h1>
      {writing ? <>
        <div className="row"><label htmlFor="question">{t.prompt}</label>
          <LanguageChoice label={t.questionLanguage} value={writing.language}
            change={language => setWriting({ ...writing, language })} />
        </div>
        <textarea id="question" autoFocus lang={writing.language} value={writing.text}
          placeholder={t.prompt} maxLength={maxText} readOnly={busy && room.input}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          onChange={e => setWriting({ ...writing, text: e.target.value })} />
        <div className="row">
          <button className="quiet" disabled={busy} onClick={cancel}>{t.cancel}</button>
          {room.input
            ? <button disabled={!canSend || composing || !writing.text.trim()} onClick={submit}>
                {writing.question ? t.save : t.confirm}<Arrow />
              </button>
            : <button disabled={!canSend} onClick={begin}>{t.resume}</button>}
        </div>
      </> : <>
        <p>{full ? t.full : t.askHint}</p>
        <button disabled={full || !canSend} onClick={() => edit()}>{t.ask}<Arrow /></button>
      </>}
    </section>
    {!!questions.length && <section className="stack">
      <h2 className="section-title">{t.pending}</h2>
      {questions.toReversed().map(q => <article key={q.id} className="panel row">
        <h3 lang={q.language}>{q.text}</h3>
        <button className="secondary" disabled={!!writing || !canSend}
          onClick={() => edit(q)}>{t.correct}</button>
      </article>)}
    </section>}
    <RoomReplies replies={replies} label={t.replies} correction={({ source, interim }) =>
      !interim && room.questions.some(q => q.id === source.id && q.revision === source.revision) &&
      <button className="quiet" disabled={!!writing || !canSend} onClick={() => edit(source)}>{t.correct}</button>
    } />
  </>
}

function Composer({ question, state, act, t, canSend, request, busy }: Props & { question: Question }) {
  const [composing, setComposing] = useState(false)
  const draft = state.drafts.get(question.id)!
  const phrases = copy[draft.language]
  const options = suggestions(question.text, draft.language)
  function choose(text: string, interim = false) {
    act({ type: 'select', questionId: question.id, text, interim })
  }
  async function send() {
    if (composing || !canSend) return
    const review = turn(state, { type: 'approve' }).approval
    if (!review) return
    act({ type: 'approve' })
    const { roomId, generation, questionId, revision, language, text, draftVersion } = review
    const ok = await request(s => s.emitWithAck('send', {
      roomId, generation, questionId, revision, language, text, draftVersion, interim: draft.interim,
    }))
    if (ok) act({ type: 'sent', review })
  }
  return <article className="panel stack compose">
    <div className="source">
      <small>{t.replying}</small>
      <h2 lang={question.language}>{question.text}</h2>
    </div>
    <div className="row">
      <h3>{t.options}</h3>
      <LanguageChoice label={t.language} value={draft.language}
        change={language => act({ type: 'language', language })} />
    </div>
    <div className="choices" lang={draft.language}>
      {options.map(option => <button className="secondary" disabled={busy} key={option}
        onClick={() => choose(option)}>{option}</button>)}
    </div>
    <div className="choices" lang={draft.language}>
      {[phrases.repeat, phrases.moment].map(option => <button className="outline" disabled={busy}
        key={option} onClick={() => choose(option, true)}>{option}</button>)}
    </div>
    <textarea aria-label={t.draft} value={draft.text} lang={draft.language} placeholder={t.free}
      maxLength={maxText} readOnly={busy} onChange={e => act({ type: 'edit', text: e.target.value })}
      onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)} />
    <div className="row">
      <button className="quiet" disabled={!draft.text || busy} onClick={() => act({ type: 'discard', questionId: question.id })}>
        {t.discard}
      </button>
      <button disabled={!canSend || !draft.text.trim() || composing} onClick={send}>{t.send}<Arrow /></button>
    </div>
    <small>{t.privacy}</small>
  </article>
}

export function Participant(props: Props) {
  const { state, replies, act, t, busy } = props
  const { room, drafts } = state
  const questions = pending(props)
  const active = questions.find(q => q.id === state.selected)
  const others = questions.filter(q => q !== active)
  const conflict = !active && others.some(q => drafts.get(q.id)?.text)
  return <>
    {room.input ? <p className="notice" role="status">{t.paused}</p>
      : conflict ? <p className="notice" role="status">{t.conflict}</p>
      : !questions.length && <section className="center panel"><h1>{t.waiting}</h1><p>{t.privacy}</p></section>}
    {active && <Composer key={active.id} {...props} question={active} />}
    {!!others.length && <section className="stack">
      <h2 className="section-title">{t.pending}</h2>
      {others.map(q => {
        const draft = drafts.get(q.id)!
        return <article className="panel stack" key={q.id}>
          {q.revision > 1 && <small>{t.corrected}</small>}
          <h3 lang={q.language}>{q.text}</h3>
          {draft.text && <div className="held">
            {draft.source && draft.source.revision !== q.revision &&
              <p>{t.earlier} · <span lang={draft.source.language}>{draft.source.text}</span></p>}
            <small>{t.draft}</small>
            <blockquote lang={draft.language}>{draft.text}</blockquote>
          </div>}
          <div className="row">
            <button disabled={room.input || busy} className={draft.text ? '' : 'secondary'}
              onClick={() => act({ type: 'reselect', questionId: q.id })}>{draft.text ? t.back : t.answer}</button>
            {draft.text && <button className="quiet" disabled={room.input || busy}
              onClick={() => act({ type: 'discard', questionId: q.id })}>{t.discard}</button>}
          </div>
        </article>
      })}
    </section>}
    <RoomReplies replies={replies} label={t.sent} />
  </>
}
