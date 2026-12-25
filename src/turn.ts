import type { Language } from './languages.ts'
import { at, maxText, sameBinding, type Binding, type Question, type Review, type Room } from './room.ts'

type Draft = Readonly<{ text: string; language: Language; voice: string; source: Question | null; interim: boolean }>

export type Turn = Readonly<{
  room: Room
  locale: Language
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
  | { type: 'locale' | 'language'; language: Language }
  | { type: 'voice'; voice: string }
  | { type: 'suggestions'; key: Binding; options: readonly string[] }
  | { type: 'approve' }

function blank(language: Language): Draft {
  return { text: '', language, voice: 'stock-1', source: null, interim: false }
}

export function initialTurn(room: Room, locale: Language): Turn {
  return {
    room, locale, selected: room.questions.at(-1)?.id ?? null,
    drafts: new Map(room.questions.map(q => [q.id, blank(locale)])),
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
    drafts.set(key.questionId, blank(key.language))
    return { ...next, drafts, selected: null }
  }
  if (action.type === 'room') {
    const { room } = action
    if (room.roomId !== state.room.roomId || room.generation <= state.room.generation) return state
    if (room.closed) return initialTurn(room, state.locale)
    const drafts = new Map(state.drafts)
    for (const { id } of room.questions) {
      if (!drafts.has(id)) drafts.set(id, blank(state.locale))
    }
    // Never redirect typing to a second question. Returning requires a deliberate choice.
    const first = state.room.questions.length === 0 && !room.input
    return { ...next, room, drafts, selected: first ? room.questions[0]?.id ?? null : null }
  }
  if (action.type === 'locale') return { ...next, locale: action.language }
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
      drafts.set(id, blank(draft.language))
      return { ...next, drafts }
    case 'select':
    case 'edit':
      drafts.set(id, {
        ...draft, text: action.text, source: state.room.questions.find(q => q.id === id) ?? null,
        interim: action.type === 'select' && !!action.interim,
      })
      break
    case 'language':
      drafts.set(id, { ...draft, language: action.language })
      break
    case 'voice':
      drafts.set(id, { ...draft, voice: action.voice })
  }
  return { ...next, selected: id, drafts }
}
