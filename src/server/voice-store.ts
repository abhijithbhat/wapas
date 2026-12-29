import { randomUUID } from 'node:crypto'
import { sampleRate, type Language } from '../languages.ts'
import type { Role, VoiceNote } from '../protocol.ts'
import { questionRate } from '../question-audio.ts'
import { Report } from './diagnostics.ts'
import type { Gateway } from './gateway.ts'

type Words = { transcript: string; language: Language }
type Entry = {
  note: VoiceNote
  from: Role
  language: Language | 'unknown'
  wav: Buffer
  recognizedAs?: Entry['language']
  original?: Words
  readings: Map<Language, string>
  listening?: { key: string; bytes: Buffer }
}

export function speechWave(pcm: ArrayBuffer) {
  const bytes = Buffer.alloc(44 + pcm.byteLength)
  bytes.write('RIFF')
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(1, 22)
  bytes.writeUInt32LE(sampleRate, 24)
  bytes.writeUInt32LE(sampleRate * 2, 28)
  bytes.writeUInt16LE(2, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(pcm.byteLength, 40)
  bytes.set(new Uint8Array(pcm), 44)
  return bytes
}

// Each store belongs to exactly one conversation. Only metadata enters the
// socket history. Private readings and generated audio expire on loss of consent.
export class VoiceStore {
  #entries = new Map<string, Entry>()
  #bytes = 0
  #listening = 0
  #job: AbortController | null = null

  add(wav: Buffer, from: Role, language: Entry['language'], process: boolean, speaker?: string) {
    if (this.#entries.size >= 24 || this.#bytes + wav.length > 6 * 1024 * 1024) return null
    const rate = speaker ? sampleRate : questionRate
    const note: VoiceNote = { id: randomUUID(), seconds: (wav.length - 44) / (2 * rate), process,
      ...(speaker && { speaker }) }
    this.#entries.set(note.id, { note, wav, from, language, readings: new Map() })
    this.#bytes += wav.length
    return note
  }

  get busy() { return !!this.#job }
  get(id: string) { return this.#entries.get(id) }
  drop(id: string) {
    const entry = this.#entries.get(id)
    if (!entry) return
    this.#bytes -= entry.wav.length
    entry.wav.fill(0)
    this.#forget(entry)
    this.#entries.delete(id)
  }

  #forget(entry: Entry) {
    delete entry.original
    delete entry.recognizedAs
    entry.readings.clear()
    if (entry.listening) {
      this.#listening -= entry.listening.bytes.length
      entry.listening.bytes.fill(0)
      delete entry.listening
    }
  }
  interrupt() {
    this.#job?.abort()
    this.#job = null
  }
  clearPrivate() {
    this.interrupt()
    for (const entry of this.#entries.values()) this.#forget(entry)
  }
  close() {
    this.interrupt()
    for (const id of this.#entries.keys()) this.drop(id)
  }

  async run<T>(abort: AbortController, work: (signal: AbortSignal) => Promise<T>) {
    if (this.#job || abort.signal.aborted) return null
    this.#job = abort
    try {
      const value = await work(abort.signal)
      return this.#job === abort && !abort.signal.aborted ? value : null
    } finally {
      if (this.#job === abort) this.#job = null
    }
  }

  async process(meter: Gateway, roomId: string, role: Role, id: string,
    target: Language | undefined, speaker: string | undefined, signal: AbortSignal,
    report = new Report(), source?: Entry['language']) {
    const e = this.get(id)
    if (!e || !e.note.process || e.note.speaker || e.from === role) return report.fail('voice', 'consent')
    // Only a deliberate language change may spend another attempt on this clip.
    // Never pass the stored recording to an adapter that wipes its input.
    const hint = source ?? e.recognizedAs ?? e.language
    if (!e.original || e.recognizedAs !== hint) {
      const result = await meter.recognize(roomId, Buffer.from(e.wav), hint, signal, report)
      if (!result || signal.aborted) return null
      let words: Words
      if (typeof result === 'string') {
        if (hint === 'unknown') return report.fail('saaras', 'language')
        words = { transcript: result, language: hint }
      } else words = result
      this.#forget(e)
      e.recognizedAs = hint
      e.original = words
    }
    const { transcript, language } = e.original
    if (!target) return e.original
    let text = language === target ? transcript : e.readings.get(target)
    if (!text) {
      const result = await meter.translate(roomId, { source: language, input: transcript, target }, signal, report)
      if (!result || signal.aborted) return null
      e.readings.set(target, result)
      text = result
    }
    if (!speaker) return { transcript, language, target, text }
    const key = target + '/' + speaker
    if (e.listening?.key === key) return e.listening.bytes
    const pcm = await meter.speak({ roomId, text, language: target, voice: speaker }, signal, undefined, true, report)
    if (!pcm || signal.aborted) return null
    const bytes = speechWave(pcm)
    if (e.listening) {
      this.#listening -= e.listening.bytes.length
      e.listening.bytes.fill(0)
      delete e.listening
    }
    // Only one private rendition per note and at most 2 MiB per conversation.
    if (this.#listening + bytes.length <= 2 * 1024 * 1024) {
      e.listening = { key, bytes }
      this.#listening += bytes.length
    }
    return bytes
  }
}
