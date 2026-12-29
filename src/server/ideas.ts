import { randomUUID } from 'node:crypto'
import type { IdeaResult } from '../ideas.ts'
import type { IdeaPermission, IdeaRequest } from '../protocol.ts'
import type { Gateway } from './gateway.ts'
import type { RoomGuard } from './guard.ts'

// Private to a single operator grant. No draft, question body or result is
// retained here. Only family consent is included in the shared room view.
export class Ideas {
  #gateway: Gateway
  #guard: RoomGuard
  #permission: IdeaPermission = { grant: randomUUID(), allowed: false }
  #last = 0
  #job: AbortController | null = null

  constructor(gateway: Gateway, guard: RoomGuard) {
    this.#gateway = gateway
    this.#guard = guard
  }
  get permission() { return this.#permission }

  allow({ grant, allowed }: IdeaPermission) {
    if (grant !== this.#permission.grant || allowed === this.#permission.allowed) return false
    this.cancel()
    this.#permission = { grant: randomUUID(), allowed }
    return true
  }

  cancel(request?: Pick<IdeaRequest, 'grant' | 'attempt'>) {
    if (request && (request.grant !== this.#permission.grant || request.attempt !== this.#last)) return
    this.#job?.abort()
    this.#job = null
  }

  async request(event: IdeaRequest): Promise<IdeaResult> {
    const room = this.#guard.room
    const question = room.questions.at(-1)
    const permission = this.#permission
    if (!permission.allowed || event.grant !== permission.grant || this.#job || event.attempt <= this.#last ||
        room.closed || room.input || room.roomId !== event.roomId || room.generation !== event.generation ||
        !question || (question.note && !question.note.speaker) || question.id !== event.questionId || question.revision !== event.revision) {
      return { status: 'unavailable' }
    }
    this.#last = event.attempt
    const job = new AbortController()
    this.#job = job
    try {
      const result = await this.#gateway.suggest(room.roomId, question.text, event.language, job.signal)
      if (this.#job !== job || this.#permission !== permission || this.#guard.room !== room) {
        return { status: 'unavailable' }
      }
      return result
    } finally {
      if (this.#job === job) this.#job = null
    }
  }
}
