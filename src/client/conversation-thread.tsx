import type { ReactNode } from 'react'
import { htmlLang, languageInfo, type Language } from '../languages.ts'
import { originalFor, type Reply } from '../protocol.ts'
import { visitQuestion } from '../translation.ts'
import { OriginalLink } from './conversation.tsx'
import { copy } from './copy.ts'
import type { ExampleQuestion, FamilyView } from './example.ts'
import { Portrait } from './family-art.tsx'
import { Recording } from './recording.tsx'
import { Meaning } from './understanding.tsx'
import { storyCopy } from './story-copy.ts'

function Incoming({ question, locale, pending, held }: {
  question: ExampleQuestion; locale: Language; pending: boolean; held: boolean
}) {
  const t = storyCopy[locale]
  const meaning = { sunday: visitQuestion[locale], monday: t.otherDay, tea: t.teaQuestion, coffee: t.otherDrink }
  return <div className="incoming" id={'q-' + question.id}>
    {pending && <small>{copy[locale].pending}</small>}
    <p lang={htmlLang(question.language)}>{question.text}</p>
    {question.language !== locale && <p className="meaning" lang={htmlLang(locale)}>{meaning[question.topic]}</p>}
    {question.topic === 'sunday' && locale !== 'en-IN' && <p className="meaning" lang="en-IN">{visitQuestion['en-IN']}</p>}
    {held && <strong className="hold-status" role="status">{t.hold}</strong>}
  </div>
}

function Received({ item, view, locale, playback }: { item: Reply; view: FamilyView; locale: Language; playback?: boolean }) {
  const t = copy[locale]
  const original = item.kind === 'clarification' && originalFor(view.replies, item.originalId)
  const source = item.kind === 'reply' && view.questions.find(q => q.id === item.source.id)
  return <article className={'received ' + item.kind} tabIndex={-1} id={'sent-' + item.sendId}
    aria-describedby={item.kind === 'reply' ? 'q-' + item.source.id : undefined}>
    <small>{source ? t.replying + ' · ' + storyCopy[locale][source.topic]
      : item.kind === 'message' ? t.newMessage : t.clarification}
      {' · '}<span lang={htmlLang(item.language)}>{languageInfo(item.language).label}</span></small>
    {original && <div className="reference"><OriginalLink original={original} t={t}/>
      <span lang={htmlLang(original.language)}>{original.text}</span></div>}
    <blockquote lang={htmlLang(item.language)} id={playback ? 'recorded-words' : undefined}>{item.text}</blockquote>
    {playback && source && <Recording locale={locale} questionId={source.id} key={locale + item.sendId}/>}
  </article>
}

type ThreadProps = {
  view: FamilyView
  locale: Language
  separate: boolean
} & (
  | { family: true; playback: boolean }
  | { family: false; question: ExampleQuestion | undefined; children: ReactNode; peek: () => void }
)

// A family view gets only confirmed questions, hold status and delivered items.
// The continuous border starts at the target, skipping any later question.
export function ConversationThread(props: ThreadProps) {
  const { view: { questions, replies, holding }, locale, family } = props
  const t = storyCopy[locale]
  const sent = replies.find(r => r.kind === 'reply')
  const target = sent?.source ?? (!family ? props.question : undefined)
  const start = questions.findIndex(q => q.id === target?.id)
  const incoming = questions.map(q => <Incoming key={q.id} locale={locale} question={q}
    held={holding?.questionId === q.id} pending={!!sent && sent.source.id !== q.id}/>)
  const delivered = sent && <Received item={sent} view={props.view} locale={locale}
    playback={props.family && props.playback && sent.sendId === props.view.recordedId}/>
  const history = <>
    {start < 0 ? incoming : <>
      {incoming.slice(0, start)}
      <div className="thread-link">
        {sent ? incoming[start] : incoming.slice(start)}
        {delivered || (!props.family && props.children)}
      </div>
      {sent && incoming.slice(start + 1)}
    </>}
    {props.view.check && <Meaning check={props.view.check} locale={locale} family={family}/>}
    {replies.filter(r => r.kind === 'clarification').map(item =>
      <Received key={item.sendId} item={item} view={props.view} locale={locale}/>)}
  </>
  const heading = family ? t.daughter : t.appa
  return <section className={family ? 'thread family-view' : 'thread private-view'} aria-label={heading}>
    <div className="screen-label">
      <Portrait father={!family}/><h2>{heading}</h2>
      {!family && <button className="text-link" onClick={props.peek}>{t.peek}</button>}
    </div>
    {props.separate ? <details><summary>{copy[locale].conversation}</summary>{history}</details> : history}
    {replies.filter(r => r.kind === 'message').map(item =>
      <Received key={item.sendId} item={item} view={props.view} locale={locale}/>)}
    {!family && (!target || sent) && props.children}
  </section>
}
