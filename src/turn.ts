import { detectReplyLanguage } from './detect.ts'
import { languageInfo, stockVoice, type Language, type SpeakerPreferences } from './languages.ts'
import { at, maxText, sameBinding, type Binding, type Question, type Review, type Room } from './room.ts'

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
  drafts: ReadonlyMap<string, Draft>
  draftVersion: number
  approval: Review | null
  suggestions: readonly string[]
}>

export type Action =
  | { type: 'room'; room: Room }
  | { type: 'select'; questionId: string; text: string; interim?: boolean }
  | { type: 'edit'; text: string }
  | { type: 'discard'; questionId: string }
  | { type: 'sent'; review: Review }
  | { type: 'pause' }
  | { type: 'reselect'; questionId: string }
  | { type: 'locale'; language: Language }
  | { type: 'language'; language: Language | 'auto' }
  | { type: 'voice'; voice: string }
  | { type: 'suggestions'; key: Binding; options: readonly string[] }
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
  return { ...draft, language, languageSource, voice: preferredVoice(language, state.voices) }
}

export function initialTurn(room: Room, locale: Language, speakers: SpeakerPreferences = {}): Turn {
  const voices = { stock: speakers, pinned: null }
  return {
    room, locale, voices, selected: room.questions.at(-1)?.id ?? null,
    drafts: new Map(room.questions.map(q => [q.id, blank(locale, voices)])),
    draftVersion: 0, approval: null, suggestions: [],
  }
}

export function binding(state: Turn): Binding | null {
  const { room, selected, draftVersion } = state
  const question = room.questions.find(q => q.id === selected)
  const draft = selected && state.drafts.get(selected)
  if (room.closed || room.input || !question || !draft) return null
  return {
    ...at(room), questionId: question.id, revision: question.revision,
    draftVersion, language: draft.language, voice: draft.voice,
  }
}

function approve(state: Turn): Turn {
  const key = binding(state)
  const text = key && state.drafts.get(key.questionId)?.text
  return key && text?.trim() ? { ...state, approval: { ...key, text } } : state
}

export function turn(state: Turn, action: Action): Turn {
  if (state.room.closed) return state
  if (action.type === 'suggestions') {
    const key = binding(state)
    return key && !state.approval && sameBinding(key, action.key)
      ? { ...state, suggestions: action.options.slice(0, 3) } : state
  }
  const next = { ...state, draftVersion: state.draftVersion + 1, approval: null, suggestions: [] }
  if (action.type === 'pause') return next
  if (action.type === 'sent') {
    const key = binding(state)
    if (!key || !sameBinding(key, action.review) ||
        state.drafts.get(key.questionId)?.text !== action.review.text) return state
    const drafts = new Map(state.drafts)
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
    const first = state.room.questions.length === 0 && !room.input
    return { ...next, room, drafts, selected: first ? room.questions[0]?.id ?? null : null }
  }
  if (action.type === 'locale') {
    const drafts = new Map(state.drafts)
    for (const [key, draft] of drafts) {
      if (!draft.text && draft.languageSource !== 'manual') drafts.set(key, blank(action.language, state.voices))
    }
    return { ...next, locale: action.language, drafts }
  }
  if (state.room.input) return state
  if (action.type === 'approve') return state.approval ? state : approve(next)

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
        const voice = preferredVoice(entry.language, next.voices)
        if (entry.voice !== voice) drafts.set(key, { ...entry, voice })
      }
    }
  }
  return { ...next, selected: id, drafts }
}
