import type { Language } from './languages.ts'
import { examples, hasLocalExamples } from './local-examples.ts'
import type { Form } from './ideas.ts'

// Only offer concrete preferences for everyday choices explicitly present in
// the question. Never interpolate arbitrary transcript words into a reply.
const nouns = [
  ['tea', 'ಚಹಾ', 'ചായ'], ['coffee', 'ಕಾಫಿ', 'കാപ്പി'], ['water', 'ನೀರು', 'വെള്ളം'],
  ['milk', 'ಹಾಲು', 'പാൽ'], ['juice', 'ಜ್ಯೂಸ್', 'ജ്യൂസ്'], ['rice', 'ಅನ್ನ', 'ചോറ്'],
  ['roti', 'ರೊಟ್ಟಿ', 'റൊട്ടി'], ['dosa', 'ದೋಸೆ', 'ദോശ'], ['idli', 'ಇಡ್ಲಿ', 'ഇഡ്ഡലി'],
  ['fruit', 'ಹಣ್ಣು', 'പഴം'], ['soup', 'ಸೂಪ್', 'സൂപ്പ്'], ['bread', 'ಬ್ರೆಡ್', 'ബ്രെഡ്'],
  ['red', 'ಕೆಂಪು', 'ചുവപ്പ്'], ['blue', 'ನೀಲಿ', 'നീല'], ['green', 'ಹಸಿರು', 'പച്ച'],
  ['yellow', 'ಹಳದಿ', 'മഞ്ഞ'], ['black', 'ಕಪ್ಪು', 'കറുപ്പ്'], ['white', 'ಬಿಳಿ', 'വെള്ള'],
  ['music', 'ಸಂಗೀತ', 'സംഗീതം'], ['books', 'ಪುಸ್ತಕಗಳು', 'പുസ്തകങ്ങൾ'],
  ['bus', 'ಬಸ್', 'ബസ്'], ['train', 'ರೈಲು', 'ട്രെയിൻ'], ['car', 'ಕಾರು', 'കാർ'],
] as const
const column = { 'en-IN': 0, 'kn-IN': 1, 'ml-IN': 2 } as const
const phrases = {
  'en-IN': {
    greeting: [['Hello!', 'Hi!', 'Hello.'], ['How are you?', 'How is your day?']],
    details: ['Could you tell me more?', 'Can you explain a little more?'],
    example: ['Could you give an example?', 'Can you give me an example?'],
    time: ['What time did you have in mind?', 'Which day do you mean?'],
    place: ['Which place do you mean?', 'Is there a landmark nearby?'],
    choices: ['What are the options?', 'What choices do I have?'],
    other: ['Anything else?', 'What else is there?'],
    decline: ['No, thank you.', 'No thanks.'],
    patterns: ['_.', '_, please.', '_ please.', '_ would be nice.', 'Could I have _?'],
  },
  'kn-IN': {
    greeting: [['ನಮಸ್ಕಾರ!', 'ನಮಸ್ಕಾರ.', 'ಹಲೋ!'], ['ಹೇಗಿದ್ದೀರಿ?', 'ನೀವು ಹೇಗಿದ್ದೀರಿ?']],
    details: ['ಇನ್ನಷ್ಟು ಹೇಳುತ್ತೀರಾ?', 'ಸ್ವಲ್ಪ ಹೆಚ್ಚು ವಿವರಿಸುತ್ತೀರಾ?'],
    example: ['ಉದಾಹರಣೆ ಕೊಡುತ್ತೀರಾ?', 'ಒಂದು ಉದಾಹರಣೆ ಕೊಡುತ್ತೀರಾ?'],
    time: ['ಯಾವ ಸಮಯ ಯೋಚಿಸಿದ್ದೀರಿ?', 'ಯಾವ ದಿನದ ಬಗ್ಗೆ ಕೇಳುತ್ತಿದ್ದೀರಿ?'],
    place: ['ಯಾವ ಸ್ಥಳದ ಬಗ್ಗೆ ಕೇಳುತ್ತಿದ್ದೀರಿ?', 'ಹತ್ತಿರದಲ್ಲಿ ಯಾವುದಾದರೂ ಗುರುತಿದೆಯೇ?'],
    choices: ['ಆಯ್ಕೆಗಳು ಯಾವುವು?', 'ಯಾವ ಆಯ್ಕೆಗಳಿವೆ?'],
    other: ['ಬೇರೆ ಏನಾದರೂ ಇದೆಯೇ?', 'ಬೇರೆ ಏನಿದೆ?'],
    decline: ['ಬೇಡ, ಧನ್ಯವಾದಗಳು.', 'ಬೇಡ, ಧನ್ಯವಾದ.'],
    patterns: ['_.', '_ ಬೇಕು.', '_ ಸಾಕು.', '_ ಕೊಡುತ್ತೀರಾ?', '_ ಸಿಗುತ್ತದೆಯೇ?'],
  },
  'ml-IN': {
    greeting: [['നമസ്കാരം!', 'നമസ്കാരം.', 'ഹലോ!'], ['സുഖമാണോ?', 'എങ്ങനെയുണ്ട്?']],
    details: ['കുറച്ചുകൂടി പറയാമോ?', 'ഒന്നു കൂടി വിശദമാക്കാമോ?'],
    example: ['ഒരു ഉദാഹരണം പറയാമോ?', 'ഉദാഹരണം തരാമോ?'],
    time: ['ഏത് സമയമാണ് ഉദ്ദേശിച്ചത്?', 'ഏത് ദിവസത്തെ കാര്യമാണ്?'],
    place: ['ഏത് സ്ഥലമാണ് ഉദ്ദേശിച്ചത്?', 'അടുത്ത് തിരിച്ചറിയാവുന്ന എന്തെങ്കിലും ഉണ്ടോ?'],
    choices: ['എന്തൊക്കെ തിരഞ്ഞെടുക്കാം?', 'എന്തൊക്കെയുണ്ട്?'],
    other: ['വേറെ എന്തെങ്കിലും ഉണ്ടോ?', 'വേറെ എന്തുണ്ട്?'],
    decline: ['വേണ്ട, നന്ദി.', 'വേണ്ട, നന്ദി!'],
    patterns: ['_.', '_ മതി.', '_ വേണം.', '_ തരാമോ?', '_ കിട്ടുമോ?'],
  },
}
const framing = /^(?:would|you|like|do|want|prefer|some|please|or|which|one|what|colour|color|drink|have|ಅಥವಾ|ಅಥವ|ಬೇಕಾ|ಬೇಕೇ|ನಿಮಗೆ|ಯಾವುದು|ಯಾವ|അതോ|അല്ലെങ്കിൽ|വേണോ|വേണമോ|നിനക്ക്|നിങ്ങൾക്ക്|ഏത്|ഏതാണ്)$/iu

function offered(question: string, language: keyof typeof column) {
  const q = question.trim().normalize('NFC')
  const [tea, coffee] = nouns
  for (const row of Object.values(examples)) {
    if (q === row.alternatives.normalize('NFC')) return [tea[column[language]], coffee[column[language]]]
    if (q === row.drink.normalize('NFC')) return [tea[column[language]]]
  }
  const terms = new Set<string>()
  const words = question.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? []
  for (const word of words) {
    if (framing.test(word)) continue
    const noun = nouns.find(row => row.some(value => word === value ||
      word === value + 'ಯೋ' || word === value + 'യോ' || word === value + 'വോ' ||
      word === value.replace(/್$/u, '') + 'ೋ' || word === value.replace(/്$/u, '') + 'ോ'))
    if (!noun) return []
    terms.add(noun[column[language]])
  }
  return [...terms]
}

export type Plan = {
  groups: string[][]
  required: number
  wording?: { terms: string[]; patterns: string[] }
}
export function asksToVisit(text: string) {
  const q = text.trim().normalize('NFC')
  if (Object.values(examples).some(p => [p.sundayQuestion, p.visitQuestion].some(v => v.normalize('NFC') === q))) return true
  return /\b(?:can|shall|may) i (?:come|visit)\b|ಬರಲಾ|ಬರಲಿ|വരട്ടേ|വരാമോ/iu.test(text)
}

function localPhrases(language: keyof typeof examples) {
  const p = examples[language]
  return {
    greeting: [[p.hello], [p.greeting]], details: [p.details], example: [p.example],
    time: [p.time, p.day], place: [p.place], choices: [p.choices],
    other: [p.other], decline: [p.decline], patterns: ['_.'],
  }
}

export function planFor(question: string, language: Language, form: Form): Plan | null {
  const p = hasLocalExamples(language) ? localPhrases(language) : phrases[language]
  if (form === 'unclear') return null
  if (form === 'greeting') return { groups: p.greeting, required: 0 }
  if (form === 'open') {
    const context = /\bwhen\b|ಯಾವಾಗ|എപ്പോൾ|എപ്പോഴ/iu.test(question) ? p.time
      : /\bwhere\b|ಎಲ್ಲಿ|എവിടെ/iu.test(question) ? p.place : p.example
    return { groups: [p.details, context], required: 0 }
  }
  // A visit can invite a question about time, never automatic assent to a day.
  if (form === 'yes_no' && asksToVisit(question)) return { groups: [[p.time[0]!], p.details], required: 0 }
  let terms: string[]
  if (hasLocalExamples(language)) {
    const { tea, coffee } = examples[language]
    const found = offered(question, 'en-IN')
    terms = found.every(term => term === 'tea' || term === 'coffee')
      ? found.map(term => term === 'tea' ? tea : coffee) : []
  } else terms = offered(question, language)
  if (form === 'alternatives' && terms.length !== 2) return null
  if (form === 'yes_no' && terms.length !== 1) return { groups: [p.details, p.choices], required: 0 }
  const groups = terms.map(term => p.patterns.map(pattern => {
    const line = pattern.replace('_', term)
    return line[0]!.toUpperCase() + line.slice(1)
  }))
  if (form === 'yes_no') groups.push(p.decline)
  groups.push(p.other)
  return { groups, required: 2, wording: { terms, patterns: p.patterns } }
}
