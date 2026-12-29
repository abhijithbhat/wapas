import { ProviderError } from './diagnostics.ts'
import { languages, type Language } from '../languages.ts'
import { audibleQuestion, maxQuestionBytes, questionRate, questionSeconds } from '../question-audio.ts'
import { maxText } from '../room.ts'
import { parseWave, readAudioResponse } from './audio.ts'

// Reject alternate chunks, extra tracks, metadata and forged duration headers.
// Validate before reserving any credit. Release both mutable copies promptly.
export function questionFile(wav: Buffer, language: Language | 'unknown') {
  try {
    if ((language !== 'unknown' && !languages.some(l => l.code === language)) || wav.length > maxQuestionBytes) return null
    const { pcm, rate } = parseWave(wav, [questionRate])
    if (wav.readUInt32LE(16) !== 16 || pcm.length + 44 !== wav.length ||
        pcm.length > rate * 2 * questionSeconds || !audibleQuestion(wav)) return null
    const copy = Uint8Array.from(wav)
    try { return new Blob([copy], { type: 'audio/wav' }) }
    finally { copy.fill(0) }
  } catch { return null }
  finally { wav.fill(0) }
}

export async function transcribe(send: typeof fetch, key: string, file: Blob, language: Language | 'unknown', signal: AbortSignal) {
  signal.throwIfAborted()
  const body = new FormData()
  body.set('file', file, 'question.wav')
  body.set('model', 'saaras:v4')
  body.set('language_code', language)
  body.set('mode', language === 'en-IN' ? 'transcribe' : 'codemix')
  const response = await send('https://api.sarvam.ai/speech-to-text', {
    method: 'POST', redirect: 'error', headers: { 'api-subscription-key': key }, body, signal,
  })
  const { transcript, language_code } = await readAudioResponse(response, signal, 32_768)
  if (typeof transcript === 'string' && !transcript.trim()) throw new ProviderError('empty', 200)
  if (typeof transcript !== 'string' || transcript.length > maxText ||
      /\p{Surrogate}/u.test(transcript) || transcript.includes('\0')) throw new ProviderError('response', 200)
  if (language === 'unknown') {
    const detected = languages.find(l => l.code === language_code)
    if (!detected) throw new ProviderError('language', 200)
    return { transcript, language: detected.code }
  }
  return transcript
}
