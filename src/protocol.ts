import type { Input, Question, Review, Room } from './room.ts'

export type Role = 'participant' | 'family'
export type Access = { session: string; expiresAt: number }
export type Invite = { token: string; expiresAt: number }
export type TextSend = Omit<Review, 'voice'> & { interim?: boolean }
export type Reply = Pick<Review, 'language' | 'text'> & { sendId: string; source: Question; interim: boolean }
export type Snapshot = {
  room: Room
  role: Role
  paired: boolean
  joined: boolean
  invite: Invite | null
  replies: readonly Reply[]
}
export type Command = 'invite' | 'revoke' | 'end' | 'leave'
type Ack = (ok: boolean) => void
export interface ClientEvents {
  input: (event: Input, reply: Ack) => void
  send: (review: TextSend, reply: Ack) => void
  command: (action: Command, reply: Ack) => void
}

export interface ServerEvents {
  snapshot: (state: Snapshot) => void
  ended: (reason: 'expired' | 'ended' | 'left') => void
}
