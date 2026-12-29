import type { Review } from '../room.ts'
import { ProviderError } from './diagnostics.ts'
import { sampleRate, speakable, stockVoice } from '../languages.ts'
import { readAudioResponse, samples } from './audio.ts'

const endpoint = 'https://api.sarvam.ai/text-to-speech'

export function requestBody({ language, text, voice }: Pick<Review, 'language' | 'text' | 'voice'>, listening = false) {
  const speaker = stockVoice(language, voice)?.speaker
  // A received 15-second recording can be longer than a short outgoing reply.
  // Allow one bounded reading, never split or silently truncate it.
  const valid = listening
    ? text.trim() && !/\p{Surrogate}/u.test(text) && [...text].length <= 240 && Buffer.byteLength(text) <= 720
    : speakable(text)
  if (!speaker || !valid) return null
  const body = JSON.stringify({
    model: 'bulbul:v4-flash', text, language_code: language, speaker,
    output_audio_codec: 'wav', speech_sample_rate: sampleRate,
  })
  return Buffer.byteLength(body) <= 1024 ? body : null
}

// Only PCM samples cross the socket. Drop request IDs, WAV metadata and error bodies.
export async function convert(send: typeof fetch, key: string, body: string, signal: AbortSignal) {
  const response = await send(endpoint, {
    method: 'POST', redirect: 'error', signal,
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body,
  })
  const { audios } = await readAudioResponse(response, signal)
  if (!Array.isArray(audios) || !audios.length || audios.length > 16) throw new ProviderError('response', 200)
  try {
    const pcm = Buffer.concat(audios.map(samples))
    return Uint8Array.from(pcm).buffer
  } catch { throw new ProviderError('response', 200) }
}
