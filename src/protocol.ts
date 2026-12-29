import type { HoldChange, Input, Question, QuestionRef, Review, Room, Target, Ticket } from './room.ts'
import type { Language } from './languages.ts'
import type { SpeakerGender } from './translation.ts'
import type { IdeaResult } from './ideas.ts'

export type Role = 'participant' | 'family'
export type Access = { session: string; expiresAt: number }
export type Invite = { token: string; expiresAt: number }
export type TextSend = Omit<Review, 'voice'> & Target & { interim?: boolean }
export type VoiceMode = 'stock' | 'personal' | 'unavailable'
export type PersonalView = {
  grant: string
  phase: 'consent' | 'ready' | 'unavailable'
  checked: readonly Language[]
  heard: Pick<Ticket, 'sendId' | 'language' | 'draftVersion'> | null
}
export type PersonalAction =
  | { action: 'consent'; ownVoice: true }
  | { action: 'revoke' | 'stock' }
  | { action: 'accept'; sendId: string }
  | { action: 'select'; language: Language }
export type SpeakRequest = Review & { interim: boolean; preview?: boolean | undefined; grant?: string | undefined }
export type Reply = Pick<Review, 'language' | 'text'> & { sendId: string; voice?: string; note?: VoiceNote } & (
  | { kind: 'reply'; source: Question; interim: boolean }
  | { kind: 'message'; messageId: string }
  | { kind: 'clarification'; messageId: string; originalId: string; checkId?: string }
)
export type Original = Exclude<Reply, { kind: 'clarification' }>

export function originalFor(history: readonly Reply[], id: string) {
  return history.find((r): r is Original => r.kind !== 'clarification' && r.sendId === id)
}

type Stamp = Pick<Room, 'roomId' | 'generation'>
export type Interpretation = { originalId: string; text: string; language: Language }
export type Understanding = Readonly<Interpretation & { id: string; moment: boolean; confirmed: boolean }>
export type ResponseChoice = Stamp & { checkId: string; action: 'confirm' | 'moment'; afterMoment: boolean }

// One optional check per original delivery. A revised question or a newer
// clarification retires the old prompt without changing what either person said.
export function checkable(room: Room, replies: readonly Reply[], originalId: string) {
  const item = originalFor(replies, originalId)
  return !!item && !room.closed && (item.kind === 'message' || (!item.interim &&
    room.questions.some(q => q.id === item.source.id && q.revision === item.source.revision))) &&
    !replies.some(r => r.kind === 'clarification' && r.originalId === originalId)
}

export type Guest = {
  grant: string
  accepted: boolean
  status: 'open' | 'full' | 'limit' | 'offline' | 'retry'
}
export type VoiceNote = { id: string; seconds: number; process: boolean; speaker?: string }

export type Snapshot = {
  guest?: Guest
  room: Room
  role: Role
  paired: boolean
  joined: boolean
  invite: Invite | null
  replies: readonly Reply[]
  checks: readonly Understanding[]
  holding: QuestionRef | null
  holdVersion: number
  live: boolean
  // Only the paired family tab gets this transient upload permission.
  recognition?: string
  ideas?: IdeaPermission
  translation?: TranslationPermission
  operatorCode: string | null
  playing: boolean
  playingId?: string
  replayId?: string
  canInviteLive?: true
  pendingLive?: { expiresAt: number; code?: string }
  liveUntil?: number
  usage?: { attempts: number; reserved: number }
  voiceMode: VoiceMode
  personal?: PersonalView
}
export type Command = 'invite' | 'revoke' | 'end' | 'leave'
export type IdeaPermission = { grant: string; allowed: boolean }
export type TranslationPermission = { grant: string; allowed: boolean }
export type TranslationRequest = Pick<Room, 'roomId' | 'generation'> & {
  grant: string; attempt: number; target: Language
} & (
  | { purpose: 'interpretation'; checkId: string }
  | (Exclude<Target, { kind: 'message' }> & { purpose: 'reading' })
  | (Target & { purpose: 'spoken'; source: Language; input: string; gender?: SpeakerGender })
)
export type IdeaRequest = QuestionRef & Pick<Room, 'roomId' | 'generation'> & {
  grant: string; attempt: number; language: Language
}
type Ack = (ok: boolean) => void
export interface ClientEvents {
  guestConsent: (event: { grant: string; allowed: boolean }, reply: Ack) => void
  activateLive: (confirmation: { code: string; verified: true }, reply: Ack) => void
  stopLive: (reply: Ack) => void
  replay: (sendId: string, reply: Ack) => void
  understand: (event: Stamp & Interpretation, reply: Ack) => void
  respond: (event: ResponseChoice, reply: Ack) => void
  allowTranslation: (permission: TranslationPermission, reply: Ack) => void
  translate: (request: TranslationRequest, reply: (text: string | null) => void) => void
  cancelTranslation: (request: Pick<TranslationRequest, 'grant' | 'attempt'>) => void
  allowIdeas: (permission: IdeaPermission, reply: Ack) => void
  ideas: (request: IdeaRequest, reply: (result: IdeaResult) => void) => void
  cancelIdeas: (request: Pick<IdeaRequest, 'grant' | 'attempt'>) => void
  hold: (event: HoldChange, reply: Ack) => void
  input: (event: Input, reply: Ack) => void
  send: (review: TextSend, reply: Ack) => void
  personal: (event: PersonalAction & { grant: string }, reply: Ack) => void
  speak: (review: SpeakRequest, reply: Ack) => void
  cancelSpeech: (version: number) => void
  stopPlayback: (sendId: string, reply: Ack) => void
  play: (sendId: string, reply: Ack) => void
  playback: (sendId: string, state: 'started' | 'finished' | 'failed') => void
  command: (action: Command, reply: Ack) => void
}

export interface ServerEvents {
  snapshot: (state: Snapshot) => void
  current: (ticket: Ticket, reply: Ack) => void
  clip: (ticket: Ticket, audio: ArrayBuffer) => void
  stop: (sendId: string) => void
  ended: (reason: 'expired' | 'ended' | 'left') => void
}
