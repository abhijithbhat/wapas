import type { VoiceNote } from './protocol.ts'
import type { Language } from './languages.ts'

export type Question = Readonly<{ id: string; revision: number; text: string; language: Language; note?: VoiceNote }>
type Stamp = Readonly<{ roomId: string; generation: number }>
export type Room = Stamp & Readonly<{
  questions: readonly Question[]
  input: boolean
  closed: boolean
}>

export type Input = Stamp & (
  | { type: 'inputStarted' | 'inputCancelled' }
  | { type: 'confirmed'; text: string; language: Language }
  | { type: 'corrected'; id: string; revision: number; text: string; language: Language }
)

type RoomEvent =
  | Exclude<Input, { type: 'confirmed' }>
  | (Extract<Input, { type: 'confirmed' }> & { id: string; note?: VoiceNote })
  | { type: 'closed' | 'interrupted' }

export const maxReplies = 64
export const maxQuestions = 32
export const maxText = 1000

export function newRoom(roomId: string): Room {
  return { roomId, generation: 0, questions: [], input: false, closed: false }
}

export function at({ roomId, generation }: Stamp): Stamp {
  return { roomId, generation }
}

export function advance(room: Room, event: RoomEvent): Room {
  if (room.closed) return room
  if ('roomId' in event && (event.roomId !== room.roomId || event.generation !== room.generation)) return room
  if ('text' in event && (!event.text.trim() || event.text.length > maxText)) return room

  const next = { ...room, generation: room.generation + 1, input: false }
  const questions = room.questions
  switch (event.type) {
    case 'closed':
      return { ...next, closed: true, questions: [] }
    case 'interrupted':
      return next
    case 'inputStarted':
      return room.input ? room : { ...next, input: true }
    case 'inputCancelled':
      return room.input ? next : room
    case 'confirmed': {
      if (!room.input || questions.length >= maxQuestions || questions.some(q => q.id === event.id)) return room
      const question = { id: event.id, revision: 1, text: event.text, language: event.language, ...(event.note && { note: event.note }) }
      return { ...next, questions: [...questions, question] }
    }
    case 'corrected': {
      const old = questions.find(q => q.id === event.id)
      if (!old || (old.note && !old.note.speaker) || old.revision !== event.revision) return room
      const corrected = { id: old.id, revision: old.revision + 1, text: event.text, language: event.language }
      return { ...next, questions: questions.map(q => q === old ? corrected : q) }
    }
  }
}

export type QuestionRef = Readonly<{ questionId: string; revision: number }>
export type HoldChange = Stamp & QuestionRef & Readonly<{ version: number; active: boolean }>

// Separate namespaces keep a new message out of the question list, including
// when the first question arrives while the message is being composed.
export const messageIdPattern = /^m_[0-9a-f]{32}$/
export type Target =
  | (QuestionRef & { kind?: never; messageId?: never; originalId?: never })
  | ({ messageId: string; questionId?: never; revision?: never } & (
    | { kind: 'message'; originalId?: never }
    | { kind: 'clarification'; originalId: string; checkId?: string | undefined }
  ))

// Copy only the target, never the rest of a private review or translation.
export function targetOf(key: Target): Target {
  if (key.kind === 'clarification') return { kind: key.kind, messageId: key.messageId, originalId: key.originalId,
    ...(key.checkId && { checkId: key.checkId }) }
  if (key.kind === 'message') return { kind: key.kind, messageId: key.messageId }
  return { questionId: key.questionId, revision: key.revision }
}

export function draftId(target: Target) {
  return target.kind ? target.messageId : target.questionId
}

// No private text in a work key. The server owns the room clock and question IDs.
export type Binding = Stamp & Readonly<Target> & Readonly<{
  draftVersion: number
  language: Language
  voice: string
}>
export type Review = Binding & Readonly<{ text: string }>
export type Ticket = Review & Readonly<{ sendId: string }>

export function current(room: Room, key: Binding): boolean {
  return !room.closed && !room.input && room.roomId === key.roomId &&
    room.generation === key.generation &&
    (key.kind ? messageIdPattern.test(key.messageId) && (key.kind !== 'clarification' || !!key.originalId)
      : room.questions.some(q => q.id === key.questionId && q.revision === key.revision))
}

export function sameBinding(a: Binding, b: Binding): boolean {
  return a.roomId === b.roomId && a.generation === b.generation &&
    a.kind === b.kind && a.messageId === b.messageId && a.originalId === b.originalId &&
    (a.kind !== 'clarification' || (b.kind === 'clarification' && a.checkId === b.checkId)) &&
    a.questionId === b.questionId && a.revision === b.revision &&
    a.draftVersion === b.draftVersion && a.language === b.language && a.voice === b.voice
}

export function sameTicket(a: Ticket, b: Ticket): boolean {
  return a.sendId === b.sendId && a.text === b.text && sameBinding(a, b)
}
