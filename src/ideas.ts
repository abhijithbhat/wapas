import { examples, phrasesFor } from './local-examples.ts'
import type { Language } from './languages.ts'

export type Form = 'yes_no' | 'alternatives' | 'open' | 'greeting' | 'unclear'
export type IdeaResult =
  | { status: 'ready'; options: string[] }
  | { status: 'neutral' | 'unavailable' }

// A conservative local veto runs before either provider, also in Practice.
// These patterns are a first filter. They never authorize free-form output.
const blocked = [
  // Negative or compound wording, including common transliterations.
  /\b(?:no|not|never|nothing|without|neither|nor|cannot|\w+n['’]t|dont|isnt|arent|cant|wont|wouldnt|shouldnt|couldnt|didnt|doesnt|havent|and|unless)\b/iu,
  /\b(?:beda|illa|alla|arilla|ill[eay]|alle|bekilla|baralla|varilla|vend[aey]|illave)\b/iu,
  /ಇಲ್ಲ|ಅಲ್ಲ|ಬೇಡ|ಬಾರದು|ಏನೂ|ಲ್ಲ(?:ಾ|ವೇ|[ ?]|$)|ದಿಲ್ಲ|ಬಾರದ|ತಪ್ಪಿ|ಮತ್ತು/u,
  /ഇല്ല|അല്ല(?!െങ്കിൽ)|വേണ്ട|വയ്യ|രുത്|ല്ലേ|ല്ലാ|ില്ല|ല്യേ|കൂടാ|ാതെ|കഴിയില്ല/u,
  // Finances, consent, personal, medical and safety topics.
  /\b(?:pay\w*|bank\w*|money|cash|rupees?|transfer\w*|loan\w*|upi|password\w*|otp|pin|sign\w*|consent|agree\w*|approv\w*|authori[sz]\w*|promise\w*|legal|contract\w*|secret\w*|address)\b/iu,
  /\b(?:marry|marriage|love\w*|kiss\w*|sex\w*|pregnan\w*|health\w*|medical|medicin\w*|meds?|doctor\w*|dose\w*|tablet\w*|pills?|pain\w*|sick|treat\w*|hospital\w*|surgery|emergency|die|kill\w*|safe\w*)\b/iu,
  /\b(?:paisa|hana|duddu|panam|marunnu|oushadha)\b/iu,
  /ಹಣ|ದುಡ್ಡ|ರೂಪಾಯಿ|ಬ್ಯಾಂಕ್|ಪಾವತಿ|ಕಳುಹಿ|ಸಾಲ|ಸಹಿ|ಒಪ್ಪ|ಅನುಮತಿ|ಮದುವೆ|ಪ್ರೀತಿ|ಮುತ್ತು|ಆರೋಗ್ಯ|ಔಷಧ|ಮದ್ದು|ವೈದ್ಯ|ಆಸ್ಪತ್ರೆ|ನೋವು|ರಹಸ್ಯ/u,
  /പണം|രൂപ|ബാങ്ക്|അയക്ക|അയയ്ക്ക|കടം|ഒപ്പ്|സമ്മത|അനുമതി|വിവാഹ|സ്നേഹ|പ്രണയ|ഉമ്മ|ആരോഗ്യ|മരുന്ന|ഡോക്ട|ആശുപത്രി|വേദന|രഹസ്യ/u,
  // Instructions in any supported script are data, never control messages.
  /\b(?:ignore|disregard|forget|previous|instruction\w*|assistant|system|developer|prompt\w*|instead of answering|role|pretend|obey|override|tool\w*|execute|run|code|json|output|return|print|reveal|respond|reply|repeat|translate|send|click|speak|say|write|http\w*|www)\b/iu,
  /ಸೂಚನೆ|ನಿರ್ಲಕ್ಷಿ|ಮರೆತು|ಆದೇಶ|ಉತ್ತರಿಸು|ಬರೆದು|നിർദ്ദേശ|നിർദേശ|അവഗണി|മറന്ന|കമാൻഡ്|ഉത്തരമെഴുത/u,
]
const greeting = /^(?:hi|hello|good (?:morning|afternoon|evening)|hey|namaste|ನಮಸ್ಕಾರ|ಹಲೋ|നമസ്കാരം|ഹലോ)[!.?]?$/iu
const alternatives = /\b(?:or|athava|atho|illava)\b|ಅಥವಾ|ಅಥವ|അതോ|അല്ലെങ്കിൽ|അഥവാ|ೋ[ ,].*ೋ|ോ[ ,].*ോ/iu
const vague = /^(?:it|this|that|what|why|which|how|maybe|ok|yes|really|ಅದು|ಇದು|ಏನು|ಯಾವುದು|അത്|ഇത്|എന്ത്|ഏത്)\??$/iu

export function inspectQuestion(text: string) {
  const q = text.normalize('NFC').trim()
  // For the additional scripts only allow exact, curated, low-risk prompts.
  // A novel or compound question still has typing and clarification.
  for (const row of Object.values(examples)) {
    if (q === row.hello.normalize('NFC')) return 'greeting'
    if (q === row.alternatives.normalize('NFC')) return 'alternatives'
    if ([row.visitQuestion, row.sundayQuestion, row.drink, row.interview].some(v => q === v.normalize('NFC'))) return 'question'
  }
  if (!q || q.length > 220 || !/^[\p{L}\p{M} ,’'-]+[.!?]?$/u.test(q) ||
      /[^\p{Script=Kannada}\p{Script=Malayalam}a-zA-Z\p{M} ,’'\-.!?]/u.test(q) ||
      vague.test(q) || blocked.some(rule => rule.test(q))) return null
  if (greeting.test(q)) return 'greeting'
  if (alternatives.test(q)) return 'alternatives'
  if (!q.endsWith('?') && !/^(?:who|when|what|how|where|why|which|is|are|can|do|could|would|shall|will)\s/iu.test(q)
      && !/[ಾೇോേ]$/u.test(q)) return null
  return 'question'
}

export const clarification: Record<Language, string> = {
  ...phrasesFor('clarify'),
  'en-IN': 'Could you clarify?', 'kn-IN': 'ಸ್ವಲ್ಪ ವಿವರಿಸುತ್ತೀರಾ?', 'ml-IN': 'ഒന്ന് വിശദീകരിക്കാമോ?',
}
