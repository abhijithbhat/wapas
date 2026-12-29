import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { voiceCopy } from '../voice.ts'
import { FamilySpeech, ReceivedVoice } from './voice.tsx'
import { at, draftId, type Target, maxQuestions, maxReplies, maxText, targetOf, type Question, type QuestionRef, type Ticket } from '../room.ts'
import { binding, needsTranslation, outgoing, turn, verified, type Turn, type Action } from '../turn.ts'
import { detectReplyLanguage } from '../detect.ts'
import { clarification } from '../ideas.ts'
import { htmlLang, languageInfo, speakable, stockVoice, type Language } from '../languages.ts'
import { checkable, originalFor, type Original, type IdeaPermission, type PersonalView, type Reply, type TranslationPermission, type Understanding, type VoiceMode } from '../protocol.ts'
import { practiceQuestions, type Purpose, type SpeakerGender } from '../translation.ts'
import { personalText } from '../personal.ts'
import { copy, practiceOptions, type Words } from './copy.ts'
import { LanguageChoice, Arrow } from './controls.tsx'
import { newMessageId, rememberSpeaker, type ChangePersonal, type ReadCheck, type Request, type SpeechState } from './session.ts'
import { CheckRecord, CheckRequest, Meaning, QuotedMessage } from './understanding.tsx'
import { understandingCopy } from './understanding-copy.ts'
import { storyCopy } from './story-copy.ts'
import { PrivateCheck } from './personal.tsx'
import type { Playback } from './playback.ts'
import { QuestionMic } from './question-mic.tsx'
import { questionCopy } from './question-copy.ts'
import { Profiles, Shortcuts, TranslationPanel, Verification } from './translation.tsx'
import { translationCopy } from './translation-copy.ts'

type Props = {
  state: Turn
  t: Words
  act: (action: Action) => void
  request: Request
  canSend: boolean
  busy: boolean
  replies: readonly Reply[]
  checks: readonly Understanding[]
  readCheck: ReadCheck
  holding: QuestionRef | null
  changeHold: (target: QuestionRef, active: boolean) => Promise<void>
  holdBusy: boolean
  ideas: IdeaPermission | undefined
  getIdeas: () => void
  allowIdeas: (allowed: boolean) => void
  translation: TranslationPermission | undefined
  hosted: boolean
  guest: boolean
  translate: (purpose: Purpose, reading?: Language, gender?: SpeakerGender) => void
  allowTranslation: (allowed: boolean) => void
  live: boolean
  speak: (preview?: boolean) => void
  speech: SpeechState
  generating: boolean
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
    {' · '}<span lang={htmlLang(language)}>{languageInfo(language).label}</span>
    {choice && <> · <span lang="en">{choice.name}</span></>}
  </small>
}

export function OriginalLink({ original, t }: { original: Original; t: Words }) {
  return <button className="quiet" aria-controls={'sent-' + original.sendId}
    onClick={() => document.getElementById('sent-' + original.sendId)?.focus()}>{t.originalMessage}</button>
}

function Reference({ original, t }: { original: Original; t: Words }) {
  return <div className="reference">
    {original.kind === 'reply' && <>
      <small>{t.originalQuestion}</small>
      <p lang={htmlLang(original.source.language)}>{original.source.text}</p>
    </>}
    <OriginalLink original={original} t={t} />
    <p lang={htmlLang(original.language)}>{original.text}</p>
  </div>
}

function RoomReplies({ replies, correction, correctMe, t, children, state, checks, checkAction, reopen }: {
  replies: readonly Reply[]; t: Words; children?: React.ReactNode; state: Turn; checks: readonly Understanding[]
  checkAction?: (original: Original) => React.ReactNode
  reopen?: (id: string) => (() => void) | undefined
  correction?: (reply: Extract<Reply, { kind: 'reply' }>) => React.ReactNode
  correctMe?: (reply: Original) => React.ReactNode
}) {
  const cards = replies.toReversed().map(reply => {
    const original = reply.kind === 'clarification' && originalFor(replies, reply.originalId)
    const check = checks.find(item => item.originalId === reply.sendId)
    const answered = reply.kind === 'clarification' && checks.find(item => item.id === reply.checkId)
    return <article className={'panel pair ' + reply.kind} key={reply.sendId}
      id={'sent-' + reply.sendId} tabIndex={-1}>
      {reply.kind === 'reply' ? <h3 id={'source-' + reply.sendId} lang={htmlLang(reply.source.language)}>{reply.source.text}</h3>
        : <h3>{reply.kind === 'message' ? t.newMessage : t.clarification}</h3>}
      {original && <Reference original={original} t={t} />}
      {answered && <Meaning check={answered} locale={state.locale} family={!!checkAction}/>}
      <blockquote id={'words-' + reply.sendId} lang={htmlLang(reply.language)}>{reply.text}</blockquote>
      {reply.note && correction && <ReceivedVoice note={reply.note} locale={state.locale}/>}
      {reply.kind === 'reply' && reply.source.note && !correction &&
        <ReceivedVoice note={reply.source.note} locale={state.locale}/>}
      {reply.voice && <VoiceLabel language={reply.language} voice={reply.voice} t={t} />}
      {check && <CheckRecord check={check} room={state.room} replies={replies} locale={state.locale}
        reopen={reopen?.(check.id)}/>}
      {!check && reply.kind !== 'clarification' && checkable(state.room, replies, reply.sendId) && checkAction?.(reply)}
      {reply.kind === 'reply' && correction?.(reply)}
      {reply.kind !== 'clarification' ? correctMe?.(reply)
        : correctMe && <small>{t.clarificationSent}</small>}
    </article>
  })
  // Family sees the newest delivery before open questions. Older cards stay
  // reachable without announcing them a second time or duplicating their IDs.
  const title = correction ? t.latest : replies.some(item => item.kind !== 'reply') ? t.sentAll : t.sent
  return <>
    <section className="stack history" aria-live="polite" aria-relevant="additions">
      {cards.length > 0 && <h2 className="section-title">{title}</h2>}
      {correction ? cards[0] : cards}
    </section>
    {children}
    {correction && cards.length > 1 && <section className="stack history">
      <h2 className="section-title">{t.earlierMessages}</h2>
      {cards.slice(1)}
    </section>}
  </>
}

function pending({ state, replies }: Props) {
  return state.room.questions.filter(q =>
    !replies.some(r => r.kind === 'reply' && r.source.id === q.id && r.source.revision === q.revision && !r.interim))
}

function sameQuestion(ref: QuestionRef | null | undefined, q: Question) {
  return ref?.questionId === q.id && ref.revision === q.revision
}

type Writing = {
  question?: Question; text: string; language: Language
  manual?: boolean
  checking?: Original
  microphone?: boolean; review?: 'edit' | 'sample'; example?: boolean
}
export function Family(props: Props & {
  player: Playback; waiting: Ticket | null; connected: boolean; recognition: string | undefined
}) {
  const { state, t, request, replies, waiting, player } = props
  const [processing, lock] = useState(false)
  const busy = processing || props.busy
  const canSend = !processing && props.canSend
  const { room, locale } = state
  const newQuestion = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const [writing, setWriting] = useState<Writing | null>(null)
  const lastVoice = useRef(room.questions.at(-1)?.note?.id)
  useLayoutEffect(() => {
    const note = room.questions.at(-1)?.note
    if (note && note.id !== lastVoice.current && !room.input) setWriting(null)
    lastVoice.current = note?.id
  }, [room])
  const [reviewed, review] = useState<Writing | null>(null)
  const check = writing?.checking
  const valid = !!check && checkable(room, replies, check.sendId)
  const checking = valid && reviewed === writing && room.input && props.connected
  useLayoutEffect(() => {
    // A snapshot can arrive even if the sending tab lost the acknowledgement.
    if (check && props.checks.some(item => item.originalId === check.sendId)) {
      returnFocus.current = document.getElementById('sent-' + check.sendId)
      setWriting(null)
      review(null)
    }
  }, [check, props.checks])
  const checkWords = understandingCopy[locale]
  const checkTitle = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { review(null) }, [locale, room.generation, props.connected])
  useLayoutEffect(() => {
    if (checking) checkTitle.current?.focus()
  }, [checking])
  const [composing, setComposing] = useState(false)
  const [cancelled, setCancelled] = useState(false)
  const attempt = useRef(0)
  const mic = questionCopy[locale]
  const tr = translationCopy[locale]
  const full = room.questions.length >= maxQuestions
  // Keep the held question in view as more questions arrive.
  const questions = pending(props).reverse()
    .sort((a, b) => Number(sameQuestion(props.holding, b)) - Number(sameQuestion(props.holding, a)))
  const begin = () => {
    player.startInput()
    return request(s => s.emitWithAck('input', { ...at(room), type: 'inputStarted' }))
  }
  const original = waiting?.kind === 'clarification' && originalFor(replies, waiting.originalId)
  const waitingCheck = waiting?.kind === 'clarification' && props.checks.find(item => item.id === waiting.checkId)
  const source = waiting && room.questions.find(q => q.id === waiting.questionId)
  useLayoutEffect(() => {
    if (writing || !returnFocus.current) return
    const target = returnFocus.current
    returnFocus.current = null
    if (target.isConnected && target !== document.body && !target.matches(':disabled')) target.focus()
    else newQuestion.current?.focus()
  }, [writing])
  function edit(q?: Question, source?: 'microphone' | 'example', text = '') {
    returnFocus.current = document.activeElement as HTMLElement
    setCancelled(false)
    setWriting(q ? { question: q, text: q.text, language: q.language }
      : { text, language: locale, microphone: source === 'microphone', example: source === 'example' })
    void begin()
  }
  async function submit() {
    if (composing || !writing || !room.input || !canSend) return
    const { question, text, language } = writing
    const data = { ...at(room), text, language }
    if (check) {
      if (!checking) return
      const ok = await request(s => s.emitWithAck('understand', { ...data, originalId: check.sendId }))
      review(null)
      if (ok) {
        returnFocus.current = document.getElementById('sent-' + check.sendId)
        setWriting(null)
      }
      return
    }
    const ok = await request(s => s.emitWithAck('input', question
      ? { ...data, type: 'corrected', id: question.id, revision: question.revision }
      : { ...data, type: 'confirmed' }))
    if (ok) setWriting(null)
  }
  async function cancel() {
    if (!room.input || await request(s => s.emitWithAck('input', { ...at(room), type: 'inputCancelled' }))) {
      setWriting(null)
      review(null)
      setComposing(false)
      setCancelled(!!writing?.microphone || !!writing?.review)
    }
  }
  return <>
    {waiting && (original || source || waiting.kind === 'message') && <section className="panel stack ready-audio" aria-live="polite">
      <h2>{t.listenNow}</h2>
      {original ? <><h3>{t.clarification}</h3><Reference original={original} t={t} /></>
        : source ? <h3 lang={htmlLang(source.language)}>{source.text}</h3> : <h3>{t.newMessage}</h3>}
      {waitingCheck && <Meaning check={waitingCheck} locale={locale} family/>}
      <blockquote id="to-play" lang={htmlLang(waiting.language)}>{waiting.text}</blockquote>
      <VoiceLabel language={waiting.language} voice={waiting.voice} t={t} />
      <button aria-describedby="to-play" onClick={() => void player.play()}>{t.play}</button>
    </section>}
    {props.translation && <details className="panel" open={props.guest ? undefined : true}>
      <summary>{props.translation.allowed ? tr.revoke : tr.allow}</summary>
      <p id="family-translation">{tr.family}</p>
      <button className="outline" aria-describedby="family-translation"
        onClick={() => props.allowTranslation(!props.translation?.allowed)}>
        {props.translation.allowed ? tr.revoke : tr.allow}
      </button>
    </details>}
    <section className="panel stack ask-panel">
      <h1 ref={checkTitle} tabIndex={-1}>{check ? checkWords.title : writing?.microphone && props.connected && room.input ? mic.voice
        : writing?.question ? t.correct : writing ? t.ask : replies.length ? t.conversation
        : questions.length && !waiting ? t.theirTurn : t.family}</h1>
      {cancelled && <p role="status">{mic.cancelled}</p>}
      {check && <QuotedMessage original={check} locale={locale}/>}
      {writing?.microphone && props.connected && room.input
        ? <QuestionMic hosted={props.hosted || props.guest} key={room.generation} room={room} locale={locale}
            permission={props.live ? props.recognition ?? null : props.guest ? 'original' : 'practice'}
            delivery={props.guest && !check ? { blocked: !canSend, sent: () => setWriting(null) } : undefined}
            nextAttempt={() => ++attempt.current} cancel={cancel}
            language={writing.language} change={language => setWriting({ ...writing, language })}
            edit={(text, sample, detected) => setWriting({ ...writing, language: detected ?? writing.language, microphone: false,
              ...(text !== undefined && { text, review: sample ? 'sample' : 'edit' }) })} />
        : writing?.microphone && busy ? <p role="status">{t.connecting}</p>
        : checking && writing ? <>
          <div className="check-meaning" id="review-understanding">
            <small>{checkWords.label} · <span lang={htmlLang(writing.language)}>{languageInfo(writing.language).label}</span></small>
            <p lang={htmlLang(writing.language)}>{writing.text}</p>
          </div>
          <div className="row">
            <button className="outline" disabled={busy} onClick={() => review(null)}>{storyCopy[locale].edit}</button>
            <button disabled={!canSend} aria-describedby="review-understanding"
              onClick={event => { if (event.detail <= 1) void submit() }}>{checkWords.send}</button>
          </div>
          <button className="quiet" disabled={busy} onClick={cancel}>{t.cancel}</button>
        </>
        : writing ? <>
        {writing.microphone && <p role="status">{mic.cancelled}</p>}
        {writing.review && <p role="status" className="notice">{check ? checkWords[writing.review] : mic[writing.review]}</p>}
        {writing.example && <p role="status" className="notice">{mic.checkExample}</p>}
        {check && <small>{valid ? checkWords.private : checkWords.changed}</small>}
        <div className="row"><label htmlFor="question">{check ? checkWords.label : t.prompt}</label>
          <LanguageChoice label={t.questionLanguage} value={writing.language} disabled={busy}
            change={language => setWriting({ ...writing, language, manual: true })} />
        </div>
        <textarea id="question" autoFocus lang={htmlLang(writing.language)} value={writing.text}
          placeholder={check ? checkWords.label : t.prompt} maxLength={maxText} readOnly={busy && room.input}
          onCompositionStart={() => setComposing(true)} onCompositionEnd={() => setComposing(false)}
          onChange={e => {
            const text = e.target.value
            const detect = props.hosted && !writing.manual && !writing.review && !writing.question && !check
            setWriting({ ...writing, text, language: detect ? detectReplyLanguage(text) ?? writing.language : writing.language })
          }} />
        {props.guest && props.live && !check && !writing.question && room.input && !!writing.text.trim() &&
          <FamilySpeech key={writing.language + room.generation} language={writing.language} text={writing.text} locale={locale}
            busy={!canSend || composing} lock={lock} sent={() => setWriting(null)}
            apply={(text, language) => setWriting({ ...writing, text, manual: true, language })}/>}
        <div className="row actions">
          {valid && room.input && <button disabled={!canSend || composing || !writing.text.trim()}
            onClick={() => review(writing)}>{t.review}<Arrow/></button>}
          <button className="quiet" disabled={busy} onClick={cancel}>{t.cancel}</button>
          {valid && room.input && !writing.text && !writing.review && <button className="outline" disabled={!canSend || composing}
            onClick={() => setWriting({ ...writing, microphone: true })}>{mic.voice}</button>}
          {writing.review && room.input && <button className="outline" disabled={!canSend || composing}
            onClick={() => setWriting({ ...writing, microphone: true })}>{mic.retry}</button>}
          {room.input
            ? !check && <button disabled={!canSend || composing || !writing.text.trim()} onClick={submit}>
                {writing.question ? t.save : t.confirm}<Arrow />
              </button>
            : <button disabled={!canSend} onClick={() => {
              setWriting({ ...writing, microphone: false })
              void begin()
            }}>{t.resume}</button>}
        </div>
      </> : <>
        <p>{full ? t.full : t.askHint}</p>
        {!props.guest && !props.live && !full && <small>{mic.practice}</small>}
        <div className="choices">
          <button ref={newQuestion} className={waiting || props.playing ? 'outline' : ''} disabled={full || !canSend} onClick={() => edit()}>{t.ask}<Arrow /></button>
          <button className="secondary" disabled={full || !canSend} onClick={() => edit(undefined, 'microphone')}>
            <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true">
              <rect x="9" y="2" width="6" height="13" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8" />
            </svg>{mic.voice}
          </button>
        </div>
        {!props.guest && !props.live && !full && <details className="practice-questions">
          <summary>{mic.examples}</summary>
          <div className="stack">
            {practiceQuestions.map(example => <button className="outline" key={example[locale]} lang={htmlLang(locale)}
              disabled={!canSend} onClick={() => edit(undefined, 'example', example[locale])}>
              {example[locale]}
            </button>)}
          </div>
        </details>}
      </>}
    </section>
    <RoomReplies t={t} replies={replies} state={state} checks={props.checks} checkAction={original =>
      replies.length < maxReplies && <button className="quiet check-start" hidden={!!check} disabled={!!writing || !canSend}
        aria-describedby={'words-' + original.sendId} onClick={event => {
          returnFocus.current = event.currentTarget
          setCancelled(false)
          setWriting({ checking: original, text: '', language: locale })
          void begin()
        }}>{checkWords.ask}</button>
    } correction={({ source, interim, sendId }) =>
      !check && !interim && (!source.note || source.note.speaker) && room.questions.some(q => q.id === source.id && q.revision === source.revision) &&
      <button className="quiet" disabled={!!writing || !canSend} aria-describedby={'source-' + sendId} onClick={() => edit(source)}>{t.correct}</button>
    }>
      {!!questions.length && <section className="stack">
        <h2 className="section-title">{t.pending}</h2>
        {questions.map(q => {
          const held = sameQuestion(props.holding, q)
          return <article key={q.id} className={held ? 'panel row holding' : 'panel row'}>
            <div role="status" aria-atomic="true">
              {held && <p>{t.answering}</p>}
              <h3 id={'pending-' + q.id} lang={htmlLang(q.language)}>{q.text}</h3>
            </div>
            {(!q.note || q.note.speaker) && <button className="outline" disabled={!!writing || !canSend}
              aria-describedby={'pending-' + q.id} onClick={() => edit(q)}>{t.correct}</button>}
          </article>
        })}
      </section>}
    </RoomReplies>
    {props.ideas && (props.ideas.allowed || !room.questions.at(-1)?.note || room.questions.at(-1)?.note?.speaker) && <section className="panel stack">
      <p id="family-ideas">{t.familyIdeas}</p>
      <button className="outline" aria-describedby="family-ideas"
        onClick={() => props.allowIdeas(!props.ideas?.allowed)}>
        {props.ideas.allowed ? t.revokeIdeas : t.allowIdeas}
      </button>
    </section>}
  </>
}

function Hold({ question, holding, holdBusy, changeHold, t, canSend }: Pick<Props,
  'holding' | 'holdBusy' | 'changeHold' | 't' | 'canSend'> & { question: Question }) {
  const held = sameQuestion(holding, question)
  return <div className={held ? 'turn-control holding' : 'turn-control'}>
    <p role="status">{held && t.holding}</p>
    <button className="outline" aria-pressed={held} aria-describedby={'question-' + question.id}
      disabled={holdBusy || !canSend}
      onClick={() => void changeHold({ questionId: question.id, revision: question.revision }, !held)}>
      {held ? t.release : t.hold}
    </button>
  </div>
}

function ReplyIdeas({ state, t, act, getIdeas, disabled }: Pick<Props, 'state' | 't' | 'act' | 'getIdeas'> & {
  disabled: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const key = binding(state)
  if (!key || key.kind) return null
  const status = state.ideaStatus
  const labels = {
    idle: t.getIdeas, loading: t.loadingIdeas, ready: expanded ? t.hideIdeas : t.showIdeas,
    neutral: t.neutralIdeas, unavailable: t.noIdeas,
  }
  const inactive = disabled || (status !== 'idle' && status !== 'ready')
  // Reserve space for every label. A completion only changes the label.
  // Opening a list and filling the editor each require a separate user action.
  return <div className="idea-panel">
    <small id="idea-disclosure">{t.ideaDisclosure}</small>
    <div role="status" aria-atomic="true">
      <button className="secondary idea-toggle" aria-describedby="idea-disclosure"
        aria-expanded={status === 'ready' ? expanded : undefined} aria-disabled={inactive}
        onClick={() => {
          if (inactive) return
          if (status === 'idle') getIdeas()
          else setExpanded(!expanded)
        }}>
        {Object.entries(labels).map(([phase, label]) =>
          <span key={phase} aria-hidden={status !== phase}>{label}</span>)}
      </button>
    </div>
    {expanded && status === 'ready' && <div className="stack">
      <small>{t.privateIdeas}</small>
      <div className="choices" lang={htmlLang(state.drafts.get(key.questionId)!.language)}>
        {state.suggestions.map(text => <button className="outline" key={text} disabled={disabled}
          onClick={() => act({ type: 'select', questionId: key.questionId, ideaKey: key, text })}>{text}</button>)}
      </div>
    </div>}
  </div>
}

function Composer(props: Props & { question?: Question; original?: Original; cancelMessage?: () => void }) {
  const { question, original, state, act, t, canSend, request, busy, live, speak, speech, playing,
    mode, personal, playCheck, changePersonal } = props
  const draft = state.drafts.get(state.selected!)!
  // Keep the IME and language announcement stable while updating the recoverable draft.
  const [composing, setComposing] = useState<typeof draft | null>(null)
  const [editingPreview, setEditingPreview] = useState(false)
  const [choosing, setChoosing] = useState(false)
  const voiceToggle = useRef<HTMLButtonElement>(null)
  // Set the initial density once. Language switches and typing must not
  // collapse a disclosure the participant is already using.
  const [wide] = useState(() => window.matchMedia('(min-width: 58em)').matches)
  const preview = composing ?? draft
  const { language: input, languageSource } = preview
  const language = preview.spoken ?? input
  const text = outgoing(state, draft)
  const translated = needsTranslation(draft)
  const tr = translationCopy[state.locale]
  const check = original && props.checks.find(item => item.id === state.clarification?.checkId)
  const retired = check && (check.confirmed || !checkable(state.room, props.replies, check.originalId))
  // A local phrase profile never changes the other seat in this room.
  const recipient = <small id="recipient">{tr.recipient} · {t.connectedFamily}</small>
  const changed = original?.kind === 'reply' && state.room.questions.find(q =>
    q.id === original.source.id && q.revision !== original.source.revision)
  const controls = { ...props, disabled: busy || !!composing, composing: setEditingPreview }
  const { label, voices } = languageInfo(language)
  const voice = stockVoice(language, preview.voice)
  const manual = languageSource === 'manual'
  const pendingVoice = speech === 'pending' || speech === 'checking'
  const selected = live && mode === 'personal' && preview.voice === 'personal'
  const checked = personal?.phase === 'ready' && personal.checked.includes(language)
  const stock = voice && (!live || mode === 'stock')
  const available = stock || (selected && checked && personalText(language, text))
  const ready = canSend && !retired && !state.room.input && !composing && !editingPreview && !!draft.text.trim() && !pendingVoice &&
    (!translated || verified(state))
  const description = translated ? 'recipient source-title outgoing' : check ? 'source-title outgoing' : 'outgoing'
  const phrases = copy[input]
  const options = question && !live && !props.guest && !sameQuestion(state.requestedFor, question)
    ? practiceOptions(question.text, input) : []
  const offerIdeas = question && (!question.note || question.note.speaker) && props.ideas?.allowed && question.id === state.room.questions.at(-1)?.id
  // A suggestion failure can revoke the grant. Keep manual choices in place.
  const [initiallyOpen] = useState(wide || (!!props.ideas && !props.guest))
  function choose(text: string, interim = false) {
    if (question) act({ type: 'select', questionId: question.id, text, interim })
  }
  async function send() {
    if (!ready) return
    const review = turn(state, { type: 'approve' }).approval
    if (!review) return
    act({ type: 'approve' })
    const { roomId, generation, language, text, draftVersion } = review
    const ok = await request(s => s.emitWithAck('send', {
      roomId, generation, ...targetOf(review), language, text, draftVersion, interim: draft.interim,
    }))
    if (ok) act({ type: 'sent', review })
    else if (original) act({ type: 'pause' })
  }
  const quickReplies = question && <details className="quick" open={initiallyOpen}>
    <summary>{t.options}</summary>
    {options.length > 0 && <div className="choices" lang={htmlLang(input)}>
      {options.map(option => <button className="secondary" disabled={busy || !!draft.text || !!composing} key={option}
        onClick={() => choose(option)}>{option}</button>)}
    </div>}
    <div className="choices" lang={htmlLang(input)}>
      {[phrases.repeat, phrases.moment, clarification[input]].map(option => <button className="outline" disabled={busy || !!composing}
        key={option} onClick={() => choose(option, true)}>{option}</button>)}
    </div>
  </details>
  const voiceReview = <div className="voice-review stack" id="voice-review">
    {state.profile !== null && <small>{tr.profiles} · <bdi>{state.profiles[state.profile]!.label}</bdi></small>}
    <div className="row">
      <small className="selection" role="status" aria-atomic="true">
        {draft.spoken || manual ? t.manualLanguage : t[languageSource]} · <span lang={htmlLang(language)}>{label}</span>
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
            else act({ type: 'voice', voice: speaker, keepWords: props.hosted })
            setChoosing(false)
            voiceToggle.current?.focus()
          }}>{name}</button>)}
      </div>
      <small>{t.saveVoice}</small>
    </div>}
    {live && stock && <>
      <small className="voice"><strong>{t.synthetic}</strong></small>
      <small>{text.trim() && !speakable(text) ? t.tooLong : t.voiceHelp}</small>
    </>}
    {selected && <small>{!checked ? t.checkFirst : text.trim() && !speakable(text) ? t.tooLong
      : text.trim() && !available ? t.nativeOnly : t.personalHelp}</small>}
    {live && <PrivateCheck t={t} personal={personal} selected={selected} change={changePersonal}
      language={language} draftVersion={state.draftVersion} check={() => speak(true)} play={playCheck}
      checking={speech === 'checking'} busy={!canSend || state.room.input || playing || !!composing || pendingVoice} />}
    {speech === 'pending' && <p role="status">{props.generating ? voiceCopy[state.locale].generating : t.preparing}</p>}
  </div>
  return <article className="panel compose" aria-labelledby="source-title">
    <div className="stack context">
      {original ? <>
        <div className="source" id="source-title">
          <h2>{t.clarification}</h2>
          <Reference original={original} t={t} />
          {check && <Meaning check={check} locale={state.locale}/>}
          {retired && <p role="status">{understandingCopy[state.locale].changed}</p>}
          {changed && <p>{t.corrected} · <span lang={htmlLang(changed.language)}>{changed.text}</span></p>}
          <small>{t.clarifyHint}</small>
        </div>
        {original.kind === 'reply' && (!original.source.note || original.source.note.speaker) && <TranslationPanel {...controls} purpose="reading" />}
      </> : question ? <>
        <div className="source" id="source-title">
          <small>{t.replying}{(!question.note || question.note.speaker) &&
            <> · <span lang={htmlLang(question.language)}>{languageInfo(question.language).label}</span></>}</small>
          <h2 id={'question-' + question.id} lang={htmlLang(question.language)}>{question.text}</h2>
          {draft.source && draft.source.revision !== question.revision &&
            <p>{t.earlier} · <span lang={htmlLang(draft.source.language)}>{draft.source.text}</span></p>}
          {question.id !== state.room.questions.at(-1)?.id && <p>{tr.earlier}</p>}
        </div>
        {question.note && <ReceivedVoice note={question.note} locale={state.locale}/>}
        {(!question.note || question.note.speaker) && <TranslationPanel {...controls} purpose="reading" />}
        <div className="row turn-actions">
          <Hold {...props} question={question} />
          <button className="quiet jump" onClick={() => document.getElementById('draft')?.focus()}>{t.jump}</button>
        </div>
      </> : <div className="source" id="source-title">
        <h2>{t.newMessage}</h2>
        <p>{t.separate}</p>
      </div>}
    </div>
    <div className="stack write">
      <div className="row">
        <div><label className="draft-label" htmlFor="draft">{original ? t.clarify : question ? t.draft : t.myMessage}</label>
          <small>{question && !wide ? t.private : tr.input} · <span lang={htmlLang(input)}>{languageInfo(input).label}</span></small>
        </div>
        <LanguageChoice label={question ? t.language : t.messageLanguage} value={input} disabled={busy || !!composing}
          auto={{ label: t.auto, active: !manual, choose: () => act({ type: 'language', language: 'auto' }) }}
          change={language => act({ type: 'language', language })} />
      </div>
      <Shortcuts {...controls} />
      {translated && <small>{tr.original} · <span lang={htmlLang(input)}>{languageInfo(input).label}</span></small>}
      <textarea id="draft"
        aria-describedby="source-title" value={draft.text} lang={htmlLang(input)}
        autoFocus={!question} placeholder={check ? understandingCopy[state.locale].prompt : original ? t.clarify : question ? t.free : t.writeMessage}
        maxLength={maxText} readOnly={busy} onChange={e => act({ type: 'edit', text: e.target.value })}
        onCompositionStart={() => {
          setComposing(draft)
          act({ type: 'pause' })
        }}
        onCompositionEnd={e => {
          setComposing(null)
          act({ type: 'edit', text: e.currentTarget.value })
        }} />
      <div className="row private-line">
        {(wide || !question) && <small>{t.private}</small>}
        <button className="quiet jump" disabled={!draft.text.trim()}
          onClick={() => {
            const review = document.getElementById('outgoing') ?? document.querySelector<HTMLElement>('.spoken .language-toggle')
            review?.focus()
            if (review) review.scrollIntoView({ block: review.offsetHeight > innerHeight ? 'start' : 'center' })
          }}>{t.review}</button>
        {!wide && quickReplies}
      </div>
    </div>
    <div className="stack suggestions">
      {wide && quickReplies}
      {offerIdeas ? <ReplyIdeas key={state.draftVersion} {...props}
        disabled={!!draft.text || !canSend || !!composing || pendingVoice || playing} />
        : question && state.ideaStatus === 'unavailable' && <p role="status">{t.noIdeas}</p>}
    </div>
    <div className="stack review">
      <TranslationPanel {...controls} purpose="spoken" />
      {live && voiceReview}
      {translated && <Verification {...controls} disabled={busy || !!composing || editingPreview || pendingVoice}>
        {original ? <Reference original={original} t={t} /> : question ? <>
          <small>{t.replying}</small>
          <h3 lang={htmlLang(question.language)}>{question.text}</h3>
        </> : <h3>{t.newMessage}</h3>}
        {recipient}
        {live && <VoiceLabel language={language} voice={draft.voice} t={t} />}
      </Verification>}
      {!translated && text.trim() && <div className="outgoing" id="outgoing" tabIndex={-1}>
        {recipient}
        {question && <p lang={htmlLang(question.language)}>{question.text}</p>}
        {original && <>
          <small>{t.originalMessage}</small>
          <p lang={htmlLang(original.language)}>{original.text}</p>
        </>}
        <small>{original ? t.clarification : question ? t.outgoing : t.newMessage} · <span lang={htmlLang(language)}>{label}</span></small>
        <blockquote lang={htmlLang(language)}>{text}</blockquote>
      </div>}
      <div className="row actions">
        {original ? <button className="quiet" disabled={busy}
          onClick={() => act({ type: 'cancelClarification' })}>{t.cancelClarification}</button>
          : question ? <button className="quiet" disabled={!draft.text || busy || props.holdBusy}
              onClick={() => act({ type: 'discard', questionId: question.id })}>{t.discard}</button>
          : <button className="quiet" disabled={busy} onClick={props.cancelMessage}>{t.cancelMessage}</button>}
        <button className={live ? 'secondary' : ''} disabled={!ready}
          aria-describedby={ready ? description : undefined} onClick={send}>{t.send}<Arrow /></button>
        {live && <button aria-describedby={ready ? description + ' voice-review' : undefined}
          disabled={!ready || !available || playing || !speakable(text)} onClick={() => speak()}>{t.speak}</button>}
      </div>
      {pendingVoice && <button className="outline" onClick={() => act({ type: 'pause' })}>{t.cancelSpeech}</button>}
      {!live && <>{!props.guest && <small>{t.privacy}</small>}{voiceReview}</>}
    </div>
  </article>
}

export function Participant(props: Props) {
  const { state, replies, act, t, busy } = props
  const { room, drafts, message, clarification: correction } = state
  const original = correction && originalFor(replies, correction.originalId)
  const editing = state.selected === correction?.id
  const [hidden, setHidden] = useState(false)
  const [dismissed, dismiss] = useState<string[]>([])
  const [chosen, choose] = useState<string | null>(null)
  const pendingChecks = props.checks.filter(item => !item.confirmed && checkable(room, replies, item.originalId))
  const requests = pendingChecks.filter(item => !dismissed.includes(item.id))
  // Keep the workspace reachable even if several messages need clarification.
  const check = !hidden && !room.input && !correction
    ? requests.find(item => item.id === chosen) ?? requests.at(-1) : undefined
  const target = check && originalFor(replies, check.originalId)
  function clarify(original: Original) {
    const request = pendingChecks.find(item => item.originalId === original.sendId)
    act({ type: 'openClarification', id: newMessageId(), originalId: original.sendId,
      ...(request && { checkId: request.id }), source: original.kind === 'reply' ? original.source : null })
  }
  const focusDraft = useRef(false)
  const previous = useRef<{ id: string; profile: number | null } | null>(null)
  useEffect(() => {
    // Restore keyboard focus after sending or cancelling, including when
    // there was no previous editor to return to.
    if (previous.current && !correction && previous.current.profile === state.profile) {
      const target = document.getElementById('draft') ?? document.getElementById('correct-' + previous.current.id)
      target?.focus()
    }
    previous.current = correction && { id: correction.originalId, profile: state.profile }
  }, [correction, state.profile])
  useLayoutEffect(() => {
    // Only a local Continue / Cancel action may move focus into an existing reply.
    if (!focusDraft.current) return
    focusDraft.current = false
    const target = document.getElementById('draft') ?? document.querySelector<HTMLButtonElement>('.initiate')
    target?.focus()
  }, [state.selected, message])
  const [recording, setRecording] = useState<{ target: Target; quote: string; language: Language; profile: number | null } | null>(null)
  const key = binding(state)
  const matched = recording && key && draftId(key) === draftId(recording.target) &&
    key.revision === recording.target.revision && state.profile === recording.profile && !room.input
  const composingMessage = state.selected === message?.id
  const questions = pending(props)
  const active = questions.find(q => q.id === state.selected)
  const others = questions.filter(q => q !== active)
  const conflict = !editing && !active && !composingMessage && others.some(q => drafts.get(q.id)?.text)
  const switching = busy || props.holdBusy
  function openMessage() {
    act({ type: 'openMessage', id: message?.id ?? newMessageId() })
  }
  const last = room.questions.at(-1)
  return <>
    <div className="row turn-heading">
      <h1>{room.input ? t.waiting : check || editing || active || composingMessage ? t.yourTurn
        : questions.length ? t.choosing : message || correction ? t.private : t.waiting}</h1>
      <button className="quiet cover" aria-controls="private" aria-expanded={!hidden} onClick={() => {
        if (!hidden) act({ type: 'pause' })
        setHidden(!hidden)
      }}>
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5" y="10" width="14" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2" />
        </svg>
        {hidden ? t.show : t.hide}
      </button>
    </div>
    <div className="sr-only" role="status" aria-atomic="true">
      {last && <span key={last.id}>{t.incoming} · {room.questions.length}</span>}
    </div>
    <div className="sr-only" role="status">
      {check && understandingCopy[state.locale].incoming + ' · ' + requests.length}
    </div>
    {check && target && <CheckRequest key={[check.id, room.generation, props.translation?.grant, props.live].join('-')}
        original={target} check={check} locale={state.locale} live={props.live || props.guest} readCheck={props.readCheck}
        allowed={!!props.translation?.allowed} canClarify={replies.length < maxReplies}
        disabled={!props.canSend || switching || props.speech === 'pending' || props.speech === 'checking'}
        respond={async action => {
          const ok = await props.request(peer => peer.emitWithAck('respond', {
            ...at(room), action, checkId: check.id, afterMoment: check.moment,
          }))
          if (ok) requestAnimationFrame(() => {
            const id = action === 'confirm' ? 'sent-' + target.sendId : 'request-' + check.id
            document.getElementById(id)?.focus()
          })
        }}
        dismiss={() => {
          dismiss(previous => [...previous, check.id])
          requestAnimationFrame(() => document.getElementById('sent-' + target.sendId)?.focus())
        }}
        clarify={() => clarify(target)}/>}

    {hidden && <p className="notice" role="status">{t.concealed}</p>}
    <div className="stack workspace" id="private" hidden={hidden}>
      {room.input ? <p className="notice" role="status">{t.paused}</p>
        : correction ? null
        : conflict ? <p className="notice" role="status">{t.conflict}</p>
        : !questions.length && !message && <p>{props.guest ? voiceCopy[state.locale].privacy : t.privacy}</p>}
      {correction && (editing && original
        ? <Composer key={correction.id} {...props} original={original} />
        : <section className="panel stack">
            <p role="status">{original ? t.clarificationPaused : t.expiredOriginal}</p>
            {original && <Reference original={original} t={t} />}
            <div className="row">
              {original && <button disabled={switching || room.input}
                onClick={() => act({ type: 'resumeClarification' })}>{t.reviewClarification}</button>}
              <button className="quiet" disabled={busy}
                onClick={() => act({ type: 'cancelClarification' })}>{t.cancelClarification}</button>
            </div>
          </section>)}
      {props.guest && !editing && !recording && key && (active || composingMessage) && <div className="choices">
        <button className="quiet" onClick={() => document.getElementById('draft')?.focus()}>{voiceCopy[state.locale].type}</button>
        <button className="outline" disabled={!props.canSend || !!drafts.get(draftId(key))?.text || props.speech === 'pending'}
          onClick={() => {
            act({ type: 'pause' })
            setRecording({ target: targetOf(key), profile: state.profile, quote: active?.text ?? t.newMessage, language: drafts.get(draftId(key))!.language })
          }}>{voiceCopy[state.locale].record}</button>
        {active && <button className="quiet" onClick={() => {
          const options = document.querySelector<HTMLDetailsElement>('details.quick')
          if (options) {
            options.open = true
            options.querySelector('button')?.focus()
          }
        }}>{t.options}</button>}
      </div>}
      {recording && <section className="panel stack voice-draft">
        <small>{t.replying}</small><blockquote>{recording.quote}</blockquote>
        {!matched && <p className="notice" role="status">{t.paused}</p>}
        <QuestionMic hosted room={room} locale={state.locale} language={recording.language}
          permission="original" nextAttempt={() => 0} change={language => setRecording({ ...recording, language })}
          delivery={{ target: recording.target, draftVersion: state.draftVersion + 1, blocked: !matched || !props.canSend,
            sent: () => {
              if (recording.target.kind === 'message') act({ type: 'cancelMessage' })
              setRecording(null)
            } }}
          edit={(text, _sample, detected) => {
            if (text && matched) {
              act({ type: 'edit', text })
              if (detected) act({ type: 'language', language: detected })
            }
            setRecording(null)
          }}
          cancel={() => setRecording(null)}/>
      </section>}
      {active && !matched && <Composer key={active.id + '-' + state.profile} {...props} question={active} />}
      {composingMessage && !matched && <Composer key={message.id} {...props} cancelMessage={() => {
        focusDraft.current = true
        act({ type: 'cancelMessage' })
      }} />}
      {!editing && !!others.length && <section className="stack">
        <h2 className="section-title">{t.pending}</h2>
        {others.map(q => {
          const draft = drafts.get(q.id)!
          return <article className="panel stack" key={q.id}>
            {q.revision > 1 && <small>{t.corrected}</small>}
            <h3 id={'question-' + q.id} lang={htmlLang(q.language)}>{q.text}</h3>
            {q.note && <ReceivedVoice note={q.note} locale={state.locale}/>}
            {sameQuestion(props.holding, q) && <Hold {...props} question={q} />}
            {draft.text && <div className="held">
              {draft.source && draft.source.revision !== q.revision &&
                <p>{t.earlier} · <span lang={htmlLang(draft.source.language)}>{draft.source.text}</span></p>}
              <small>{t.draft}</small>
              <blockquote lang={htmlLang(draft.language)}>{draft.text}</blockquote>
            </div>}
            <div className="row">
              <button disabled={room.input || switching} className={draft.text ? '' : 'secondary'}
                aria-describedby={'question-' + q.id}
                onClick={() => {
                  focusDraft.current = true
                  act({ type: 'reselect', questionId: q.id })
                }}>{draft.text ? t.back : t.answer}</button>
              {draft.text && <button className="quiet" disabled={room.input || switching} aria-describedby={'question-' + q.id}
                onClick={() => act({ type: 'discard', questionId: q.id })}>{t.discard}</button>}
            </div>
          </article>
        })}
      </section>}
      {!editing && !composingMessage && (message
        ? <section className="panel stack">
            <h2>{t.newMessage}</h2>
            {drafts.get(message.id)?.text && <blockquote className="held" lang={htmlLang(drafts.get(message.id)?.language)}>
              {drafts.get(message.id)?.text}
            </blockquote>}
            <div className="row">
              <button disabled={switching} onClick={openMessage}>{t.continueMessage}</button>
              <button className="quiet" disabled={busy} onClick={() => act({ type: 'cancelMessage' })}>{t.cancelMessage}</button>
            </div>
          </section>
        : <button className={questions.length ? 'outline initiate' : 'initiate'} disabled={switching}
            onClick={openMessage}>{t.initiate}</button>)}
      <Profiles state={state} act={act} disabled={switching || room.input} />
    </div>
    <RoomReplies t={t} replies={replies} state={state} checks={props.checks} reopen={id =>
      id === check?.id || hidden || room.input || correction ? undefined : () => {
        choose(id)
        dismiss(previous => previous.filter(item => item !== id))
        requestAnimationFrame(() => document.getElementById('request-' + id)?.focus())
      }
    } correctMe={reply =>
      replies.length < maxReplies && <button className="outline correct-me" id={'correct-' + reply.sendId}
        aria-describedby={'words-' + reply.sendId} disabled={hidden || !!correction || switching || room.input}
        onClick={() => clarify(reply)}>
        {t.correctMe}
      </button>
    } />
  </>
}
