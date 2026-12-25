import { sampleRate } from '../languages.ts'

const maxResponse = 1_500_000

function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Speech unavailable')
}

// Accept only the requested format. Walk RIFF chunks so optional metadata is harmless.
export function samples(value: unknown) {
  check(typeof value === 'string' && value.length > 0)
  const wav = Buffer.from(value, 'base64')
  check(wav.toString('base64') === value)
  return parseWave(wav, [sampleRate]).pcm
}

export function parseWave(wav: Buffer, allowedRates: readonly number[]) {
  check(wav.length >= 46 &&
    wav.toString('latin1', 0, 4) === 'RIFF' && wav.toString('latin1', 8, 12) === 'WAVE' &&
    wav.readUInt32LE(4) === wav.length - 8)
  let rate = 0
  let pcm: Buffer | undefined
  let offset = 12
  while (offset + 8 <= wav.length) {
    const kind = wav.toString('latin1', offset, offset + 4)
    const length = wav.readUInt32LE(offset + 4)
    offset += 8
    check(offset + length <= wav.length)
    if (kind === 'fmt ') {
      check(!rate && length >= 16)
      rate = wav.readUInt32LE(offset + 4)
      check(allowedRates.includes(rate) && wav.readUInt16LE(offset) === 1 &&
        wav.readUInt16LE(offset + 2) === 1 &&
        wav.readUInt32LE(offset + 8) === rate * 2 && wav.readUInt16LE(offset + 12) === 2 &&
        wav.readUInt16LE(offset + 14) === 16)
    } else if (kind === 'data') {
      check(rate && !pcm && length > 0 && length % 2 === 0)
      pcm = wav.subarray(offset, offset + length)
    }
    offset += length + length % 2
  }
  check(pcm && offset === wav.length)
  return { pcm, rate }
}

export async function readAudioResponse(response: Response, signal: AbortSignal, limit = maxResponse) {
  if (response.status !== 200 || !response.body ||
      Number(response.headers.get('content-length')) > limit) {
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
      check(size <= limit)
      chunks.push(value)
    }
  } finally { await reader.cancel() }
  const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  check(data && typeof data === 'object' && !Array.isArray(data))
  return data as Record<string, unknown>
}
