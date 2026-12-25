export async function readJsonResponse(response: Response, signal: AbortSignal, limit: number) {
  if (response.status !== 200 || !response.body ||
      Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel()
    throw new Error('Response unavailable')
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
      if (size > limit) throw new Error('Response too large')
      chunks.push(value)
    }
  } finally { await reader.cancel() }
  const data: unknown = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Invalid response')
  return data as Record<string, unknown>
}
