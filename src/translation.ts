import type { Language } from './languages.ts'
import { maxText } from './room.ts'

// Each edge represents a single request with explicit language codes. No pivot.
const routes: Record<Language, readonly Language[]> = {
  'kn-IN': ['ml-IN', 'en-IN'],
  'ml-IN': ['kn-IN', 'en-IN'],
  'en-IN': ['kn-IN', 'ml-IN'],
}
export function direct(source: Language, target: Language) {
  return routes[source]?.includes(target) === true
}

export type Translation = { source: Language; target: Language; input: string }
export type Purpose = 'reading' | 'spoken'
export type Preview = Readonly<{
  language: Language
  text: string
  origin: 'practice' | 'provider' | 'manual' | 'unavailable' | 'loading'
}>
export type Profile = Readonly<{
  label: string
  words: Partial<Record<Language, { address: string; phrases: string[] }>>
}>

type Example = Record<Language, string>
// These same editable, fictional prompts work in all six Practice previews.
export const practiceQuestions: readonly Example[] = [
  { 'en-IN': 'Shall I come on Sunday?', 'kn-IN': 'ನಾನು ಭಾನುವಾರ ಬರಲಾ?', 'ml-IN': 'ഞായറാഴ്ച ഞാൻ വരട്ടേ?' },
  { 'en-IN': 'What about Monday?', 'kn-IN': 'ಸೋಮವಾರ ಹೇಗೆ?', 'ml-IN': 'തിങ്കളാഴ്ച ആയാലോ?' },
]
export const yes = { 'en-IN': 'Yes', 'kn-IN': 'ಹೌದು', 'ml-IN': 'അതെ' }
export const visitQuestion = { 'en-IN': 'Dad, shall I come on Sunday?', 'kn-IN': 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?', 'ml-IN': 'അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ?' }
export const interview = { 'en-IN': 'How did your interview go?', 'kn-IN': 'ನಿನ್ನ ಸಂದರ್ಶನ ಹೇಗಾಯಿತು?', 'ml-IN': 'നിന്റെ ഇന്റർവ്യൂ എങ്ങനെയുണ്ടായിരുന്നു?' }
const no = { 'en-IN': 'No', 'kn-IN': 'ಇಲ್ಲ', 'ml-IN': 'ഇല്ല' }
const examples: Example[] = [
  { 'en-IN': 'You mean Monday after lunch?', 'kn-IN': 'ನೀವು ಹೇಳಿದ್ದು ಸೋಮವಾರ ಊಟದ ನಂತರವೇ?', 'ml-IN': 'തിങ്കളാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷമാണോ ഉദ്ദേശിച്ചത്?' },
  { 'en-IN': 'So I should come on Monday?', 'kn-IN': 'ಹಾಗಾದರೆ ನಾನು ಸೋಮವಾರ ಬರಬೇಕೇ?', 'ml-IN': 'അപ്പോൾ ഞാൻ തിങ്കളാഴ്ച വരണോ?' },
  { 'en-IN': 'I meant Sunday after lunch. Monday is still undecided.', 'kn-IN': 'ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ ಊಟದ ನಂತರ. ಸೋಮವಾರದ ಬಗ್ಗೆ ಇನ್ನೂ ನಿರ್ಧರಿಸಬೇಕಿದೆ.', 'ml-IN': 'ഞായറാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷമാണ് ഉദ്ദേശിച്ചത്. തിങ്കളാഴ്ചയുടെ കാര്യം ഇനിയും തീരുമാനിക്കാനുണ്ട്.' },
  yes, no,
  visitQuestion,
  ...practiceQuestions,
  { 'en-IN': 'Come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬಾ.', 'ml-IN': 'ഞായറാഴ്ച വാ.' },
  { 'en-IN': 'Please come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬನ್ನಿ.', 'ml-IN': 'ഞായറാഴ്ച വരൂ.' },
  { 'en-IN': 'Do not come on Monday.', 'kn-IN': 'ಸೋಮವಾರ ಬರಬೇಡ.', 'ml-IN': 'തിങ്കളാഴ്ച വരരുത്.' },
  { 'en-IN': 'Maya will come on Sunday at 5:30.', 'kn-IN': 'ಮಾಯಾ ಭಾನುವಾರ 5:30ಕ್ಕೆ ಬರುತ್ತಾಳೆ.', 'ml-IN': 'മായ ഞായറാഴ്ച 5:30ന് വരും.' },
  { 'en-IN': 'Maya will not come on Monday at 5:30.', 'kn-IN': 'ಮಾಯಾ ಸೋಮವಾರ 5:30ಕ್ಕೆ ಬರುವುದಿಲ್ಲ.', 'ml-IN': 'മായ തിങ്കളാഴ്ച 5:30ന് വരില്ല.' },
  { 'en-IN': 'Tea?', 'kn-IN': 'ಚಹಾ ಬೇಕೇ?', 'ml-IN': 'ചായ വേണോ?' },
  { 'en-IN': 'Tea is enough.', 'kn-IN': 'ಚಹಾ ಸಾಕು.', 'ml-IN': 'ചായ മതി.' },
  interview,
]
const key = (s: string) => s.normalize('NFC').trim().toLowerCase().replace(/[.!?]+$/, '')
export function practiceTranslation({ input, source, target }: Translation) {
  if (!direct(source, target) || !input.trim()) return null
  return examples.find(row => key(row[source]) === key(input) &&
    row[source].endsWith('?') === input.trim().endsWith('?'))?.[target] ?? null
}

const script = { 'en-IN': /[a-z]/i, 'kn-IN': /[ಅ-ಹ]/u, 'ml-IN': /[അ-ഹ]/u }
const days = [/\bsunday\b|ಭಾನುವಾರ|ഞായറാഴ്ച/iu, /\bmonday\b|ಸೋಮವಾರ|തിങ്കളാഴ്ച/iu]
const negative = /\b(?:no|not|never)\b|n['’]t\b|ಇಲ್ಲ|ಲ್ಲ(?:\s|$)|ಬೇಡ|ಬಾರದು|ഇല്ല|വേണ്ട|രുത്|ില്ല|ല്ല(?:\s|$)/iu
const numbers = (text: string) => text.replace(/[೦-೯൦-൯]/gu, digit =>
  String(digit.charCodeAt(0) - (digit >= '൦' ? 0x0d66 : 0x0ce6)))
  .match(/\p{Nd}+(?:[:./-]\p{Nd}+)*/gu)?.join('|') ?? ''
const unsafe = /[\p{Cc}\p{Surrogate}\p{Bidi_Control}\uFFFD]/u
const bare = (text: string) => key(text).replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '')

// Conservative tripwires, never a claim of semantic equivalence. Even a
// candidate that passes still needs its participant's review before delivery.
export function candidate({ input, source, target }: Translation, text: string) {
  if (!direct(source, target) || !input.trim() || text.length > maxText || unsafe.test(text) ||
      !script[target].test(text) || key(input) === key(text) || numbers(input) !== numbers(text) ||
      (target !== 'kn-IN' && script['kn-IN'].test(text)) ||
      (target !== 'ml-IN' && script['ml-IN'].test(text))) return null
  for (const literal of [yes, no]) {
    if (Object.values(literal).some(word => bare(input) === key(word))) {
      return bare(text) === key(literal[target]) ? text : null
    }
  }
  if ([...days, negative].some(pattern => pattern.test(key(input)) !== pattern.test(key(text)))) return null
  return text
}

// Generated endearments must never become outgoing shortcuts. Participants
// can insert their own approved wording directly in the target editor.
export function hasAddress(text: string, target: Language, profile?: Profile) {
  const normalized = key(text)
  const address = profile?.words[target]?.address.trim()
  return /\b(?:dear|darling|sweetheart|honey|daughter|son|dad|mom|mum)\b|ಮಗಳೇ|ಮಗನೇ|ಕಂದಾ|ಮುದ್ದು|ಅಪ್ಪಾ|ಅಮ್ಮಾ|മോളേ|മോനേ|മകളേ|മകനേ|അച്ഛാ|അമ്മേ/iu.test(normalized) ||
    (!!address && normalized.includes(key(address)))
}
