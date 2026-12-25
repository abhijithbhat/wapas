import { current, sameTicket, type Room, type Ticket } from './room.ts'

// Local cancellation closes the gap between starting input and the server's next snapshot.
export class Receiver {
  #room: Room
  #pending: Ticket | null = null
  #blocked = false
  #latestVersion = -1

  constructor(room: Room) {
    this.#room = room
  }

  startInput() {
    this.#blocked = true
    this.#pending = null
  }

  sync(room: Room) {
    if (this.#room.closed || room.roomId !== this.#room.roomId ||
        room.generation <= this.#room.generation) return
    this.#room = room
    this.#pending = null
    this.#blocked = false
    this.#latestVersion = -1
  }

  queue(ticket: Ticket): boolean {
    if (this.#blocked || !current(this.#room, ticket) ||
        ticket.draftVersion <= this.#latestVersion) return false
    this.#latestVersion = ticket.draftVersion
    this.#pending = ticket
    return true
  }

  finish(ticket: Ticket, serverAllowed: boolean): boolean {
    if (!this.#pending || !sameTicket(this.#pending, ticket)) return false
    this.#pending = null
    return serverAllowed && !this.#blocked && current(this.#room, ticket)
  }
}
