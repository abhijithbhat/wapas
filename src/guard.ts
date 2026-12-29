import {
  advance, current, maxReplies, maxText, newRoom, sameBinding, sameTicket,
  type Binding, type HoldChange, type Input, type QuestionRef, type Review, type Room, type Target, type Ticket,
} from './room.ts'
import { checkable, originalFor, type Interpretation, type Reply, type VoiceNote, type ResponseChoice, type Understanding } from './protocol.ts'

// A room has at most one in-flight send. Never recreate it from a reconnect payload.
export class TurnGuard {
  #room: Room
  #id: () => string
  #expired: () => boolean
  #replies: Reply[] = []
  #checks: Understanding[] = []
  #version = -1
  #holding: QuestionRef | null = null
  #holdVersion = 0
  #key: Binding | null = null
  #send: { ticket: Ticket; phase: 'approved' | 'speaking' | 'dispatched' | 'granted' } | null = null

  constructor(id: () => string, expired: () => boolean) {
    this.#room = newRoom(id())
    this.#id = id
    this.#expired = expired
  }

  get room(): Room {
    if (this.#expired()) this.#advance(advance(this.#room, { type: 'closed' }))
    return this.#room
  }

  get holding() { return this.#holding }
  get holdVersion() { return this.#holdVersion }

  releaseHold() {
    if (!this.#holding) return
    this.#holding = null
    this.#holdVersion++
  }

  // Changing a hold does not advance the conversation or invalidate a draft.
  // A release can cross an interruption only for the exact same active hold.
  changeHold(event: HoldChange) {
    const room = this.room
    const { questionId, revision } = event
    if (room.closed || event.roomId !== room.roomId || event.version !== this.#holdVersion ||
        event.generation > room.generation) return false
    if (!event.active) {
      if (this.#holding?.questionId !== questionId || this.#holding.revision !== revision) return false
      this.releaseHold()
      return true
    }
    if (room.input || this.#holding || event.generation !== room.generation ||
        !room.questions.some(q => q.id === questionId && q.revision === revision)) return false
    this.#holding = { questionId, revision }
    this.#holdVersion++
    return true
  }

  #advance(next: Room) {
    if (next === this.#room) return
    this.#room = next
    if (next.closed) {
      this.#replies.length = 0
      this.#checks.length = 0
    }
    if (this.#holding && !next.questions.some(q =>
      q.id === this.#holding?.questionId && q.revision === this.#holding.revision)) this.releaseHold()
    // A resumed participant may have reloaded. Old versions cannot cross a generation.
    this.#version = -1
    this.#key = null
    this.#send = null
  }

  change(event: Input | { type: 'closed' | 'interrupted' }, note?: VoiceNote) {
    if (event.type === 'interrupted') this.releaseHold()
    const command = event.type === 'confirmed' ? { ...event, id: this.#id(), ...(note && { note }) } : event
    this.#advance(advance(this.room, command))
  }

  get replies(): readonly Reply[] { return this.#replies }
  get checks(): readonly Understanding[] { return this.#checks }

  understand(event: Interpretation & Pick<Room, 'roomId' | 'generation'>) {
    const room = this.room
    const { originalId, text, language } = event
    if (!room.input || this.#replies.length >= maxReplies || event.roomId !== room.roomId || event.generation !== room.generation ||
        !text.trim() || text.length > maxText || !checkable(room, this.#replies, originalId) ||
        this.#checks.some(c => c.originalId === originalId)) return false
    this.#checks.push({ id: this.#id(), originalId, text, language, moment: false, confirmed: false })
    // Finish the existing family input without creating another pending question.
    this.change({ type: 'inputCancelled', roomId: room.roomId, generation: room.generation })
    return true
  }

  pendingCheck(id: string) {
    const check = this.#checks.find(item => item.id === id)
    return check && !check.confirmed && checkable(this.room, this.#replies, check.originalId) ? check : null
  }

  respond(event: ResponseChoice) {
    const room = this.room
    const check = this.pendingCheck(event.checkId)
    const ticket = this.#send?.ticket
    if (!check || room.input || event.roomId !== room.roomId || event.generation !== room.generation ||
        check.moment !== event.afterMoment || (check.moment && event.action === 'moment') ||
        (ticket?.kind === 'clarification' && ticket.originalId === check.originalId)) return false
    this.#checks[this.#checks.indexOf(check)] = event.action === 'confirm'
      ? { ...check, confirmed: true } : { ...check, moment: true }
    return true
  }

  // The two seats are fixed until close. Only this room's participant can
  // deliver to its one family seat. Never trust a client-supplied quote or role.
  canAnswer(target: Target) {
    if (this.room.closed || this.#replies.length >= maxReplies) return false
    if (target.kind) {
      if (target.kind === 'clarification' && !originalFor(this.#replies, target.originalId)) return false
      if (target.kind === 'clarification' && target.checkId !== undefined &&
          this.pendingCheck(target.checkId)?.originalId !== target.originalId) return false
      return !this.#replies.some(r => r.kind !== 'reply' && r.messageId === target.messageId)
    }
    return !this.#replies.some(r => r.kind === 'reply' && !r.interim &&
      r.source.id === target.questionId && r.source.revision === target.revision)
  }

  // Called only when text is accepted or the family confirms playback started.
  delivered(ticket: Ticket, interim: boolean, note?: VoiceNote) {
    const { sendId, text, language, voice } = ticket
    if (this.#send?.ticket.sendId === sendId) this.#send = null
    const item = { sendId, text, language, ...(note && { note }), ...(voice !== 'text' && { voice }) }
    if (ticket.kind === 'clarification') {
      this.#replies.push({ ...item, kind: ticket.kind, messageId: ticket.messageId, originalId: ticket.originalId,
        ...(ticket.checkId && { checkId: ticket.checkId }) })
      return
    }
    this.releaseHold()
    if (ticket.kind === 'message') {
      this.#replies.push({ ...item, kind: 'message', messageId: ticket.messageId })
    } else {
      const source = this.#room.questions.find(q => q.id === ticket.questionId && q.revision === ticket.revision)!
      this.#replies.push({ ...item, kind: 'reply', source, interim })
    }
  }

  // Only the participant can change the text-free work key. Reject out-of-order edits.
  track(key: Binding): boolean {
    if (!current(this.room, key) || !this.canAnswer(key) || key.draftVersion <= this.#version) return false
    this.#version = key.draftVersion
    this.#key = key
    this.#send = null
    return true
  }

  approve(review: Review): Ticket | null {
    if (!current(this.room, review) || !this.#key || !sameBinding(this.#key, review) ||
        !review.text.trim() || review.text.length > maxText || this.#send) return null
    const ticket = Object.freeze({ ...review, sendId: this.#id() })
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
    // Block conflicting confirmations until the listener reports playback
    // started, or the existing cancellation/expiry path withdraws the clip.
    send.phase = 'granted'
    this.#key = null
    return true
  }
}
