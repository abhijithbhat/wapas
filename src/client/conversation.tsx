import { useRef, useState } from 'react'
import { at, maxQuestions, maxText, type Question, type Ticket } from '../room.ts'
import { turn, type Turn, type Action } from '../turn.ts'
import { languageInfo, speakable, stockVoice, type Language } from '../languages.ts'
import type { PersonalView, Reply, VoiceMode } from '../protocol.ts'
import { personalText } from '../personal.ts'
import { copy, suggestions, type Words } from './copy.ts'
import { LanguageChoice, Arrow } from './controls.tsx'
import { rememberSpeaker, type ChangePersonal, type Request, type SpeechState } from './session.ts'
import { PrivateCheck } from './personal.tsx'
import type { Playback } from './playback.ts'
import { QuestionMic } from './question-mic.tsx'
import { questionCopy } from './question-copy.ts'

type Props = {
  state: Turn
  t: Words
  act: (action: Action) => void
  request: Request
  canSend: boolean
  busy: boolean
  replies: readonly Reply[]
  live: boolean
  speak: (preview?: boolean) => void
  speech: SpeechState
  personal: PersonalView | undefined
  mode: VoiceMode
  playCheck: (() => void) | null
  changePersonal: ChangePersonal
  playing: boolean
}

function VoiceLabel({ language, voice, t }: { language: Language; voice: string; t: Words }) {
  const choice = stockVoice(language, voice)
  return <small className="voice">
    <strong>{choice ? t.synthetic : voice === 'personal' ? t.personalMode : t.voiceUnavailable}</strong>
    {' · '}<span lang={language}>{languageInfo(language).label}</span>
    {choice && <> · <span lang="en">{choice.name}</span></>}
  </small>
}

function RoomReplies({ replies, label, correction, t }: {
  replies: readonly Reply[]; label: string; t: Words; correction?: (reply: Reply) => React.ReactNode
}) {
  return <section className="stack" aria-live="polite" aria-relevant="additions">
    {replies.length > 0 && <h2 className="section-title">{label}</h2>}
    {replies.toReversed().map(reply => <article className="panel pair" key={reply.sendId}>
      <h3 lang={reply.source.language}>{reply.source.text}</h3>
      <blockquote lang={reply.language}>{reply.text}</blockquote>
      {reply.voice && <VoiceLabel language={reply.language} voice={reply.voice} t={t} />}
      {correction?.(reply)}
    </article>)}
  </section>
}

function pending({ state, replies }: Props) {
  return state.room.questions.filter(q =>
    !replies.some(r => r.source.id === q.id && r.source.revision === q.revision && !r.interim))
}

type Writing = {
  question?: Question; text: string; language: Language
  microphone?: boolean; review?: 'edit' | 'sample'
}
export function Family(props: Props & {
  player: Playback; waiting: Ticket | null; connected: boolean; recognition: string | undefined
}) {
  const { state, t, canSend, busy, request, replies, waiting, player } = props
  const { room, locale } = state
  const [writing, setWriting] = useState<Writing | null>(null)
  const [composing, setComposing] = useState(false)
  const [cancelled, setCancelled] = useState(false)
  const attempt = useRef(0)
  const mic = questionCopy[locale]
  const full = room.questions.length >= maxQuestions
  const questions = pending(props)
  const begin = () => {
    player.startInput()
    return request(s => s.emitWithAck('input', { ...at(room), type: 'inputStarted' }))
  }
  const source = waiting && room.questions.find(q => q.id === waiting.questionId)
  function edit(q?: Question, microphone = false) {
    setCancelled(false)
    setWriting(q ? { question: q, text: q.text, language: q.language } : { text: '', language: locale, microphone })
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
      setCancelled(!!writing?.microphone || !!writing?.review)
    }
  }
  return <>
    {waiting && source && <section className="panel stack" aria-live="polite">
      <h3 lang={source.language}>{source.text}</h3>
      <blockquote lang={waiting.language}>{waiting.text}</blockquote>
      <VoiceLabel language={waiting.language} voice={waiting.voice} t={t} />
      <button onClick={() => void player.play()}>{t.play}</button>
    </section>}
    <section className="panel stack">
      <h1>{writing?.microphone && props.connected && room.input ? mic.voice : t.family}</h1>
      {cancelled && <p role="status">{mic.cancelled}</p>}
      {writing?.microphone && props.connected && room.input
        ? <QuestionMic key={room.generation} room={room} locale={locale}
            permission={props.live ? props.recognition ?? null : 'practice'}
            nextAttempt={() => ++attempt.current} cancel={cancel}
            language={writing.language} change={language => setWriting({ ...writing, language })}
            edit={(text, sample) => setWriting({ ...writing, microphone: false,
              ...(text !== undefined && { text, review: sample ? 'sample' : 'edit' }) })} />
        : writing?.microphone && busy ? <p role="status">{t.connecting}</p>
        : writing ? <>
        {writing.microphone && <p role="status">{mic.cancelled}</p>}
        {writing.review && <p role="status" className="notice">{mic[writing.review]}</p>}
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
          {writing.review && room.input && <button className="outline" disabled={!canSend || composing}
            onClick={() => setWriting({ ...writing, microphone: true })}>{mic.retry}</button>}
          {room.input
            ? <button disabled={!canSend || composing || !writing.text.trim()} onClick={submit}>
                {writing.question ? t.save : t.confirm}<Arrow />
              </button>
            : <button disabled={!canSend} onClick={() => {
              setWriting({ ...writing, microphone: false })
              void begin()
            }}>{t.resume}</button>}
        </div>
      </> : <>
        <p>{full ? t.full : t.askHint}</p>
        <div className="choices">
          <button disabled={full || !canSend} onClick={() => edit()}>{t.ask}<Arrow /></button>
          <button className="secondary" disabled={full || !canSend} onClick={() => edit(undefined, true)}>
            <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
              <rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" />
            </svg>{mic.voice}
          </button>
        </div>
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
    <RoomReplies t={t} replies={replies} label={t.replies} correction={({ source, interim }) =>
      !interim && room.questions.some(q => q.id === source.id && q.revision === source.revision) &&
      <button className="quiet" disabled={!!writing || !canSend} onClick={() => edit(source)}>{t.correct}</button>
    } />
  </>
}

function Composer({ question, state, act, t, canSend, request, busy, live, speak, speech, playing,
  mode, personal, playCheck, changePersonal }: Props & { question: Question }) {
  const draft = state.drafts.get(question.id)!
  // Keep the IME and language announcement stable while updating the recoverable draft.
  const [composing, setComposing] = useState<typeof draft | null>(null)
  const [choosing, setChoosing] = useState(false)
  const voiceToggle = useRef<HTMLButtonElement>(null)
  const preview = composing ?? draft
  const { language, languageSource } = preview
  const { label, voices } = languageInfo(language)
  const voice = stockVoice(language, preview.voice)
  const manual = languageSource === 'manual'
  const pendingVoice = speech === 'pending' || speech === 'checking'
  const selected = live && mode === 'personal' && preview.voice === 'personal'
  const checked = personal?.phase === 'ready' && personal.checked.includes(language)
  const stock = voice && (!live || mode === 'stock')
  const available = stock || (selected && checked && personalText(language, draft.text))
  const ready = canSend && !composing && !!draft.text.trim() && !pendingVoice
  const phrases = copy[language]
  const options = suggestions(question.text, language)
  function choose(text: string, interim = false) {
    act({ type: 'select', questionId: question.id, text, interim })
  }
  async function send() {
    if (!ready) return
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
      <LanguageChoice label={t.language} value={language}
        auto={{ label: t.auto, active: !manual, choose: () => act({ type: 'language', language: 'auto' }) }}
        change={language => act({ type: 'language', language })} />
    </div>
    <div className="choices" lang={language}>
      {options.map(option => <button className="secondary" disabled={busy} key={option}
        onClick={() => choose(option)}>{option}</button>)}
    </div>
    <div className="choices" lang={language}>
      {[phrases.repeat, phrases.moment].map(option => <button className="outline" disabled={busy}
        key={option} onClick={() => choose(option, true)}>{option}</button>)}
    </div>
    <textarea aria-label={t.draft} value={draft.text} lang={language} placeholder={t.free}
      maxLength={maxText} readOnly={busy} onChange={e => act({ type: 'edit', text: e.target.value })}
      onCompositionStart={() => {
        setComposing(draft)
        act({ type: 'pause' })
      }}
      onCompositionEnd={e => {
        setComposing(null)
        act({ type: 'edit', text: e.currentTarget.value })
      }} />
    <div className="voice-review stack">
      <div className="row">
        <small className="selection" role="status" aria-atomic="true">
          {manual ? t.manualLanguage : t[languageSource]} · <span lang={language}>{label}</span>
          {' · '}{stock ? <strong lang="en">{voice.name}</strong> : selected ? t.personalMode : t.voiceUnavailable}
        </small>
        <button ref={voiceToggle} className="quiet" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          {t.changeVoice}
        </button>
      </div>
      {choosing && <div className="voice-options" role="group" aria-label={t.changeVoice}>
        <strong>{t.synthetic}</strong>
        <div className="choices">
          {voices.map(({ speaker, name }) => <button key={speaker} disabled={busy || !!composing} lang="en"
            aria-pressed={!!stock && preview.voice === speaker} className={stock && preview.voice === speaker ? '' : 'outline'}
            onClick={() => {
              rememberSpeaker(language, speaker)
              if (live && personal && mode !== 'stock') void changePersonal({ action: 'stock' }, speaker)
              else act({ type: 'voice', voice: speaker })
              setChoosing(false)
              voiceToggle.current?.focus()
            }}>{name}</button>)}
        </div>
        <small>{t.saveVoice}</small>
      </div>}
      {live && stock && <>
        <small className="voice"><strong>{t.synthetic}</strong></small>
        <small>{draft.text.trim() && !speakable(draft.text) ? t.tooLong : t.voiceHelp}</small>
      </>}
      {selected && <small>{!checked ? t.checkFirst : draft.text.trim() && !speakable(draft.text) ? t.tooLong
        : draft.text.trim() && !available ? t.nativeOnly : t.personalHelp}</small>}
      {live && <PrivateCheck t={t} personal={personal} mode={mode} change={changePersonal}
        language={language} draftVersion={state.draftVersion} check={() => speak(true)} play={playCheck}
        checking={speech === 'checking'} busy={!canSend || playing || !!composing || pendingVoice} />}
      {speech === 'pending' && <p role="status">{t.preparing}</p>}
    </div>
    <div className="row">
      <button className="quiet" disabled={!draft.text || busy} onClick={() => act({ type: 'discard', questionId: question.id })}>
        {t.discard}
      </button>
      <button className={live ? 'secondary' : ''} disabled={!ready} onClick={send}>{t.send}<Arrow /></button>
      {live && <button disabled={!ready || !available || playing || !speakable(draft.text)}
        onClick={() => speak()}>{t.speak}</button>}
    </div>
    {pendingVoice && <button className="outline" onClick={() => act({ type: 'pause' })}>{t.cancelSpeech}</button>}
    {!live && <small>{t.privacy}</small>}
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
    <RoomReplies t={t} replies={replies} label={t.sent} />
  </>
}
