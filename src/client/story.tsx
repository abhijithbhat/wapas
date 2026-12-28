import { useLayoutEffect, useRef, useState } from 'react'
import { htmlLang, languageInfo } from '../languages.ts'
import { maxText, type Question } from '../room.ts'
import { interview, yes } from '../translation.ts'
import type { Turn } from '../turn.ts'
import { Arrow, LanguageChoice } from './controls.tsx'
import { ConversationThread } from './conversation-thread.tsx'
import { copy } from './copy.ts'
import { Example, matchesRecording, sundayReply, type ExampleQuestion } from './example.ts'
import type { Entry } from './first-use.tsx'
import { firstUse } from './first-use-copy.ts'
import { RecordingLabel } from './recording.tsx'
import { recordingCopy } from './recording-copy.ts'
import { newMessageId } from './session.ts'
import { storyCopy } from './story-copy.ts'
import { understandingCopy } from './understanding-copy.ts'
import './story.css'

type Scene = 'begin' | 'choice' | 'reply' | 'sent' | 'interpret' | 'check' | 'clarify' | 'message' | 'silent' | 'end'
type Act = (action: Parameters<Example['act']>[0]) => void

function Lock() {
  return <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>
  </svg>
}

function Draft({ state, question }: { state: Turn; question: ExampleQuestion }) {
  const draft = state.drafts.get(question.id)!
  return <div className="draft-words">
    <strong><Lock/>{copy[state.locale].private} · {storyCopy[state.locale][question.topic]}</strong>
    <blockquote lang={htmlLang(draft.language)}>{draft.text}</blockquote>
    {draft.text === sundayReply && draft.language === 'kn-IN' && state.locale !== 'kn-IN' &&
      <span className="gloss">{recordingCopy[state.locale].meaning}</span>}
  </div>
}

function Editor({ state, act, composing, compose, suggestion, question, interrupt }: {
  question: ExampleQuestion | undefined
  state: Turn; act: Act; composing: boolean; compose: (active: boolean) => void; suggestion: string
  interrupt?: (() => void) | undefined
}) {
  const t = copy[state.locale]
  const draft = state.drafts.get(state.selected!)!
  const label = state.message ? t.myMessage : state.clarification ? t.clarify : t.private
  const recording = recordingCopy[state.locale]
  const offer = interrupt && question?.topic === 'sunday' && !draft.text &&
    (draft.languageSource !== 'manual' || draft.language === 'kn-IN')
  const sample = !draft.text && <div className="sample">
    <small>{offer ? recording.text : storyCopy[state.locale].use}</small>
    <button className={offer ? 'outline' : ''} lang={htmlLang(draft.language)} disabled={composing} aria-describedby={interrupt && 'scene-hint'} onClick={() => {
      act(question ? { type: 'select', questionId: question.id, text: suggestion } : { type: 'edit', text: suggestion })
      if (interrupt) interrupt()
      else document.getElementById('practice-draft')?.focus()
    }}>{suggestion}{interrupt && <Arrow/>}</button>
  </div>
  return <div className="practice-edit">
    {offer && <button className="recorded-option" disabled={composing} aria-describedby="scene-hint" onClick={() => {
      act({ type: 'select', questionId: question.id, text: sundayReply })
      interrupt()
    }}>
      <svg viewBox="0 0 26 26" width="26" height="26" aria-hidden="true">
        <path d="M3 11v4m5-9v14M13 2v22M18 8v10m5-7v4"/>
      </svg>
      <span>
        <strong lang="kn-IN">{sundayReply}</strong>
        {state.locale !== 'kn-IN' && <span className="gloss">{recording.meaning}</span>}
        <small>{recording.label}</small>
      </span>
      <Arrow/>
    </button>}
    {interrupt && sample}
    <div className="row">
      <label htmlFor="practice-draft"><Lock/>{label}{question && ' · ' + storyCopy[state.locale][question.topic]}</label>
      <LanguageChoice label={question ? t.language : t.messageLanguage} value={draft.language} disabled={composing}
        auto={{ label: t.auto, active: draft.languageSource !== 'manual', choose: () => act({ type: 'language', language: 'auto' }) }}
        change={language => act({ type: 'language', language })}/>
    </div>
    <textarea id="practice-draft" value={draft.text} maxLength={maxText} lang={htmlLang(draft.language)}
      placeholder={question ? t.free : state.message ? t.writeMessage : t.clarify}
      aria-describedby={question ? 'q-' + question.id : 'scene-hint'}
      onCompositionStart={() => compose(true)}
      onCompositionEnd={event => {
        act({ type: 'edit', text: event.currentTarget.value })
        compose(false)
      }}
      onChange={event => act({ type: 'edit', text: event.target.value })}/>
    {!interrupt && sample}
  </div>
}

function ExactWords({ state, question: q }: { state: Turn; question: ExampleQuestion | undefined }) {
  const t = copy[state.locale]
  const draft = state.drafts.get(state.selected!)!
  return <div className="draft-words" id="exact" aria-describedby={q && 'q-' + q.id}>
    <strong>{q ? t.replying + ' · ' + storyCopy[state.locale][q.topic] : state.message ? t.newMessage : t.clarification}</strong>
    <small>{t.outgoing} · <span lang={htmlLang(draft.language)}>{languageInfo(draft.language).label}</span></small>
    <blockquote lang={htmlLang(draft.language)}>{draft.text}</blockquote>
    {matchesRecording(state) ? <RecordingLabel locale={state.locale}/> : <small>{recordingCopy[state.locale].text}</small>}
  </div>
}

type StoryProps = Entry & { guideOpen: boolean }

function Session({ tea, restart, locale, how, start, working, unavailable, guideOpen }: StoryProps & {
  tea: boolean; restart: (tea: boolean) => void
}) {
  const [example] = useState(() => new Example(locale, tea))
  const [{ state, family }, show] = useState(() => example.view())
  const [scene, setScene] = useState<Scene>('begin')
  const [previous, setPrevious] = useState<Scene>('begin')
  const [peek, setPeek] = useState(false)
  const [reviewed, review] = useState<Turn | null>(null)
  const [composing, compose] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const t = copy[locale]
  const s = storyCopy[locale]
  const u = firstUse[locale]
  const c = understandingCopy[locale]
  const audio = recordingCopy[locale]
  const first = family.questions[0]!
  const second = family.questions[1]
  const active = family.questions.find(q => q.id === state.selected)
  const reply = family.replies.find(r => r.kind === 'reply')
  const answered = family.questions.find(q => q.id === reply?.source.id)
  const clarified = family.replies.some(r => r.kind === 'clarification')
  const asked = family.replies.some(r => r.kind === 'message')
  const draft = state.selected && state.drafts.get(state.selected)
  const ready = draft && draft.text.trim() && !composing
  const reviewing = reviewed === state && state.locale === locale
  const shared = peek || scene === 'interpret' || scene === 'sent' || scene === 'end' || scene === 'silent'
  const language = draft ? draft.language : locale
  const samples = storyCopy[language]
  const recorded = !!reply && family.recordedId === reply.sendId
  const originalFirst = reply?.source.id === first.id
  const clarify = family.check ? understandingCopy[language].fix : tea ? (originalFirst ? samples.clarifyTea : samples.clarifyCoffee)
    : (originalFirst ? samples.clarifyFirst : samples.clarifySecond)

  useLayoutEffect(() => {
    if (state.locale !== locale) {
      example.act({ type: 'locale', language: locale })
      show(example.view())
      review(null)
    }
  }, [example, state.locale, locale])
  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [scene, peek, reviewing])

  function go(next: Scene, preview = false) {
    const view = example.view()
    review(preview ? view.state : null)
    compose(false)
    setPeek(false)
    setScene(next)
    show(view)
  }
  function act(action: Parameters<Act>[0]) {
    example.act(action)
    show(example.view())
    review(null)
  }
  function interrupt() {
    example.interrupt()
    go('choice')
  }
  function select(question: Question) {
    example.act({ type: 'resumeDraft', questionId: question.id })
    // Opening the exact review never approves a reply. A different target
    // always opens its own editor, even when it has a previous draft.
    go('reply', question.id === first.id && !!state.drafts.get(question.id)?.text.trim())
  }
  function closeEditor() {
    if (scene === 'clarify') example.act({ type: 'cancelClarification' })
    else if (scene === 'message') example.act({ type: 'cancelMessage' })
    else example.act({ type: 'pause' })
    go(scene === 'reply' ? 'choice' : scene === 'clarify' ? family.check ? 'check' : 'sent' : previous)
  }
  function initiate() {
    setPrevious(scene)
    example.act({ type: 'openMessage', id: newMessageId() })
    go('message')
  }
  const titleAndHint = {
    begin: [s.you, tea ? s.drinkPrompt : s.prompt],
    choice: [tea ? s.interrupted : s.whichDay, tea ? s.paused : s.chat],
    reply: [active && s[active.topic], active === second && draft && !draft.text ? s.blank : s.editHint],
    silent: [s.silent, s.silentHint],
    clarify: [s.fix, t.clarifyHint],
    interpret: [c.daughter, c.preview],
    check: clarified ? [s.fixed, c.resultHint] : [c.incoming, c.insist],
    sent: clarified && family.check ? [c.result, c.resultHint] : [clarified ? s.fixed : s.received, clarified ? s.connected : recorded ? audio.result : s.pending],
    message: [s.independent, s.initiate],
    end: [s.end, asked ? s.onItsOwn : s.initiate],
  }
  const [headline, hint] = peek ? [s.family, family.holding ? s.holding : reply ? t.privacy : s.unseen]
    : reviewing ? [s.review, s.check] : titleAndHint[scene]
  const hold = <button className="outline" aria-pressed={!!family.holding} onClick={() => {
    example.hold(first)
    const view = example.view()
    show(view)
    setPeek(!!view.family.holding)
  }}>
    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5"/><path d="M10 8v8m4-8v8"/>
    </svg>
    {family.holding ? t.release : t.hold}
  </button>
  const silence = <button className="text-link" onClick={() => {
    setPrevious(scene)
    if (family.holding) example.hold(first)
    example.act({ type: 'pause' })
    go('silent')
  }}>{s.silence}</button>
  const ask = <button onClick={initiate}>{s.own}<Arrow/></button>
  const done = <button className="text-link" onClick={() => go('end')}>{s.done}<Arrow/></button>
  return <main className="story">
    <div className="story-head">
      <small className="story-mode">{t.practice} · {s.device}</small>
      <h1 tabIndex={-1} ref={title} aria-describedby="scene-hint">
        {scene === 'reply' && !peek && !reviewing && <>{t.replying} </>}
        {headline}
        {scene === 'sent' && answered && !clarified && <> <em>{s[answered.topic]}.</em></>}
      </h1>
      <p id="scene-hint">{hint}</p>
    </div>
    {shared ? <ConversationThread view={family} locale={locale} family separate={asked}
      playback={recorded && scene === 'sent' && !peek && !guideOpen}/>
      : <ConversationThread view={family} locale={locale} family={false} separate={scene === 'message'}
          question={scene === 'choice' ? first : active} peek={() => {
            compose(false)
            if (scene === 'check' && clarified) go('sent')
            else setPeek(true)
          }}>
          {scene === 'check' ? null : scene === 'choice' ? <Draft state={state} question={first}/>
            : reviewing ? <ExactWords state={state} question={active}/>
            : <Editor state={state} question={active} act={act} composing={composing} compose={compose}
                interrupt={scene === 'begin' ? interrupt : undefined}
                suggestion={scene === 'message' ? interview[language] : scene === 'clarify' ? clarify : yes[language]}/>}
        </ConversationThread>}
    {scene === 'interpret' && <div className="check-meaning" id="example-meaning">
      <small>{t.practice} · {c.label} · <span lang={htmlLang(locale)}>{languageInfo(locale).label}</span></small>
      <p lang={htmlLang(locale)}>{c.misheard}</p>
    </div>}
    <div className="story-controls" key={peek ? 'peek' : reviewing ? 'review' : scene}
      onClickCapture={event => {
        // A double click can land on a different action after a scene change.
        // Keyboard and assistive activations have no pointer click count.
        if (event.detail > 1) event.stopPropagation()
      }}>
      {peek ? <>
        <button onClick={() => setPeek(false)}>{s.return}<Arrow/></button>
        {family.holding && hold}
      </> : reviewing ? <>
        <div className="decision">
          <button className="outline" onClick={() => review(null)}>{s.edit}</button>
          <button aria-describedby="exact" onClick={() => {
            if (example.send(reviewed)) go(scene === 'message' ? 'end' : 'sent')
          }}>{matchesRecording(state) ? audio.approve : t.send}<Arrow/></button>
        </div>
        {scene === 'reply' && <button className="text-link change-target" onClick={closeEditor}>{s.choose}</button>}
      </> : scene === 'begin' ? <>
        {draft && draft.text && <button disabled={!ready} onClick={interrupt}>{s.next}<Arrow/></button>}
        <div className="small-actions">{silence}<button className="text-link" onClick={initiate}>{s.own}</button></div>
      </> : scene === 'choice' && second ? <>
        <div className="decision">
          <button aria-describedby={'q-' + first.id} onClick={() => select(first)}>
            {state.drafts.get(first.id)?.text.trim() ? tea ? s.firstDrink : s.finish : s[first.topic]}
          </button>
          <button className="secondary" aria-describedby={'q-' + second.id} onClick={() => select(second)}>{tea ? s.secondDrink : s.instead}</button>
        </div>
        <div className="small-actions">{hold}{silence}</div>
      </> : scene === 'silent' ? <>
        <button onClick={() => go(previous)}>{s.resume}</button>
        {done}
      </> : scene === 'interpret' && reply ? <>
        <button aria-describedby="example-meaning" onClick={() => {
          if (example.interpret(reply.sendId, locale, c.misheard)) go('check')
        }}>{c.send}<Arrow/></button>
        <button className="text-link" onClick={() => go('sent')}>{t.cancel}</button>
      </> : scene === 'check' && reply ? <>
        {!clarified && <button onClick={() => {
          example.clarify(newMessageId(), reply.sendId)
          go('clarify')
        }}>{c.clarify}<Arrow/></button>}
        {done}
      </> : scene === 'sent' && reply ? <>
        {!tea && originalFirst && !clarified && !family.check && (recorded || reply.text === yes[reply.language]) &&
          <button className="outline" onClick={() => go('interpret')}>{c.more}<Arrow/></button>}
        {clarified && family.check && <button className="outline" onClick={() => go('check')}>{s.return}</button>}
        {ask}
        {!clarified && <button className="outline" aria-describedby={'sent-' + reply.sendId} onClick={() => {
          example.clarify(newMessageId(), reply.sendId)
          go('clarify')
        }}>{t.correctMe}</button>}
        {done}
      </> : scene === 'end' ? <>
        {!asked && ask}
        <button className={asked ? '' : 'outline'} disabled={working} onClick={start}>{u.start}<Arrow/></button>
        {unavailable && <p className="notice" role="alert">{t.unavailable}</p>}
        <div className="small-actions">
          <button className="text-link" disabled={working} onClick={() => restart(!tea)}>{s.another}</button>
          <button className="text-link" disabled={working} onClick={() => restart(tea)}>{s.replay}</button>
        </div>
      </> : <div className="decision">
        <button disabled={!ready} onClick={() => review(state)}>{t.review}<Arrow/></button>
        <button className="text-link" onClick={closeEditor}>{scene === 'reply' ? s.choose
          : scene === 'clarify' ? t.cancelClarification : t.cancelMessage}</button>
      </div>}
    </div>
    <div className="footnote">
      <small>{t.practice} · {s.alone}</small>
      <button className="text-link" onClick={how}>{u.how}</button>
    </div>
  </main>
}

export function Story(props: StoryProps) {
  const [run, setRun] = useState({ tea: false, round: 0 })
  return <Session {...props} key={run.round} tea={run.tea}
    restart={tea => setRun({ tea, round: run.round + 1 })}/>
}
