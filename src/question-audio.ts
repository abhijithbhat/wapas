// The browser decodes its native container locally. Only this fixed PCM format
// can cross the upload boundary, so duration is a sample count, never a claim.
export const questionRate = 16_000
export const questionSeconds = 15
export const maxQuestionFrames = questionRate * questionSeconds
export const maxQuestionBytes = 44 + 2 * maxQuestionFrames

export function questionWave(samples: Float32Array) {
  const frames = Math.min(samples.length, maxQuestionFrames)
  const bytes = new Uint8Array(44 + 2 * frames)
  const view = new DataView(bytes.buffer)
  const encoder = new TextEncoder()
  bytes.set(encoder.encode('RIFF'), 0)
  view.setUint32(4, bytes.length - 8, true)
  bytes.set(encoder.encode('WAVEfmt '), 8)
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, questionRate, true)
  view.setUint32(28, 2 * questionRate, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  bytes.set(encoder.encode('data'), 36)
  view.setUint32(40, frames * 2, true)
  for (let i = 0; i < frames; i++) {
    view.setInt16(44 + 2 * i, Math.round(Math.max(-1, Math.min(1, samples[i]!)) * 32767), true)
  }
  return bytes
}

export function audibleQuestion(bytes: Uint8Array) {
  if (bytes.length < 44 + questionRate / 5 || bytes.length > maxQuestionBytes || bytes.length % 2) return false
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let audible = 0
  for (let i = 44; i < bytes.length; i += 2) {
    if (Math.abs(data.getInt16(i, true)) >= 32 && ++audible >= 80) return true
  }
  return false
}
