import { randomUUID } from 'node:crypto'
import {
  advance, current, maxText, newRoom, sameBinding, sameTicket,
  type Binding, type Input, type Review, type Room, type Ticket,
} from '../room.ts'

export const roomLifetime = 20 * 60 * 1000

// A room has at most one in-flight send. Never recreate it from a reconnect payload.
export class RoomGuard {
  #room = newRoom(randomUUID())
  #now: () => number
  #expires: number
  #version = -1
  #key: Binding | null = null
  #send: { ticket: Ticket; phase: 'approved' | 'speaking' | 'dispatched' } | null = null

  constructor(now = () => performance.now()) {
    this.#now = now
    this.#expires = now() + roomLifetime
  }

  get room(): Room {
    if (this.#now() >= this.#expires) this.#advance(advance(this.#room, { type: 'closed' }))
    return this.#room
  }

  #advance(next: Room) {
    if (next === this.#room) return
    this.#room = next
    // A resumed participant may have reloaded. Old versions cannot cross a generation.
    this.#version = -1
    this.#key = null
    this.#send = null
  }

  change(event: Input | { type: 'closed' | 'interrupted' }) {
    const command = event.type === 'confirmed' ? { ...event, id: randomUUID() } : event
    this.#advance(advance(this.room, command))
  }

  // Only the participant can change the text-free work key. Reject out-of-order edits.
  track(key: Binding): boolean {
    if (!current(this.room, key) || key.draftVersion <= this.#version) return false
    this.#version = key.draftVersion
    this.#key = key
    this.#send = null
    return true
  }

  approve(review: Review): Ticket | null {
    if (!current(this.room, review) || !this.#key || !sameBinding(this.#key, review) ||
        !review.text.trim() || review.text.length > maxText || this.#send) return null
    const ticket = Object.freeze({ ...review, sendId: randomUUID() })
    this.#send = { ticket, phase: 'approved' }
    return ticket
  }

  // Text is committed synchronously on the explicit send. There is no voice job or playback.
  sendText(review: Review): Ticket | null {
    if (!this.track(review)) return null
    const ticket = this.approve(review)
    if (!ticket || !current(this.room, ticket)) return null
    this.#key = null
    this.#send = null
    return ticket
  }

  speak(sendId: string): Ticket | null {
    const send = this.#send
    if (send?.phase !== 'approved' || send.ticket.sendId !== sendId ||
        !current(this.room, send.ticket)) return null
    send.phase = 'speaking'
    return send.ticket
  }

  cancelSpeech() {
    this.#send = null
    this.#key = null
    // Keep the version watermark so an abandoned request cannot be billed again.
  }

  dispatch(result: Ticket): boolean {
    const send = this.#send
    if (send?.phase !== 'speaking' || !sameTicket(send.ticket, result) ||
        !current(this.room, result)) return false
    send.phase = 'dispatched'
    return true
  }

  play(ticket: Ticket): boolean {
    const send = this.#send
    if (send?.phase !== 'dispatched' || !sameTicket(send.ticket, ticket) ||
        !current(this.room, ticket)) return false
    this.#send = null
    this.#key = null
    return true
  }
}
