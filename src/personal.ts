import { detectReplyLanguage } from './detect.ts'
import { languageInfo, speakable, type Language } from './languages.ts'

export const personalLine: Partial<Record<Language, string>> & Record<'kn-IN' | 'ml-IN' | 'en-IN', string> = {
  'kn-IN': 'ಭಾನುವಾರ ಬನ್ನಿ.',
  'ml-IN': 'ഞായറാഴ്ച വരൂ.',
  'en-IN': 'Come on Sunday.',
}

// Be conservative for the beta. A script check cannot prove intelligibility.
export function personalText(language: Language, text: string) {
  if (!personalLine[language] || !speakable(text)) return false
  const { script } = languageInfo(language)
  const letters = text.match(/\p{L}/gu)
  if (!letters || !letters.every(letter => script.test(letter))) return false
  const detected = detectReplyLanguage(text)
  return !detected || detected === language
}
