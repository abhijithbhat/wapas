// Short, synthetic PCM fixture. Nothing is loaded from disk or from a provider.
export function wav(frames = 2) {
  const bytes = frames * 2
  const file = Buffer.alloc(44 + bytes)
  file.write('RIFF')
  file.writeUInt32LE(36 + bytes, 4)
  file.write('WAVEfmt ', 8)
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(1, 22)
  file.writeUInt32LE(22050, 24)
  file.writeUInt32LE(44100, 28)
  file.writeUInt16LE(2, 32)
  file.writeUInt16LE(16, 34)
  file.write('data', 36)
  file.writeUInt32LE(bytes, 40)
  if (frames === 2) file.writeInt16LE(10, 44)
  return file.toString('base64')
}

export const success = () => Response.json({ request_id: null, audios: [wav(), wav()] })

export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>(done => { resolve = done })
  return { promise, resolve }
}
