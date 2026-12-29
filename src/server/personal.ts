import { closeSync, constants, fstatSync, lstatSync, openSync, readSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Review } from '../room.ts'
import { parseWave, readAudioResponse, samples } from './audio.ts'

const maxFile = 1_500_000
const endpoint = 'https://api.sarvam.ai/voices/clone'
declare const validated: unique symbol
export type Reference = Buffer & { readonly [validated]: true }

function check(ok: boolean) {
  if (!ok) throw new Error('Personal voice unavailable')
}

// The interactive operator supplies a single private local file. No path, URL,
// voice identifier or file content is accepted from either browser.
export function readOwnerReference() {
  const dir = join(homedir(), '.wapas')
  const folder = lstatSync(dir)
  const uid = process.getuid?.()
  check(folder.isDirectory() && folder.uid === uid && (folder.mode & 0o077) === 0)
  const fd = openSync(join(dir, 'owner.wav'), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  let bytes: Buffer | undefined
  try {
    const file = fstatSync(fd)
    check(file.isFile() && file.uid === uid && (file.mode & 0o077) === 0 && file.nlink === 1 &&
      file.size >= 46 && file.size <= maxFile)
    bytes = Buffer.alloc(file.size)
    check(readSync(fd, bytes) === file.size && fstatSync(fd).size === file.size)
    return bytes
  } catch {
    bytes?.fill(0)
    throw new Error('Personal voice unavailable')
  } finally {
    closeSync(fd)
  }
}

// Take ownership of the buffer. Retain only a canonical PCM WAV without tags.
export function prepareReference(bytes: Buffer): Reference {
  try {
    check(bytes.length <= maxFile)
    const { pcm, rate } = parseWave(bytes, [16000, 22050, 24000, 32000, 44100, 48000])
    const frames = pcm.length / 2
    check(frames >= rate * 10 && frames <= rate * 15)
    let audible = 0
    let clipped = 0
    for (let i = 0; i < pcm.length; i += 2) {
      const level = Math.abs(pcm.readInt16LE(i))
      if (level >= 128) audible++
      if (level >= 32760) clipped++
    }
    check(audible >= frames * 0.01 && clipped < frames * 0.01)
    pcm.copy(bytes, 44)
    const length = 44 + pcm.length
    bytes.fill(0, length)
    bytes.writeUInt32LE(length - 8, 4)
    bytes.write('WAVEfmt ', 8)
    bytes.writeUInt32LE(16, 16)
    bytes.writeUInt16LE(1, 20)
    bytes.writeUInt16LE(1, 22)
    bytes.writeUInt32LE(rate, 24)
    bytes.writeUInt32LE(rate * 2, 28)
    bytes.writeUInt16LE(2, 32)
    bytes.writeUInt16LE(16, 34)
    bytes.write('data', 36)
    bytes.writeUInt32LE(pcm.length, 40)
    return bytes.subarray(0, length) as Reference
  } catch {
    bytes.fill(0)
    throw new Error('Personal voice unavailable')
  }
}

export async function clone(send: typeof fetch, key: string, review: Pick<Review, 'language' | 'text'>, reference: Reference, signal: AbortSignal) {
  signal.throwIfAborted()
  const body = new FormData()
  body.set('ref_audio', new Blob([Uint8Array.from(reference)], { type: 'audio/wav' }), 'reference.wav')
  body.set('text', review.text)
  body.set('language_code', review.language)
  const response = await send(endpoint, {
    method: 'POST', redirect: 'error', headers: { 'api-subscription-key': key }, body, signal,
  })
  const data = await readAudioResponse(response, signal)
  // Current example has audio_b64 and a matching deprecated alias.
  check(!('audio' in data) || data.audio === data.audio_b64)
  const pcm = samples(data.audio_b64)
  check(pcm.some(byte => byte !== 0))
  return Uint8Array.from(pcm).buffer
}
