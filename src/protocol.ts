import type { Binding, Input, Review, Room, Ticket } from './room.ts'

export interface ClientEvents {
  input: (event: Input) => void
  track: (key: Binding) => void
  approve: (review: Review, reply: (ticket: Ticket | null) => void) => void
  speak: (sendId: string, reply: (dispatched: boolean) => void) => void
  play: (ticket: Ticket, reply: (allowed: boolean) => void) => void
}

export interface ServerEvents {
  room: (room: Room, paired: boolean) => void
  delivery: (ticket: Ticket) => void
}
