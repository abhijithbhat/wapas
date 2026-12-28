import { TurnGuard } from '../guard.ts'
import type { Language } from '../languages.ts'
import { checkable, originalFor, type Reply, type Understanding } from '../protocol.ts'
import { at, type Question, type QuestionRef } from '../room.ts'
import { initialTurn, releasesHold, turn, type Action, type Turn } from '../turn.ts'
import { visitQuestion } from '../translation.ts'
import { storyCopy } from './story-copy.ts'

const prompts = {
  sunday: { text: visitQuestion['kn-IN'], language: 'kn-IN' },
  monday: { text: storyCopy['en-IN'].otherDay, language: 'en-IN' },
  tea: { text: storyCopy['ml-IN'].teaQuestion, language: 'ml-IN' },
  coffee: { text: storyCopy['en-IN'].otherDrink, language: 'en-IN' },
} as const
export type ExampleQuestion = Question & { topic: keyof typeof prompts }

// The only public clip is the exact stock reply from the Stage 10B take.
// A translation, a matching word on another turn or a changed voice cannot use it.
export const sundayReply = 'ಹೌದು, ಊಟದ ನಂತರ.'

export function matchesRecording(state: Turn) {
  const [first, second] = state.room.questions
  if (!first || !second || state.room.input || state.room.closed || state.selected !== first.id ||
      first.revision !== 1 || first.language !== 'kn-IN' || first.text !== prompts.sunday.text ||
      second.text !== prompts.monday.text || second.language !== 'en-IN') return false
  const draft = state.drafts.get(first.id)
  return draft?.source?.id === first.id && draft.source.revision === first.revision &&
    draft.language === 'kn-IN' && draft.voice === 'chaitra_kn_conversation' &&
    !draft.interim && !draft.spoken && draft.text === sundayReply
}

export type FamilyView = {
  questions: readonly ExampleQuestion[]
  replies: readonly Reply[]
  holding: QuestionRef | null
  check?: Understanding
  recordedId?: string
}

// The example has no transport, credentials or timer. Use the same input,
// hold, approval and receipt paths as a connected text exchange.
export class Example {
  #guard: TurnGuard
  #state: Turn
  #questions: ExampleQuestion[] = []
  #recordedId: string | undefined

  constructor(locale: Language, tea: boolean) {
    let sequence = 0
    this.#guard = new TurnGuard(() => 'example-' + ++sequence, () => false)
    this.#state = initialTurn(this.#guard.room, locale)
    this.#ask(tea ? 'tea' : 'sunday')
  }

  view() {
    const { holding, replies } = this.#guard
    const family: FamilyView = { questions: [...this.#questions], holding, replies: [...replies] }
    const [check] = this.#guard.checks
    if (check) family.check = check
    else if (this.#recordedId && replies.length === 1) family.recordedId = this.#recordedId
    return { state: this.#state, family }
  }

  #ask(topic: keyof typeof prompts) {
    const guard = this.#guard
    guard.change({ ...at(guard.room), type: 'inputStarted' })
    this.#state = turn(this.#state, { type: 'room', room: guard.room })
    guard.change({ ...at(guard.room), type: 'confirmed', ...prompts[topic] })
    this.#questions.push({ ...guard.room.questions.at(-1)!, topic })
    this.#state = turn(this.#state, { type: 'room', room: guard.room })
  }

  interrupt() {
    const { room, drafts, selected } = this.#state
    if (room.questions.length !== 1 || selected !== room.questions[0]?.id || !drafts.get(selected)?.text.trim()) return
    this.#ask(this.#questions[0]!.topic === 'tea' ? 'coffee' : 'monday')
  }

  act(action: Extract<Action, { type: 'locale' | 'edit' | 'language' | 'pause' | 'select' | 'discard' |
    'resumeDraft' | 'openMessage' | 'cancelMessage' | 'cancelClarification' }>) {
    const held = this.#guard.holding
    if (held && releasesHold(held, this.#state, action)) this.#guard.releaseHold()
    this.#state = turn(this.#state, action)
  }

  hold(question: Question) {
    const guard = this.#guard
    const ref = { questionId: question.id, revision: question.revision }
    if (guard.canAnswer(ref)) guard.changeHold({
      ...at(guard.room), ...ref, version: guard.holdVersion, active: !guard.holding,
    })
  }

  interpret(originalId: string, language: Language, text: string) {
    const guard = this.#guard
    if (guard.checks.length || !checkable(guard.room, guard.replies, originalId)) return false
    guard.change({ ...at(guard.room), type: 'inputStarted' })
    this.#state = turn(this.#state, { type: 'room', room: guard.room })
    const sent = guard.understand({ ...at(guard.room), originalId, language, text })
    this.#state = turn(this.#state, { type: 'room', room: guard.room })
    return sent
  }

  clarify(id: string, originalId: string) {
    const original = originalFor(this.#guard.replies, originalId)
    if (original) this.#state = turn(this.#state, {
      type: 'openClarification', id, originalId, ...(this.#guard.checks[0] && { checkId: this.#guard.checks[0].id }),
      source: original.kind === 'reply' ? original.source : null,
    })
  }

  // Only the Send text event supplies the immutable snapshot shown at review.
  send(reviewed: Turn) {
    if (reviewed !== this.#state) return false
    const approved = turn(reviewed, { type: 'approve' })
    const review = approved.approval
    if (!review) return false
    const ticket = this.#guard.sendText({ ...review, voice: 'text' })
    if (!ticket) return false
    this.#guard.delivered(ticket, false)
    if (matchesRecording(reviewed)) this.#recordedId = ticket.sendId
    this.#state = turn(approved, { type: 'sent', review })
    return true
  }
}
