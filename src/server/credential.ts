import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

// Called only during a local operator grant. Production never reads the file.
export function readKey(development: boolean) {
  if (process.env.SARVAM_API_KEY !== undefined || !development) return process.env.SARVAM_API_KEY
  return parseEnv(readFileSync('.env.local', 'utf8')).SARVAM_API_KEY
}
