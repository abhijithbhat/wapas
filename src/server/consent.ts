import { randomUUID } from 'node:crypto'
import type { Language } from '../languages.ts'
import { personalLine, personalText } from '../personal.ts'
import type { PersonalAction, PersonalView, VoiceMode } from '../protocol.ts'
import type { Review } from '../room.ts'
import { prepareReference, type Reference } from './personal.ts'

// Created once by the terminal for one connected participant. Never resumed.
// Only view() may cross the socket, and only to the original participant.
export class Consent {
  readonly grant = randomUUID()
  mode: VoiceMode = 'stock'
  heard: PersonalView['heard'] = null
  #phase: PersonalView['phase'] = 'consent'
  #checked = new Set<Language>()
  #reference: Reference | undefined
  #read: () => Buffer

  constructor(read: () => Buffer) {
    this.#read = read
  }

  view(): PersonalView {
    return { grant: this.grant, phase: this.#phase, checked: [...this.#checked], heard: this.heard }
  }

  revoke() {
    this.#reference?.fill(0)
    this.#reference = undefined
    this.#checked.clear()
    this.heard = null
    this.#phase = 'unavailable'
    this.mode = 'unavailable'
  }

  change(event: PersonalAction) {
    switch (event.action) {
      case 'consent':
        if (this.#phase !== 'consent' || event.ownVoice !== true) return false
        try {
          this.#reference = prepareReference(this.#read())
          this.#phase = 'ready'
          return true
        } catch {
          this.revoke()
          return false
        }
      case 'revoke':
        this.revoke()
        return true
      case 'accept':
        if (!this.heard || event.sendId !== this.heard.sendId || !this.#reference) return false
        this.#checked.add(this.heard.language)
        this.heard = null
        return true
      case 'select':
        if (!this.#reference || !this.#checked.has(event.language)) return false
        this.mode = 'personal'
        return true
      case 'stock':
        this.mode = 'stock'
        return true
    }
  }

  authorize(review: Review, grant: string | undefined, preview: boolean) {
    if (!this.#reference || grant !== this.grant || review.voice !== 'personal' ||
        !personalText(review.language, review.text)) return
    const checked = this.#checked.has(review.language)
    if (preview ? !checked && review.text === personalLine[review.language] : checked && this.mode === 'personal') {
      return this.#reference
    }
    return undefined
  }
}
