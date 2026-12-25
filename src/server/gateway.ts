import type { Review } from '../room.ts'
import { convert, requestBody } from './bulbul.ts'
import { personalText } from '../personal.ts'
import { clone, type Reference } from './personal.ts'
import type { Language } from '../languages.ts'
import { questionFile, transcribe } from './saaras.ts'

export const liveLifetime = 5 * 60_000
const maxCalls = 5
const creditCeiling = 5
const creditsPerThousand = 2
const timeout = 10_000

type Grant = { roomId: string; expires: number; key: string }

// One process-wide lease. Only the terminal can grant it. Stopping or changing
// rooms never restores a reservation, even if the response was lost.
export class Gateway {
  #readKey: () => string | undefined
  #send: typeof fetch
  #now: () => number
  #grant: Grant | null = null
  #pending: AbortController | null = null
  #attempts = 0
  #reserved = 0
  #bytes = 0
  #cloneStarts: number[] = []

  constructor(readKey: () => string | undefined, send: typeof fetch, now = Date.now) {
    this.#readKey = readKey
    this.#send = send
    this.#now = now
  }

  get status() {
    return { attempts: this.#attempts, reserved: this.#reserved, bytes: this.#bytes }
  }

  get depleted() {
    return this.#attempts >= maxCalls || this.#reserved >= creditCeiling
  }

  get busy() {
    return !!(this.#grant || this.#pending)
  }

  enable(roomId: string, confirmation: string) {
    if (confirmation !== 'verified-5' || !roomId || this.busy || this.depleted) return false
    try {
      const key = this.#readKey()
      if (!key || !/^[!-~]{1,512}$/.test(key)) return false
      this.#grant = { roomId, key, expires: this.#now() + liveLifetime }
      return true
    } catch { return false }
  }

  live(roomId: string) {
    return this.#grant?.roomId === roomId && this.#now() < this.#grant.expires
  }

  disable() {
    this.#grant = null
    this.#pending?.abort()
  }

  async recognize(roomId: string, wav: Buffer, language: Language, cancelled: AbortSignal) {
    const file = questionFile(wav, language)
    if (!file) return null
    // At most 15 seconds. Reserve a full credit per attempt, including cancellations.
    return this.#run(roomId, cancelled, file.size, 1, (key, signal) =>
      transcribe(this.#send, key, file, language, signal))
  }

  async speak(review: Review, cancelled: AbortSignal, reference?: Reference): Promise<ArrayBuffer | null> {
    const body = reference ? null : requestBody(review)
    if (reference ? review.voice !== 'personal' || !personalText(review.language, review.text) : !body) return null
    // Count UTF-8 bytes as characters and round each attempt up to a whole credit.
    const bytes = Buffer.byteLength(review.text)
    const reserve = Math.ceil(bytes * creditsPerThousand / 1000)
    return this.#run(review.roomId, cancelled, bytes, reserve, (key, signal) => reference
      ? clone(this.#send, key, review, reference, signal)
      : convert(this.#send, key, body!, signal), !!reference)
  }

  async #run<T>(roomId: string, cancelled: AbortSignal, bytes: number, reserve: number,
    run: (key: string, signal: AbortSignal) => Promise<T>, reference = false): Promise<T | null> {
    const grant = this.#grant
    if (!grant || !this.live(roomId) || this.depleted || this.#pending || cancelled.aborted ||
        !(reserve > 0 && this.#reserved + reserve <= creditCeiling)) return null
    if (reference) {
      const now = this.#now()
      this.#cloneStarts = this.#cloneStarts.filter(at => now - at < 2000)
      if (this.#cloneStarts.length >= 2) return null
      this.#cloneStarts.push(now)
    }
    this.#attempts++
    this.#reserved += reserve
    this.#bytes += bytes
    const pending = new AbortController()
    this.#pending = pending
    const signal = AbortSignal.any([pending.signal, cancelled, AbortSignal.timeout(timeout)])
    try {
      const result = await run(grant.key, signal)
      signal.throwIfAborted()
      return this.#grant === grant && this.live(roomId) ? result : null
    } catch {
      // Never propagate provider bodies, headers, or errors. Require a new operator
      // check after any provider failure or uncertain timeout.
      if (this.#grant === grant && !cancelled.aborted) this.disable()
      return null
    } finally {
      this.#pending = null
    }
  }
}
