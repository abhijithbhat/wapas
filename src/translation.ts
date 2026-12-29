import { languages, languageInfo, type Language } from './languages.ts'
import { phrasesFor } from './local-examples.ts'
import { maxText } from './room.ts'

// Each edge represents a single request with explicit language codes. No pivot.
const supported = new Set<Language>(languages.map(l => l.code))
export function direct(source: Language, target: Language) {
  return source !== target && supported.has(source) && supported.has(target)
}

export type SpeakerGender = 'Male' | 'Female'
export type Translation = { source: Language; target: Language; input: string; gender?: SpeakerGender }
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
// These same editable, fictional prompts work in all Practice directions.
export const practiceQuestions: readonly Example[] = [
  { ...phrasesFor('sundayQuestion'), 'en-IN': 'Shall I come on Sunday?', 'kn-IN': 'ನಾನು ಭಾನುವಾರ ಬರಲಾ?', 'ml-IN': 'ഞായറാഴ്ച ഞാൻ വരട്ടേ?' },
  { ...phrasesFor('mondayQuestion'), 'en-IN': 'What about Monday?', 'kn-IN': 'ಸೋಮವಾರ ಹೇಗೆ?', 'ml-IN': 'തിങ്കളാഴ്ച ആയാലോ?' },
]
export const yes = { ...phrasesFor('yes'), 'en-IN': 'Yes', 'kn-IN': 'ಹೌದು', 'ml-IN': 'അതെ' }
export const visitQuestion = { ...phrasesFor('visitQuestion'), 'en-IN': 'Dad, shall I come on Sunday?', 'kn-IN': 'ಅಪ್ಪಾ, ನಾನು ಭಾನುವಾರ ಬರಲಾ?', 'ml-IN': 'അച്ഛാ, ഞായറാഴ്ച ഞാൻ വരട്ടേ?' }
export const interview = { ...phrasesFor('interview'), 'en-IN': 'How did your interview go?', 'kn-IN': 'ನಿನ್ನ ಸಂದರ್ಶನ ಹೇಗಾಯಿತು?', 'ml-IN': 'നിന്റെ ഇന്റർവ്യൂ എങ്ങനെയുണ്ടായിരുന്നു?' }
const no = { ...phrasesFor('no'), 'en-IN': 'No', 'kn-IN': 'ಇಲ್ಲ', 'ml-IN': 'ഇല്ല' }
export const practicePhrases: readonly Example[] = [
  { ...phrasesFor('lunchCheck'), 'en-IN': 'You mean Monday after lunch?', 'kn-IN': 'ನೀವು ಹೇಳಿದ್ದು ಸೋಮವಾರ ಊಟದ ನಂತರವೇ?', 'ml-IN': 'തിങ്കളാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷമാണോ ഉദ്ദേശിച്ചത്?' },
  { ...phrasesFor('misheard'), 'en-IN': 'So I should come on Monday?', 'kn-IN': 'ಹಾಗಾದರೆ ನಾನು ಸೋಮವಾರ ಬರಬೇಕೇ?', 'ml-IN': 'അപ്പോൾ ഞാൻ തിങ്കളാഴ്ച വരണോ?' },
  { ...phrasesFor('afterLunch'), 'en-IN': 'I meant Sunday after lunch. Monday is still undecided.', 'kn-IN': 'ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ ಊಟದ ನಂತರ. ಸೋಮವಾರದ ಬಗ್ಗೆ ಇನ್ನೂ ನಿರ್ಧರಿಸಬೇಕಿದೆ.', 'ml-IN': 'ഞായറാഴ്ച ഉച്ചഭക്ഷണത്തിന് ശേഷമാണ് ഉദ്ദേശിച്ചത്. തിങ്കളാഴ്ചയുടെ കാര്യം ഇനിയും തീരുമാനിക്കാനുണ്ട്.' },
  { ...phrasesFor('fix'), 'en-IN': 'I meant Sunday. Monday is still undecided.', 'kn-IN': 'ನಾನು ಹೇಳಿದ್ದು ಭಾನುವಾರ. ಸೋಮವಾರದ ಬಗ್ಗೆ ಇನ್ನೂ ನಿರ್ಧರಿಸಿಲ್ಲ.', 'ml-IN': 'ഞായറാഴ്ചയാണ് ഉദ്ദേശിച്ചത്. തിങ്കളാഴ്ചയുടെ കാര്യം തീരുമാനിച്ചിട്ടില്ല.' },
  { ...phrasesFor('meaning'), 'en-IN': 'Yes, after lunch.', 'kn-IN': 'ಹೌದು, ಊಟದ ನಂತರ.', 'ml-IN': 'അതെ, ഉച്ചഭക്ഷണത്തിന് ശേഷം.' },
  yes, no,
  visitQuestion,
  ...practiceQuestions,
  { ...phrasesFor('come'), 'en-IN': 'Come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬಾ.', 'ml-IN': 'ഞായറാഴ്ച വാ.' },
  { ...phrasesFor('polite'), 'en-IN': 'Please come on Sunday.', 'kn-IN': 'ಭಾನುವಾರ ಬನ್ನಿ.', 'ml-IN': 'ഞായറാഴ്ച വരൂ.' },
  { ...phrasesFor('declineVisit'), 'en-IN': 'Do not come on Monday.', 'kn-IN': 'ಸೋಮವಾರ ಬರಬೇಡ.', 'ml-IN': 'തിങ്കളാഴ്ച വരരുത്.' },
  { ...phrasesFor('positive'), 'en-IN': 'Maya will come on Sunday at 5:30.', 'kn-IN': 'ಮಾಯಾ ಭಾನುವಾರ 5:30ಕ್ಕೆ ಬರುತ್ತಾಳೆ.', 'ml-IN': 'മായ ഞായറാഴ്ച 5:30ന് വരും.' },
  { ...phrasesFor('negative'), 'en-IN': 'Maya will not come on Monday at 5:30.', 'kn-IN': 'ಮಾಯಾ ಸೋಮವಾರ 5:30ಕ್ಕೆ ಬರುವುದಿಲ್ಲ.', 'ml-IN': 'മായ തിങ്കളാഴ്ച 5:30ന് വരില്ല.' },
  { ...phrasesFor('drink'), 'en-IN': 'Tea?', 'kn-IN': 'ಚಹಾ ಬೇಕೇ?', 'ml-IN': 'ചായ വേണോ?' },
  { ...phrasesFor('enough'), 'en-IN': 'Tea is enough.', 'kn-IN': 'ಚಹಾ ಸಾಕು.', 'ml-IN': 'ചായ മതി.' },
  interview,
]
const key = (s: string) => s.normalize('NFC').trim().toLowerCase().replace(/[.!?।]+$/, '')
export function practiceTranslation({ input, source, target }: Translation) {
  if (!direct(source, target) || !input.trim()) return null
  return practicePhrases.find(row => key(row[source]) === key(input) &&
    row[source].endsWith('?') === input.trim().endsWith('?'))?.[target] ?? null
}

const days = [
  /\bsunday\b|ಭಾನುವಾರ|ഞായറാഴ്ച|रविवार|इतवार|ஞாயிற|ఆదివారం|রবিবার|রোববার|રવિવાર|ਐਤਵਾਰ|ਰਵਿਵਾਰ|ରବିବାର/iu,
  /\bmonday\b|ಸೋಮವಾರ|തിങ്കളാഴ്ച|सोमवार|திங்கள்|திங்கட்|సోమవారం|সোমবার|સોમવાર|ਸੋਮਵਾਰ|ସୋମବାର/iu,
]
const negations = [
  /\b(?:no|not|never|undecided)\b|n['’]t\b/iu,
  /ಇಲ್ಲ|ಲ್ಲ(?:\s|$)|ಬೇಡ|ಬಾರದು|ಇನ್ನೂ ನಿರ್ಧರಿಸಬೇಕಿದೆ/u,
  /ഇല്ല|വേണ്ട|രുത്|ില്ല|ല്ല(?:\s|$)|ഇനിയും തീരുമാനിക്കാനുണ്ട്/u,
  /नही|मत\s|नको|नाही|नका|नये/u,
  /இல்லை|வில்லை|மாட்ட|வேண்டா|வராதே/u,
  /కాదు|లేదు|రాదు|వద్దు/u,
  /না(?:\s|$)|নেই|নি$|নয়/u,
  /નહીં|નથી|નહિ|ન આવ|ના આવ/u,
  /ਨਹੀਂ|ਨਾ ਆ|ਨਾਂ ਆ/u,
  /ନାହିଁ|ନୁହେଁ|ନାହଁ|ନ ଆ/u,
]
const negative = (text: string) => negations.some(pattern => pattern.test(text))

// Decimal digits in these nine Indic blocks all start at offset 0x66.
const numbers = (text: string) => text.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/gu, digit =>
  String((digit.charCodeAt(0) & 0x7f) - 0x66))
  .match(/\p{Nd}+(?:[:./-]\p{Nd}+)*/gu)?.join('|') ?? ''
const unsafe = /[\p{Cc}\p{Surrogate}\p{Bidi_Control}\uFFFD]/u
const bare = (text: string) => key(text).replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu, '')

function inTargetScript(text: string, language: Language) {
  const { script } = languageInfo(language)
  const letters = text.match(/\p{L}/gu) ?? []
  return letters.some(letter => script.test(letter)) &&
    letters.every(letter => script.test(letter) || /\p{Script=Latin}/u.test(letter))
}

// Conservative tripwires, never a claim of semantic equivalence. Even a
// candidate that passes still needs its participant's review before delivery.
export function candidate({ input, source, target }: Translation, text: string) {
  if (!direct(source, target) || !input.trim() || text.length > maxText || unsafe.test(text) ||
      !inTargetScript(text, target) || key(input) === key(text) || numbers(input) !== numbers(text)) return null
  for (const literal of [yes, no]) {
    if (Object.values(literal).some(word => bare(input) === key(word))) {
      return bare(text) === key(literal[target]) ? text : null
    }
  }
  const original = key(input)
  const translated = key(text)
  if (negative(original) !== negative(translated) ||
      days.some(pattern => pattern.test(original) !== pattern.test(translated))) return null
  return text
}

// Generated endearments must never become outgoing shortcuts. Participants
// can insert their own approved wording directly in the target editor.
export function hasAddress(text: string, target: Language, profile?: Profile) {
  const normalized = key(text)
  const address = profile?.words[target]?.address.trim()
  return /\b(?:dear|darling|sweetheart|honey|daughter|son|dad|mom|mum)\b|ಮಗಳೇ|ಮಗನೇ|ಕಂದಾ|ಮುದ್ದು|ಅಪ್ಪಾ|ಅಮ್ಮಾ|മോളേ|മോനേ|മകളേ|മകനേ|അച്ഛാ|അമ്മേ|पापा|पिताजी|बेट[ाी]|माँ|आई|बाबा|அப்பா|அம்மா|மகளே|నాన్న|అమ్మ|বাবা|মেয়ে|પપ્પા|દીકરી|ਪਾਪਾ|ਧੀਏ|ବାପା|ଝିଅ/iu.test(normalized) ||
    (!!address && normalized.includes(key(address)))
}
