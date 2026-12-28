import { detectReplyLanguage } from './detect.ts'
import type { IdeaResult } from './ideas.ts'
import { candidate, direct, hasAddress, type Preview, type Profile, type Purpose, type Translation } from './translation.ts'
import { languageInfo, stockVoice, type Language, type SpeakerPreferences } from './languages.ts'
import {
  at, draftId, maxText, messageIdPattern, sameBinding, type Binding, type Question, type QuestionRef, type Review, type Room,
} from './room.ts'

type Draft = Readonly<{
  text: string
  language: Language
  languageSource: 'detected' | 'preferred' | 'manual'
  spoken: Language | null
  voice: string
  source: Question | null
  interim: boolean
}>

// Stock preferences follow the language. A non-stock selection is pinned in
// memory across languages and questions until an explicit voice change.
type VoiceChoice = Readonly<{ stock: SpeakerPreferences; pinned: string | null }>
type Clarification = {
  id: string
  originalId: string
  checkId?: string
  submitted?: Draft
  source: Question | null
  returnTo: string | null
  reading: Preview | null
  preview: Preview | null
}
type Workspace = {
  clarification: Clarification | null
  message: { id: string; returnTo: string | null } | null
  drafts: ReadonlyMap<string, Draft>
}
export const checks = ['meaning', 'natural', 'approve'] as const
type Check = typeof checks[number]

export type Turn = Readonly<{
  room: Room
  locale: Language
  voices: VoiceChoice
  selected: string | null
  clarification: Workspace['clarification']
  message: Workspace['message']
  drafts: Workspace['drafts']
  profiles: readonly Profile[]
  profile: number | null
  parked: ReadonlyMap<number | null, Workspace>
  reading: Preview | null
  preview: Preview | null
  checked: readonly Check[]
  draftVersion: number
  approval: Review | null
  suggestions: readonly string[]
  ideaStatus: 'idle' | 'loading' | IdeaResult['status']
  requestedFor?: QuestionRef
}>

export type Action =
  | { type: 'room'; room: Room }
  | { type: 'openMessage'; id: string }
  | { type: 'openClarification'; id: string; originalId: string; source: Question | null; checkId?: string }
  | { type: 'resumeClarification' }
  | { type: 'cancelClarification' }
  | { type: 'cancelMessage' }
  | { type: 'receipt'; messageId: string; text: string; language: Language; replacement: string }
  | { type: 'select'; questionId: string; text: string; interim?: boolean; ideaKey?: Binding }
  | { type: 'edit'; text: string }
  | { type: 'discard'; questionId: string }
  | { type: 'sent'; review: Review }
  | { type: 'pause' }
  | { type: 'reselect'; questionId: string }
  | { type: 'resumeDraft'; questionId: string }
  | { type: 'locale'; language: Language }
  | { type: 'language'; language: Language | 'auto' }
  | { type: 'profile'; index: number | null; save?: Profile }
  | { type: 'spoken' | 'reading'; language: Language | null }
  | { type: 'translate'; purpose: Purpose }
  | { type: 'translated'; purpose: Purpose; key: Binding; text: string | null; practice: boolean }
  | { type: 'manual'; purpose: Purpose; text: string }
  | { type: 'check'; item: Check; checked: boolean }
  | { type: 'translationAccess' }
  | { type: 'voice'; voice: string; keepWords?: boolean }
  | { type: 'suggestions'; key: Binding; options: readonly string[]; status?: Turn['ideaStatus'] }
  | { type: 'approve' }

export function releasesHold(hold: QuestionRef, state: Turn, action: Action) {
  return action.type === 'openMessage' ||
    (action.type === 'profile' && !state.clarification) ||
    (action.type === 'discard' && action.questionId === hold.questionId) ||
    ((action.type === 'reselect' || action.type === 'resumeDraft') && action.questionId !== hold.questionId)
}

function preferredVoice(language: Language, voices: VoiceChoice) {
  return voices.pinned ?? voices.stock[language] ?? languageInfo(language).voices[0].speaker
}

function blank(language: Language, voices: VoiceChoice): Draft {
  return {
    text: '', language, languageSource: 'preferred', voice: preferredVoice(language, voices),
    source: null, interim: false, spoken: null,
  }
}

function resolve(draft: Draft, state: Turn, mode: Language | 'auto'): Draft {
  const result = mode === 'auto' ? detectReplyLanguage(draft.text) : mode
  const language = result ?? state.locale
  const languageSource = mode !== 'auto' ? 'manual' : result ? 'detected' : 'preferred'
  const voice = draft.spoken || language === draft.language ? draft.voice : preferredVoice(language, state.voices)
  return { ...draft, language, languageSource, voice }
}

export function initialTurn(room: Room, locale: Language, speakers: SpeakerPreferences = {}): Turn {
  const voices = { stock: speakers, pinned: null }
  return {
    room, locale, voices, message: null, clarification: null, selected: room.questions.at(-1)?.id ?? null,
    drafts: new Map(room.questions.map(q => [q.id, blank(locale, voices)])),
    profiles: [], profile: null, parked: new Map(), reading: null, preview: null, checked: [],
    draftVersion: 0, approval: null, suggestions: [], ideaStatus: 'idle',
  }
}

export function binding(state: Turn): Binding | null {
  const { room, selected, draftVersion } = state
  const question = room.questions.find(q => q.id === selected)
  const draft = selected && state.drafts.get(selected)
  if (room.closed || room.input || !draft || !selected) return null
  const key = { ...at(room), draftVersion, language: draft.spoken ?? draft.language, voice: draft.voice }
  if (selected === state.clarification?.id) {
    return { ...key, kind: 'clarification', messageId: selected, originalId: state.clarification.originalId,
      ...(state.clarification.checkId && { checkId: state.clarification.checkId }) }
  }
  if (selected === state.message?.id) return { ...key, kind: 'message', messageId: selected }
  return question ? { ...key, questionId: question.id, revision: question.revision } : null
}

export function needsTranslation(draft: Draft) {
  return !!draft.spoken && draft.spoken !== draft.language
}

export function outgoing(state: Turn, draft: Draft) {
  return needsTranslation(draft) ? state.preview?.text ?? '' : draft.text
}

export function verified(state: Turn) {
  return !!state.preview?.text.trim() && checks.every(item => state.checked.includes(item))
}

export function readingQuestion(state: Turn) {
  return state.selected === state.clarification?.id ? state.clarification.source
    : state.room.questions.find(q => q.id === state.selected)
}

export function translationFor(state: Turn, purpose: Purpose): Translation | null {
  const key = binding(state)
  if (!key) return null
  const draft = state.drafts.get(draftId(key))!
  const original = purpose === 'reading' ? readingQuestion(state) : draft
  const target = purpose === 'reading' ? state.reading?.language : draft.spoken
  if (!original?.text.trim() || !target || !direct(original.language, target)) return null
  return { input: original.text, source: original.language, target }
}

function approve(state: Turn): Turn {
  const key = binding(state)
  const draft = key && state.drafts.get(draftId(key))
  if (!draft?.text.trim() || (needsTranslation(draft) && (!verified(state) ||
      state.preview?.language !== draft.spoken))) return state
  const text = outgoing(state, draft)
  if (!key || !text.trim()) return state
  // Only retain the source draft identity for reconciliation. A translation
  // is dropped on interruption, so it cannot be compared after reconnect.
  const clarification = key.kind === 'clarification' && state.clarification
    ? { ...state.clarification, submitted: draft } : state.clarification
  return { ...state, clarification, approval: { ...key, text } }
}

// Changing the active person parks the original drafts only. Previews and
// approvals cannot travel between people, even on a switch back.
function changeProfile(state: Turn, { index, save }: Extract<Action, { type: 'profile' }>): Turn {
  const profiles = [...state.profiles]
  if (save) {
    if (index === null || index < 0 || index > profiles.length || index >= 2 || !save.label.trim() ||
        save.label.length > 48 || (profiles[index] && profiles[index].label !== save.label) ||
        profiles.some((p, i) => i !== index && p.label === save.label) ||
        Object.values(save.words).some(w => w.address.length > 48 || w.phrases.length > 3 ||
          w.phrases.some(s => s.length > 100))) return state
    profiles[index] = save
  }
  if (index === state.profile) return { ...state, profiles }
  if (index !== null && !profiles[index]) return state
  const parked = new Map(state.parked)
  parked.set(state.profile, { drafts: state.drafts, message: state.message,
    clarification: interrupted(state.clarification) })
  const workspace = parked.get(index)
  parked.delete(index)
  const drafts = new Map(workspace?.drafts)
  for (const { id } of state.room.questions) {
    if (!drafts.has(id)) drafts.set(id, blank(state.locale, state.voices))
  }
  const message = workspace?.message ? { ...workspace.message, returnTo: null } : null
  const selected = state.selected === state.clarification?.id ? null
    : state.selected === state.message?.id ? message?.id ?? null : state.selected
  return { ...state, profiles, profile: index, parked, drafts, selected, message,
    clarification: workspace?.clarification ?? null }
}

function interrupted(value: Clarification | null) {
  return value && { ...value, returnTo: null, reading: null, preview: null }
}

// Park only participant edits. A generated preview, pending job or approval
// cannot become current again when the participant returns to the old editor.
function clarify(state: Turn, target: Pick<Clarification, 'id' | 'originalId' | 'source' | 'checkId'>): Turn {
  const drafts = new Map(state.drafts)
  if (!drafts.has(target.id)) drafts.set(target.id, blank(state.locale, state.voices))
  const clarification = { ...target, returnTo: state.selected,
    reading: state.reading?.origin === 'manual' ? state.reading : null,
    preview: state.preview?.origin === 'manual' ? state.preview : null }
  return { ...state, drafts, clarification, selected: target.id, reading: null, preview: null, checked: [] }
}

function closeClarification(state: Turn): Turn {
  const clarification = state.clarification!
  const drafts = new Map(state.drafts)
  drafts.delete(clarification.id)
  if (state.selected !== clarification.id) return { ...state, drafts, clarification: null }
  const { returnTo, reading, preview } = clarification
  return { ...state, drafts, selected: returnTo, reading, preview, clarification: null }
}

function unavailable(p: Preview | null): Preview | null {
  return p && { language: p.language, text: '', origin: 'unavailable' }
}

export function turn(state: Turn, action: Action): Turn {
  if (state.room.closed) return state
  if (action.type === 'suggestions' || (action.type === 'select' && action.ideaKey)) {
    const key = binding(state)
    if (!key || key.kind || state.approval || state.drafts.get(key.questionId)?.text ||
        state.room.questions.at(-1)?.id !== key.questionId) return state
    if (action.type === 'suggestions') {
      if (!sameBinding(key, action.key)) return state
      return { ...state, suggestions: action.options.slice(0, 3), ideaStatus: action.status ?? 'ready',
        requestedFor: { questionId: key.questionId, revision: key.revision } }
    }
    if (!sameBinding(key, action.ideaKey!) || key.questionId !== action.questionId ||
        state.ideaStatus !== 'ready' || !state.suggestions.includes(action.text)) return state
  }
  const next = { ...state, draftVersion: state.draftVersion + 1, approval: null, suggestions: [], ideaStatus: 'idle' as const,
    reading: state.reading?.origin === 'loading' ? unavailable(state.reading) : state.reading, preview: null, checked: [] }
  if (action.type === 'profile') return changeProfile({ ...next, reading: null }, action)
  if (action.type === 'translationAccess') {
    // Changing the provider grant cannot replace a participant's manual edit.
    const reset = (p: Preview | null) => p?.origin === 'manual' ? p : unavailable(p)
    return { ...next, reading: reset(state.reading), preview: reset(state.preview) }
  }
  if (action.type === 'pause') return { ...next, preview: state.preview?.origin === 'loading' ? unavailable(state.preview) : state.preview }
  if (action.type === 'sent') {
    const key = binding(state)
    if (!key || !sameBinding(key, action.review) ||
        outgoing(state, state.drafts.get(draftId(key))!) !== action.review.text) return state
    if (key.kind === 'clarification') return closeClarification(next)
    const drafts = new Map(state.drafts)
    if (key.kind === 'message') {
      drafts.delete(key.messageId)
      return { ...next, drafts, message: null, selected: null }
    }
    drafts.set(key.questionId, blank(state.locale, state.voices))
    return { ...next, drafts, selected: null, reading: null }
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
    const first = !state.clarification && !state.message && state.room.questions.length === 0 && !room.input
    const message = state.message && { ...state.message, returnTo: null }
    return { ...next, room, drafts, message, reading: null, clarification: interrupted(state.clarification),
      selected: first ? room.questions[0]?.id ?? null : null }
  }
  if (action.type === 'locale') {
    const drafts = new Map(state.drafts)
    for (const [key, draft] of drafts) {
      if (!draft.text && !draft.spoken && draft.languageSource !== 'manual') drafts.set(key, blank(action.language, state.voices))
    }
    return { ...next, locale: action.language, drafts }
  }
  const editingClarification = state.selected === state.clarification?.id
  if (action.type === 'openClarification') {
    const { id, originalId, source } = action
    if (state.room.input || state.clarification || !originalId || !messageIdPattern.test(id) || state.drafts.has(id)) return state
    return clarify({ ...next, preview: state.preview }, { id, originalId, source,
      ...(action.checkId && { checkId: action.checkId }) })
  }
  if (action.type === 'resumeClarification') {
    if (state.room.input || !state.clarification || editingClarification) return state
    return clarify({ ...next, preview: state.preview }, state.clarification)
  }
  if (action.type === 'cancelClarification') {
    return state.clarification ? closeClarification(editingClarification ? next : state) : state
  }
  if (action.type === 'openMessage') {
    if (editingClarification) return state
    const { id } = action
    if (!messageIdPattern.test(id) || state.selected === id ||
        (state.message ? state.message.id !== id : state.drafts.has(id))) return state
    const drafts = new Map(state.drafts)
    if (!state.message) drafts.set(id, blank(state.locale, state.voices))
    return { ...next, drafts, reading: null, selected: id, message: { id, returnTo: state.selected } }
  }
  if (action.type === 'cancelMessage') {
    if (!state.message || editingClarification) return state
    const drafts = new Map(state.drafts)
    drafts.delete(state.message.id)
    const selected = state.selected === state.message.id ? state.message.returnTo : state.selected
    return { ...next, drafts, selected, message: null }
  }
  // A delivery can reach history just before an acknowledgement is lost.
  // Retire that ID even on reconnect. Never erase edits made in the meantime.
  if (action.type === 'receipt') {
    const { messageId, replacement } = action
    const correction = state.clarification
    if (correction?.id === messageId) {
      const draft = state.drafts.get(messageId)!
      const editing = state.selected === messageId
      const matches = editing ? outgoing(state, draft) === action.text
        : needsTranslation(draft) ? draft === correction.submitted : draft.text === action.text
      if (matches && (draft.spoken ?? draft.language) === action.language) {
        return closeClarification(editing ? next : state)
      }
      const drafts = new Map(state.drafts)
      drafts.delete(messageId)
      drafts.set(replacement, draft)
      return { ...(editing ? next : state), drafts, clarification: { ...correction, id: replacement },
        selected: editing ? replacement : state.selected }
    }
    if (state.message?.id !== messageId) return state
    const drafts = new Map(state.drafts)
    const draft = drafts.get(messageId)!
    drafts.delete(messageId)
    const changed = (draft.spoken ?? draft.language) !== action.language ||
      (state.selected === messageId ? outgoing(state, draft) : draft.text) !== action.text
    if (changed) drafts.set(replacement, draft)
    const message = changed ? { ...state.message, id: replacement } : null
    if (state.selected !== messageId) return { ...state, drafts, message }
    return { ...next, drafts, message, selected: message?.id ?? null }
  }
  if (state.room.input && state.selected !== state.message?.id) return state
  if (action.type === 'approve') return state.approval ? state : approve({ ...next, preview: state.preview, checked: state.checked })

  if ('questionId' in action && (editingClarification || action.questionId === state.clarification?.id ||
      action.questionId === state.message?.id || state.room.input)) return state
  const id = 'questionId' in action ? action.questionId : state.selected
  const draft = id && state.drafts.get(id)
  if (!id || !draft) return state
  // A guided return to the editor still needs a separate review and send.
  if (action.type === 'resumeDraft') return { ...next, reading: null, selected: id }
  if (action.type === 'reselect') {
    return state.approval?.questionId === id ? state : approve({ ...next, reading: null, selected: id })
  }

  if (action.type === 'reading') {
    const question = readingQuestion(state)
    if (!question) return state
    return { ...next, reading: action.language && action.language !== question.language
      ? { language: action.language, text: '', origin: 'manual' } : null }
  }
  if (action.type === 'check') {
    if (!state.preview?.text.trim()) return state
    const checked = state.checked.filter(c => c !== action.item && c !== 'approve')
    if (action.item === 'approve' && checked.length !== checks.length - 1) return state
    if (action.checked) checked.push(action.item)
    return { ...next, preview: state.preview, checked }
  }
  if (action.type === 'translate' || action.type === 'translated' || action.type === 'manual') {
    const request = translationFor(state, action.purpose)
    if (!request) return state
    const field = action.purpose === 'spoken' ? 'preview' : 'reading'
    const language = request.target
    let preview: Preview
    if (action.type === 'translated') {
      const key = binding(state)
      if (!key || !sameBinding(key, action.key) || state[field]?.origin !== 'loading') return state
      const text = action.text && candidate(request, action.text)
      const profile = state.profile === null ? undefined : state.profiles[state.profile]
      preview = text && !(field === 'preview' && hasAddress(text, language, profile))
        ? { language, text, origin: action.practice ? 'practice' : 'provider' }
        : { language, text: '', origin: 'unavailable' }
    } else if (action.type === 'manual') {
      if (action.text.length > maxText) return state
      preview = { language, text: action.text, origin: 'manual' }
    } else {
      if (state[field]?.text || state[field]?.origin === 'loading') return state
      preview = { language, text: '', origin: 'loading' }
    }
    return field === 'reading' ? { ...next, reading: preview, preview: state.preview?.origin === 'loading' ? null : state.preview }
      : { ...next, preview }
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
    case 'spoken':
      drafts.set(id, { ...draft, spoken: action.language, voice: preferredVoice(action.language ?? draft.language, state.voices) })
      break
    case 'voice': {
      const { stock } = state.voices
      const language = draft.spoken ?? draft.language
      next.voices = stockVoice(language, action.voice)
        ? { stock: { ...stock, [language]: action.voice }, pinned: null }
        : { stock, pinned: action.voice }
      for (const [key, entry] of drafts) {
        if (key !== id && (editingClarification || key === state.clarification?.id)) continue
        // A speaker picked for a separate message must not rewrite a parked reply.
        if (entry.text && key !== id && (key === state.message?.id || id === state.message?.id)) continue
        const voice = preferredVoice(entry.spoken ?? entry.language, next.voices)
        if (entry.voice !== voice) drafts.set(key, { ...entry, voice })
      }
      // Keep the editable words when choosing stock speech before approval.
      // All review checks, outstanding work and approvals still expire.
      if (action.keepWords && !state.approval && state.preview?.text && stockVoice(language, action.voice)) {
        return { ...next, drafts, preview: state.preview }
      }
    }
  }
  return { ...next, selected: id, drafts, reading: id === state.selected ? next.reading : null }
}
