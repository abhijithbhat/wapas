import { detectReplyLanguage } from './detect.ts'
import type { IdeaResult } from './ideas.ts'
import { languageInfo, stockVoice, type Language, type SpeakerPreferences } from './languages.ts'
import {
  at, draftId, maxText, messageIdPattern, sameBinding, type Binding, type Question, type QuestionRef, type Review, type Room,
} from './room.ts'

type Draft = Readonly<{
  text: string
  language: Language
  languageSource: 'detected' | 'preferred' | 'manual'
  voice: string
  source: Question | null
  interim: boolean
}>

// Stock preferences follow the language. A non-stock selection is pinned in
// memory across languages and questions until an explicit voice change.
type VoiceChoice = Readonly<{ stock: SpeakerPreferences; pinned: string | null }>

export type Turn = Readonly<{
  room: Room
  locale: Language
  voices: VoiceChoice
  selected: string | null
  message: { id: string; returnTo: string | null } | null
  drafts: ReadonlyMap<string, Draft>
  draftVersion: number
  approval: Review | null
  suggestions: readonly string[]
  ideaStatus: 'idle' | 'loading' | IdeaResult['status']
  requestedFor?: QuestionRef
}>

export type Action =
  | { type: 'room'; room: Room }
  | { type: 'openMessage'; id: string }
  | { type: 'cancelMessage' }
  | { type: 'receipt'; messageId: string; text: string; language: Language; replacement: string }
  | { type: 'select'; questionId: string; text: string; interim?: boolean; ideaKey?: Binding }
  | { type: 'edit'; text: string }
  | { type: 'discard'; questionId: string }
  | { type: 'sent'; review: Review }
  | { type: 'pause' }
  | { type: 'reselect'; questionId: string }
  | { type: 'locale'; language: Language }
  | { type: 'language'; language: Language | 'auto' }
  | { type: 'voice'; voice: string }
  | { type: 'suggestions'; key: Binding; options: readonly string[]; status?: Turn['ideaStatus'] }
  | { type: 'approve' }

function preferredVoice(language: Language, voices: VoiceChoice) {
  return voices.pinned ?? voices.stock[language] ?? languageInfo(language).voices[0].speaker
}

function blank(language: Language, voices: VoiceChoice): Draft {
  return {
    text: '', language, languageSource: 'preferred', voice: preferredVoice(language, voices),
    source: null, interim: false,
  }
}

function resolve(draft: Draft, state: Turn, mode: Language | 'auto'): Draft {
  const result = mode === 'auto' ? detectReplyLanguage(draft.text) : mode
  const language = result ?? state.locale
  const languageSource = mode !== 'auto' ? 'manual' : result ? 'detected' : 'preferred'
  const voice = language === draft.language ? draft.voice : preferredVoice(language, state.voices)
  return { ...draft, language, languageSource, voice }
}

export function initialTurn(room: Room, locale: Language, speakers: SpeakerPreferences = {}): Turn {
  const voices = { stock: speakers, pinned: null }
  return {
    room, locale, voices, message: null, selected: room.questions.at(-1)?.id ?? null,
    drafts: new Map(room.questions.map(q => [q.id, blank(locale, voices)])),
    draftVersion: 0, approval: null, suggestions: [], ideaStatus: 'idle',
  }
}

export function binding(state: Turn): Binding | null {
  const { room, selected, draftVersion } = state
  const question = room.questions.find(q => q.id === selected)
  const draft = selected && state.drafts.get(selected)
  if (room.closed || room.input || !draft || !selected) return null
  const key = { ...at(room), draftVersion, language: draft.language, voice: draft.voice }
  if (selected === state.message?.id) return { ...key, kind: 'message', messageId: selected }
  return question ? { ...key, questionId: question.id, revision: question.revision } : null
}

function approve(state: Turn): Turn {
  const key = binding(state)
  const text = key && state.drafts.get(draftId(key))?.text
  return key && text?.trim() ? { ...state, approval: { ...key, text } } : state
}

export function turn(state: Turn, action: Action): Turn {
  if (state.room.closed) return state
  if (action.type === 'suggestions' || (action.type === 'select' && action.ideaKey)) {
    const key = binding(state)
    if (!key || key.kind === 'message' || state.approval || state.drafts.get(key.questionId)?.text ||
        state.room.questions.at(-1)?.id !== key.questionId) return state
    if (action.type === 'suggestions') {
      if (!sameBinding(key, action.key)) return state
      return { ...state, suggestions: action.options.slice(0, 3), ideaStatus: action.status ?? 'ready',
        requestedFor: { questionId: key.questionId, revision: key.revision } }
    }
    if (!sameBinding(key, action.ideaKey!) || key.questionId !== action.questionId ||
        state.ideaStatus !== 'ready' || !state.suggestions.includes(action.text)) return state
  }
  const next = { ...state, draftVersion: state.draftVersion + 1, approval: null, suggestions: [], ideaStatus: 'idle' as const }
  if (action.type === 'pause') return next
  if (action.type === 'sent') {
    const key = binding(state)
    if (!key || !sameBinding(key, action.review) ||
        state.drafts.get(draftId(key))?.text !== action.review.text) return state
    const drafts = new Map(state.drafts)
    if (key.kind === 'message') {
      drafts.delete(key.messageId)
      return { ...next, drafts, message: null, selected: null }
    }
    drafts.set(key.questionId, blank(state.locale, state.voices))
    return { ...next, drafts, selected: null }
  }
  if (action.type === 'room') {
    const { room } = action
    if (room.roomId !== state.room.roomId || room.generation <= state.room.generation) return state
    if (room.closed) return initialTurn(room, state.locale)
    const drafts = new Map(state.drafts)
    for (const { id } of room.questions) {
      if (!drafts.has(id)) drafts.set(id, blank(state.locale, state.voices))
    }
    // Never redirect typing to a second question. Returning requires a deliberate choice.
    const first = !state.message && state.room.questions.length === 0 && !room.input
    const message = state.message && { ...state.message, returnTo: null }
    return { ...next, room, drafts, message, selected: first ? room.questions[0]?.id ?? null : null }
  }
  if (action.type === 'locale') {
    const drafts = new Map(state.drafts)
    for (const [key, draft] of drafts) {
      if (!draft.text && draft.languageSource !== 'manual') drafts.set(key, blank(action.language, state.voices))
    }
    return { ...next, locale: action.language, drafts }
  }
  if (action.type === 'openMessage') {
    const { id } = action
    if (!messageIdPattern.test(id) || state.selected === id ||
        (state.message ? state.message.id !== id : state.drafts.has(id))) return state
    const drafts = new Map(state.drafts)
    if (!state.message) drafts.set(id, blank(state.locale, state.voices))
    return { ...next, drafts, selected: id, message: { id, returnTo: state.selected } }
  }
  if (action.type === 'cancelMessage') {
    if (!state.message) return state
    const drafts = new Map(state.drafts)
    drafts.delete(state.message.id)
    const selected = state.selected === state.message.id ? state.message.returnTo : state.selected
    return { ...next, drafts, selected, message: null }
  }
  // A delivery can reach history just before an acknowledgement is lost.
  // Retire that ID even on reconnect. Never erase edits made in the meantime.
  if (action.type === 'receipt') {
    const { messageId, replacement } = action
    if (state.message?.id !== messageId) return state
    const drafts = new Map(state.drafts)
    const draft = drafts.get(messageId)!
    drafts.delete(messageId)
    const changed = draft.text !== action.text || draft.language !== action.language
    if (changed) drafts.set(replacement, draft)
    const message = changed ? { ...state.message, id: replacement } : null
    if (state.selected !== messageId) return { ...state, drafts, message }
    return { ...next, drafts, message, selected: message?.id ?? null }
  }
  if (state.room.input && state.selected !== state.message?.id) return state
  if (action.type === 'approve') return state.approval ? state : approve(next)

  if ('questionId' in action && (action.questionId === state.message?.id || state.room.input)) return state
  const id = 'questionId' in action ? action.questionId : state.selected
  const draft = id && state.drafts.get(id)
  if (!id || !draft) return state
  if (action.type === 'reselect') {
    return state.approval?.questionId === id ? state : approve({ ...next, selected: id })
  }

  const drafts = new Map(state.drafts)
  if ('text' in action && action.text.length > maxText) return state
  switch (action.type) {
    case 'discard':
      drafts.set(id, blank(state.locale, state.voices))
      return { ...next, drafts }
    case 'select':
    case 'edit': {
      const edited = {
        ...draft, text: action.text, source: state.room.questions.find(q => q.id === id) ?? null,
        interim: action.type === 'select' && !!action.interim,
      }
      drafts.set(id, draft.languageSource === 'manual' ? edited : resolve(edited, state, 'auto'))
      break
    }
    case 'language':
      drafts.set(id, resolve(draft, state, action.language))
      break
    case 'voice': {
      const { stock } = state.voices
      next.voices = stockVoice(draft.language, action.voice)
        ? { stock: { ...stock, [draft.language]: action.voice }, pinned: null }
        : { stock, pinned: action.voice }
      for (const [key, entry] of drafts) {
        // A speaker picked for a separate message must not rewrite a parked reply.
        if (entry.text && key !== id && (key === state.message?.id || id === state.message?.id)) continue
        const voice = preferredVoice(entry.language, next.voices)
        if (entry.voice !== voice) drafts.set(key, { ...entry, voice })
      }
    }
  }
  return { ...next, selected: id, drafts }
}
