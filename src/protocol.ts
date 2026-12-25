import type { HoldChange, Input, Question, QuestionRef, Review, Room, Target, Ticket } from './room.ts'
import type { Language } from './languages.ts'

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
export type Reply = Pick<Review, 'language' | 'text'> & { sendId: string; voice?: string } & (
  | { kind: 'reply'; source: Question; interim: boolean }
  | { kind: 'message'; messageId: string }
)
export type Snapshot = {
  room: Room
  role: Role
  paired: boolean
  joined: boolean
  invite: Invite | null
  replies: readonly Reply[]
  holding: QuestionRef | null
  holdVersion: number
  live: boolean
  // Only the paired family tab gets this transient upload permission.
  recognition?: string
  operatorCode: string | null
  playing: boolean
  voiceMode: VoiceMode
  personal?: PersonalView
}
export type Command = 'invite' | 'revoke' | 'end' | 'leave'
type Ack = (ok: boolean) => void
export interface ClientEvents {
  hold: (event: HoldChange, reply: Ack) => void
  input: (event: Input, reply: Ack) => void
  send: (review: TextSend, reply: Ack) => void
  personal: (event: PersonalAction & { grant: string }, reply: Ack) => void
  speak: (review: SpeakRequest, reply: Ack) => void
  cancelSpeech: (version: number) => void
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
