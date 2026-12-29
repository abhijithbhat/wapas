import type { Page } from '@playwright/test'
import { questionWave } from '../src/question-audio.ts'

// Never use a real input device. The native case creates a disconnected
// Web Audio destination to exercise actual encoding and decoding in each engine.
export async function microphone(page: Page, mode: 'native' | 'stub' | 'denied' | 'unsupported' | 'empty' | 'delayed' = 'stub', frames = 4000) {
  await page.addInitScript(({ mode, bytes }) => {
    const log = () => document.documentElement.dataset
    window.addEventListener('pointerdown', e => { log().pointer = String(e.pointerId) }, true)
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: {
      getUserMedia: async () => {
        log().requested = 'yes'
        if (mode === 'denied') throw new DOMException('denied', 'NotAllowedError')
        if (mode === 'delayed') await new Promise(resolve => window.addEventListener('grant', resolve, { once: true }))
        const context = new AudioContext()
        const destination = context.createMediaStreamDestination()
        const source = context.createOscillator()
        source.connect(destination)
        source.start()
        void context.resume()
        const stream = destination.stream
        const track = stream.getAudioTracks()[0]!
        const stop = track.stop.bind(track)
        log().track = 'live'
        track.stop = () => {
          stop()
          log().track = track.readyState
          source.stop()
          void context.close()
        }
        if (mode === 'native') log().format = ['audio/webm;codecs=opus', 'audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm']
          .find(type => MediaRecorder.isTypeSupported(type)) ?? 'unsupported'
        return stream
      },
    } })
    if (mode === 'native') return
    class FakeRecorder {
      static isTypeSupported(type: string) { return mode !== 'unsupported' && type === 'audio/mp4' }
      state = 'inactive'
      onstop?: () => void
      ondataavailable?: (e: { data: Blob }) => void
      onerror?: () => void
      start() {
        this.state = 'recording'
        window.addEventListener('device-error', () => this.onerror?.(), { once: true })
      }
      stop() {
        this.state = 'inactive'
        setTimeout(() => {
          if (mode !== 'empty') this.ondataavailable?.({ data: new Blob([new Uint8Array(bytes)], { type: 'audio/mp4' }) })
          this.onstop?.()
        }, 0)
      }
    }
    Object.defineProperty(window, 'MediaRecorder', { value: FakeRecorder })
  }, { mode, bytes: Array.from(questionWave(new Float32Array(frames).fill(.1))) })
}
