import type { Review } from '../room.ts'
import { sampleRate, speakable, stockVoice } from '../languages.ts'

const endpoint = 'https://api.sarvam.ai/text-to-speech'
const maxResponse = 1_500_000

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Speech unavailable')
}

export function requestBody({ language, text, voice }: Review) {
  const speaker = stockVoice(language, voice)?.speaker
  if (!speaker || !speakable(text)) return null
  const body = JSON.stringify({
    model: 'bulbul:v4-flash', text, language_code: language, speaker,
    output_audio_codec: 'wav', speech_sample_rate: sampleRate,
  })
  return Buffer.byteLength(body) <= 1024 ? body : null
}

// Accept only the requested format. Walk RIFF chunks so optional metadata is harmless.
function samples(value: unknown) {
  check(typeof value === 'string' && value.length > 0)
  const wav = Buffer.from(value, 'base64')
  check(wav.toString('base64') === value && wav.length >= 46 &&
    wav.toString('latin1', 0, 4) === 'RIFF' && wav.toString('latin1', 8, 12) === 'WAVE' &&
    wav.readUInt32LE(4) === wav.length - 8)
  let format = false
  let pcm: Buffer | undefined
  let offset = 12
  while (offset + 8 <= wav.length) {
    const kind = wav.toString('latin1', offset, offset + 4)
    const length = wav.readUInt32LE(offset + 4)
    offset += 8
    check(offset + length <= wav.length)
    if (kind === 'fmt ') {
      check(!format && length >= 16 && wav.readUInt16LE(offset) === 1 &&
        wav.readUInt16LE(offset + 2) === 1 && wav.readUInt32LE(offset + 4) === sampleRate &&
        wav.readUInt32LE(offset + 8) === sampleRate * 2 && wav.readUInt16LE(offset + 12) === 2 &&
        wav.readUInt16LE(offset + 14) === 16)
      format = true
    } else if (kind === 'data') {
      check(format && !pcm && length > 0 && length % 2 === 0)
      pcm = wav.subarray(offset, offset + length)
    }
    offset += length + length % 2
  }
  check(pcm && offset === wav.length)
  return pcm
}

// Only PCM samples cross the socket. Drop request IDs, WAV metadata and error bodies.
export async function convert(send: typeof fetch, key: string, body: string, signal: AbortSignal) {
  const response = await send(endpoint, {
    method: 'POST', redirect: 'error', signal,
    headers: { 'api-subscription-key': key, 'Content-Type': 'application/json' },
    body,
  })
  if (response.status !== 200 || !response.body ||
      Number(response.headers.get('content-length')) > maxResponse) {
    await response.body?.cancel()
    throw new Error('Speech unavailable')
  }
  const chunks = []
  let size = 0
  const reader = response.body.getReader()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      signal.throwIfAborted()
      size += value.length
      check(size <= maxResponse)
      chunks.push(value)
    }
  } finally { await reader.cancel() }
  const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  check(data && typeof data === 'object' && 'audios' in data && Array.isArray(data.audios) &&
    data.audios.length > 0 && data.audios.length <= 16)
  const pcm = Buffer.concat(data.audios.map(samples))
  return Uint8Array.from(pcm).buffer
}
