import { audibleQuestion, questionRate, questionSeconds, questionWave } from '../question-audio.ts'

const formats = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm']
const maxEncoded = 2_000_000
export type CaptureError = 'insecure' | 'unsupported' | 'denied' | 'empty' | 'unavailable'

export function microphone() {
  if (!window.isSecureContext || (location.protocol !== 'https:' &&
      !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))) return 'insecure'
  if (!navigator.mediaDevices?.getUserMedia || typeof OfflineAudioContext === 'undefined' ||
      typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return 'unsupported'
  return formats.find(type => MediaRecorder.isTypeSupported(type)) ?? 'unsupported'
}

// Request only on a deliberate gesture. A permission prompt can resolve even
// after release, page hide or unmount, so check again before using the stream.
export async function capture(mimeType: string, abort: AbortSignal, release: AbortSignal,
  started: () => void, stopped: () => void) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true }, video: false,
  })
  const tracks = stream.getTracks()
  const chunks: Blob[] = []
  try {
    abort.throwIfAborted()
    release.throwIfAborted()
    if (document.hidden || !stream.getAudioTracks().some(track => track.readyState === 'live')) throw new Error()
    const recorder = new MediaRecorder(stream, { mimeType })
    await new Promise<void>((resolve, reject) => {
      let size = 0
      let finishing = false
      let timer: number
      function closeTracks() {
        for (const track of tracks) {
          track.removeEventListener('ended', fail)
          if (track.readyState !== 'ended') track.stop()
        }
      }
      function cleanup() {
        window.clearTimeout(timer)
        abort.removeEventListener('abort', fail)
        release.removeEventListener('abort', stop)
        closeTracks()
        recorder.ondataavailable = recorder.onstop = recorder.onerror = null
      }
      function fail() {
        cleanup()
        if (recorder.state !== 'inactive') {
          try { recorder.stop() } catch { /* All tracks are already closed. */ }
        }
        reject(new Error())
      }
      function stop() {
        if (finishing) return
        finishing = true
        window.clearTimeout(timer)
        try {
          recorder.stop()
          closeTracks()
          stopped()
          timer = window.setTimeout(fail, 3000)
        } catch { fail() }
      }
      recorder.onerror = fail
      recorder.ondataavailable = ({ data }) => {
        if (!data.size) return
        size += data.size
        const format = (data.type || recorder.mimeType).split(';')[0]?.toLowerCase()
        if (size > maxEncoded || (format !== 'audio/mp4' && format !== 'audio/webm')) return fail()
        chunks.push(data)
      }
      recorder.onstop = () => {
        cleanup()
        if (finishing) resolve()
        else reject(new Error())
      }
      abort.addEventListener('abort', fail, { once: true })
      release.addEventListener('abort', stop, { once: true })
      for (const track of tracks) track.addEventListener('ended', fail, { once: true })
      try {
        recorder.start()
        timer = window.setTimeout(stop, questionSeconds * 1000)
        started()
      } catch { fail() }
    })
  } finally {
    for (const track of tracks) if (track.readyState !== 'ended') track.stop()
  }
  abort.throwIfAborted()
  if (!chunks.length) return null
  // Decode the actual recording (including codec padding) after closing the mic.
  // No audio node or recorder is connected to a playback destination.
  const decoder = new OfflineAudioContext(1, 1, questionRate)
  const audio = await decoder.decodeAudioData(await new Blob(chunks).arrayBuffer())
  try {
    abort.throwIfAborted()
    if (audio.sampleRate !== questionRate || audio.duration > questionSeconds + 1) throw new Error()
    const channel = audio.getChannelData(0)
    if (audio.numberOfChannels > 1) {
      const right = audio.getChannelData(1)
      for (let i = 0; i < channel.length; i++) channel[i] = (channel[i]! + right[i]!) / 2
    }
    const bytes = questionWave(channel)
    if (audibleQuestion(bytes)) return bytes
    bytes.fill(0)
    return null
  } finally {
    for (let i = 0; i < audio.numberOfChannels; i++) audio.getChannelData(i).fill(0)
  }
}
