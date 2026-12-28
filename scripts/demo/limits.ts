// Additional restrictions for this single recording. The real gateway still
// enforces room identity, one request at a time, expiry and the five reservations.
export const lines = {
  question: 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?',
  monday: 'Actually, should I come on Monday instead?',
  reply: 'ಹೌದು, ಊಟದ ನಂತರ.',
  check: 'You mean Monday after lunch?',
  fix: 'I meant Sunday after lunch. Monday is still undecided.',
}

const endpoints = [
  ['/speech-to-text', 'Saaras', 'saaras:v4'],
  ['/translate', 'Translate', 'sarvam-translate:v1'],
  ['/v2/systemone', 'Prism', 'sarvam-prism'],
  ['/v2/chat/completions', '105B', 'sarvam-105b'],
  ['/text-to-speech', 'Bulbul', 'bulbul:v4-flash'],
] as const

export type Measurement = { product: string; status: number | null; ms: number }
export function metered(transport: typeof fetch, report: (record: Measurement) => void) {
  let index = 0
  const send: typeof fetch = async (url, init) => {
    const next = endpoints[index]
    const speechAfterVeto = index === 3 && url === 'https://api.sarvam.ai/text-to-speech'
    const endpoint = speechAfterVeto ? endpoints[4] : next
    const fail = () => { throw new Error('Outside recorder allowance') }
    if (!endpoint || url !== 'https://api.sarvam.ai' + endpoint[0] ||
        init?.method !== 'POST' || init.redirect !== 'error') return fail()
    const body = init.body
    if (body instanceof FormData) {
      if (index !== 0 || body.get('language_code') !== 'kn-IN' || body.get('model') !== endpoint[2] ||
          body.get('mode') !== 'codemix') return fail()
    } else {
      if (typeof body !== 'string' || !index) return fail()
      const request = JSON.parse(body)
      if (request.model !== endpoint[2]) return fail()
      if (endpoint[1] === 'Translate' && (request.input !== lines.question ||
          request.source_language_code !== 'kn-IN' || request.target_language_code !== 'ml-IN')) return fail()
      if (endpoint[1] === 'Prism' && request.state !== lines.question) return fail()
      if (endpoint[1] === '105B' && (request.messages?.[1]?.content !== JSON.stringify({ question: lines.question }) ||
          request.max_tokens !== 256)) return fail()
      if (endpoint[1] === 'Bulbul' && (request.text !== lines.reply || request.language_code !== 'kn-IN' ||
          request.speaker !== 'chaitra_kn_conversation')) return fail()
    }
    index = speechAfterVeto ? endpoints.length : index + 1
    const start = performance.now()
    let status = null
    try {
      const response = await transport(url, init)
      status = response.status
      return response
    } finally {
      // Time to response headers, independent of parsing, display and playback.
      report({ product: endpoint[1], status, ms: Math.round(performance.now() - start) })
    }
  }
  return send
}
