import type { Language } from '../languages.ts'
import type { SpeakerGender } from '../translation.ts'
import { questionCopy } from './question-copy.ts'
import { voiceCopy } from '../voice.ts'
import { copy } from './copy.ts'
import { translationCopy } from './translation-copy.ts'

function messages(language: string, timeout: string, rate: string, consent: string,
  form: string, none: string, male: string, female: string, share: string) {
  return { language, timeout, rate, consent, form, none, male, female, share }
}
const help = {
  'en-IN': messages('Choose the spoken language and retry transcription.', 'Timed out. Retry on a stable connection.',
    'Busy. Wait a moment and retry.', 'Check both Live permissions and recording consent.',
    'My wording', 'No preference', 'Masculine', 'Feminine',
    'Translate sends these words, both languages and your choice to Sarvam for one paid request.'),
  'kn-IN': messages('ಮಾತನಾಡಿದ ಭಾಷೆ ಆಯ್ಕೆ ಮಾಡಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', 'ಸಮಯ ಮೀರಿದೆ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    'ಸ್ವಲ್ಪ ಕಾದು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', 'ಇಬ್ಬರ ಲೈವ್ ಮತ್ತು ಧ್ವನಿಮುದ್ರಣ ಅನುಮತಿ ಪರಿಶೀಲಿಸಿ.',
    'ನನ್ನ ಪದಗಳ ರೂಪ', 'ಆದ್ಯತೆ ಇಲ್ಲ', 'ಪುಲ್ಲಿಂಗ', 'ಸ್ತ್ರೀಲಿಂಗ',
    'ಶುಲ್ಕವಿರುವ ಅನುವಾದಕ್ಕಾಗಿ ಈ ಪದಗಳು, ಎರಡೂ ಭಾಷೆಗಳು ಮತ್ತು ನಿಮ್ಮ ಆಯ್ಕೆಯನ್ನು Sarvam ಗೆ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.'),
  'ml-IN': messages('സംസാരിച്ച ഭാഷ തിരഞ്ഞെടുത്ത് വീണ്ടും ശ്രമിക്കുക.', 'സമയം കഴിഞ്ഞു. കണക്ഷൻ പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.',
    'അൽപം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.', 'ഇരുവരുടെയും ലൈവ് അനുമതിയും റെക്കോർഡിങ് സമ്മതവും പരിശോധിക്കുക.',
    'എന്റെ വാക്കുകളുടെ രൂപം', 'മുൻഗണനയില്ല', 'പുല്ലിംഗം', 'സ്ത്രീലിംഗം',
    'പണമടച്ചുള്ള പരിഭാഷയ്ക്ക് ഈ വാക്കുകളും രണ്ട് ഭാഷകളും നിങ്ങളുടെ തിരഞ്ഞെടുപ്പും Sarvam-ലേക്ക് അയയ്ക്കും.'),
  'hi-IN': messages('बोली गई भाषा चुनकर फिर कोशिश करें।', 'समय समाप्त। कनेक्शन जाँचकर फिर कोशिश करें।',
    'थोड़ी देर बाद फिर कोशिश करें।', 'दोनों की लाइव और रिकॉर्डिंग की अनुमति जाँचें।',
    'मेरे शब्दों का रूप', 'कोई प्राथमिकता नहीं', 'पुल्लिंग', 'स्त्रीलिंग',
    'सशुल्क अनुवाद के लिए ये शब्द, दोनों भाषाएँ और आपकी पसंद Sarvam को भेजी जाएँगी।'),
  'ta-IN': messages('பேசிய மொழியைத் தேர்ந்தெடுத்து மீண்டும் முயலவும்.', 'நேரம் முடிந்தது. இணைப்பைச் சரிபார்த்து மீண்டும் முயலவும்.',
    'சிறிது நேரம் கழித்து மீண்டும் முயலவும்.', 'இருவரின் நேரலை மற்றும் பதிவு அனுமதிகளைச் சரிபார்க்கவும்.',
    'என் சொற்களின் வடிவம்', 'விருப்பம் இல்லை', 'ஆண்பால்', 'பெண்பால்',
    'கட்டண மொழிபெயர்ப்புக்கு இந்தச் சொற்கள், இரு மொழிகள் மற்றும் உங்கள் தேர்வு Sarvam-க்கு அனுப்பப்படும்.'),
  'te-IN': messages('మాట్లాడిన భాషను ఎంచుకుని మళ్లీ ప్రయత్నించండి.', 'సమయం ముగిసింది. కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి.',
    'కొద్దిసేపు ఆగి మళ్లీ ప్రయత్నించండి.', 'ఇద్దరి లైవ్ మరియు రికార్డింగ్ అనుమతులు తనిఖీ చేయండి.',
    'నా మాటల రూపం', 'ప్రాధాన్యత లేదు', 'పుంలింగం', 'స్త్రీలింగం',
    'చెల్లింపు అనువాదం కోసం ఈ పదాలు, రెండు భాషలు మరియు మీ ఎంపిక Sarvam కు పంపబడతాయి.'),
  'mr-IN': messages('बोललेली भाषा निवडून पुन्हा प्रयत्न करा.', 'वेळ संपली. जोडणी तपासून पुन्हा प्रयत्न करा.',
    'थोडे थांबून पुन्हा प्रयत्न करा.', 'दोघांची लाइव्ह आणि रेकॉर्डिंग परवानगी तपासा.',
    'माझ्या शब्दांचे रूप', 'पसंती नाही', 'पुल्लिंगी', 'स्त्रीलिंगी',
    'सशुल्क भाषांतरासाठी हे शब्द, दोन्ही भाषा आणि तुमची निवड Sarvam ला पाठवली जाईल.'),
  'bn-IN': messages('কথা বলার ভাষা বেছে আবার চেষ্টা করুন।', 'সময় শেষ। সংযোগ দেখে আবার চেষ্টা করুন।',
    'একটু পরে আবার চেষ্টা করুন।', 'দুজনের লাইভ ও রেকর্ডিংয়ের অনুমতি যাচাই করুন।',
    'আমার কথার ধরন', 'কোনও পছন্দ নেই', 'পুংলিঙ্গ', 'স্ত্রীলিঙ্গ',
    'সশুল্ক অনুবাদের জন্য এই শব্দ, দুটি ভাষা এবং আপনার পছন্দ Sarvam-এ পাঠানো হবে।'),
  'gu-IN': messages('બોલેલી ભાષા પસંદ કરીને ફરી પ્રયાસ કરો.', 'સમય પૂરો થયો. જોડાણ તપાસીને ફરી પ્રયાસ કરો.',
    'થોડી વાર પછી ફરી પ્રયાસ કરો.', 'બંનેની લાઇવ અને રેકોર્ડિંગની મંજૂરી તપાસો.',
    'મારા શબ્દોનું રૂપ', 'કોઈ પસંદગી નથી', 'પુલ્લિંગ', 'સ્ત્રીલિંગ',
    'સશુલ્ક અનુવાદ માટે આ શબ્દો, બંને ભાષાઓ અને તમારી પસંદગી Sarvam ને મોકલાશે.'),
  'pa-IN': messages('ਬੋਲੀ ਗਈ ਭਾਸ਼ਾ ਚੁਣ ਕੇ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।', 'ਸਮਾਂ ਮੁੱਕ ਗਿਆ। ਕਨੈਕਸ਼ਨ ਵੇਖ ਕੇ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
    'ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਮੁੜ ਕੋਸ਼ਿਸ਼ ਕਰੋ।', 'ਦੋਵਾਂ ਦੀ ਲਾਈਵ ਅਤੇ ਰਿਕਾਰਡਿੰਗ ਦੀ ਇਜਾਜ਼ਤ ਵੇਖੋ।',
    'ਮੇਰੇ ਸ਼ਬਦਾਂ ਦਾ ਰੂਪ', 'ਕੋਈ ਤਰਜੀਹ ਨਹੀਂ', 'ਪੁਲਿੰਗ', 'ਇਸਤਰੀ ਲਿੰਗ',
    'ਭੁਗਤਾਨ ਵਾਲੇ ਅਨੁਵਾਦ ਲਈ ਇਹ ਸ਼ਬਦ, ਦੋਵੇਂ ਭਾਸ਼ਾਵਾਂ ਅਤੇ ਤੁਹਾਡੀ ਚੋਣ Sarvam ਨੂੰ ਭੇਜੀ ਜਾਵੇਗੀ।'),
  'od-IN': messages('କହିଥିବା ଭାଷା ବାଛି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'ସମୟ ସରିଗଲା। ସଂଯୋଗ ଯାଞ୍ଚ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    'ଟିକିଏ ଅପେକ୍ଷା କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।', 'ଉଭୟଙ୍କ ଲାଇଭ୍ ଓ ରେକର୍ଡିଂ ଅନୁମତି ଯାଞ୍ଚ କରନ୍ତୁ।',
    'ମୋ ଶବ୍ଦର ରୂପ', 'କୌଣସି ପସନ୍ଦ ନାହିଁ', 'ପୁଲିଙ୍ଗ', 'ସ୍ତ୍ରୀଲିଙ୍ଗ',
    'ସଶୁଳ୍କ ଅନୁବାଦ ପାଇଁ ଏହି ଶବ୍ଦ, ଉଭୟ ଭାଷା ଓ ଆପଣଙ୍କ ପସନ୍ଦ Sarvam କୁ ପଠାଯିବ।'),
}

// The operation can fail earlier than the button the listener selected.
export class VoiceFailure extends Error {
  readonly stage: string | null
  constructor(response: Response) {
    super(response.headers.get('X-Wapas-Issue') ?? '')
    this.stage = response.headers.get('X-Wapas-Stage')
  }
}

function guidance(translation: string, synthesis: string, unsafe: string, service: string) {
  return { translation, synthesis, unsafe, service }
}
const processing = {
  'en-IN': guidance('Translation', 'Synthetic speech', 'Could not verify the meaning. Play the original or ask for different wording.', 'Service unavailable. Retry later or play the original.'),
  'kn-IN': guidance('ಅನುವಾದ', 'ಕೃತಕ ಧ್ವನಿ', 'ಅರ್ಥವನ್ನು ಪರಿಶೀಲಿಸಲಾಗಲಿಲ್ಲ. ಮೂಲ ಧ್ವನಿ ಕೇಳಿ ಅಥವಾ ಬೇರೆ ಪದಗಳಲ್ಲಿ ಹೇಳಲು ಕೇಳಿ.', 'ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಮೂಲ ಧ್ವನಿ ಕೇಳಿ.'),
  'ml-IN': guidance('പരിഭാഷ', 'കൃത്രിമ ശബ്ദം', 'അർത്ഥം ഉറപ്പാക്കാനായില്ല. യഥാർഥ ശബ്ദം കേൾക്കുക അല്ലെങ്കിൽ മാറ്റിപ്പറയാൻ ആവശ്യപ്പെടുക.', 'സേവനം ലഭ്യമല്ല. പിന്നീട് ശ്രമിക്കുക അല്ലെങ്കിൽ യഥാർഥ ശബ്ദം കേൾക്കുക.'),
  'hi-IN': guidance('अनुवाद', 'कृत्रिम आवाज़', 'अर्थ की पुष्टि नहीं हुई। मूल आवाज़ सुनें या दूसरे शब्दों में कहने को कहें।', 'सेवा उपलब्ध नहीं है। बाद में फिर कोशिश करें या मूल आवाज़ सुनें।'),
  'ta-IN': guidance('மொழிபெயர்ப்பு', 'செயற்கைக் குரல்', 'பொருளைச் சரிபார்க்க முடியவில்லை. அசல் குரலைக் கேளுங்கள் அல்லது வேறு சொற்களில் சொல்லச் சொல்லுங்கள்.', 'சேவை கிடைக்கவில்லை. பிறகு முயலவும் அல்லது அசல் குரலைக் கேட்கவும்.'),
  'te-IN': guidance('అనువాదం', 'కృత్రిమ స్వరం', 'అర్థాన్ని నిర్ధారించలేకపోయాం. అసలు స్వరం వినండి లేదా మరోలా చెప్పమని అడగండి.', 'సేవ అందుబాటులో లేదు. తర్వాత ప్రయత్నించండి లేదా అసలు స్వరం వినండి.'),
  'mr-IN': guidance('भाषांतर', 'कृत्रिम आवाज', 'अर्थ तपासता आला नाही. मूळ आवाज ऐका किंवा वेगळ्या शब्दांत सांगायला सांगा.', 'सेवा उपलब्ध नाही. नंतर प्रयत्न करा किंवा मूळ आवाज ऐका.'),
  'bn-IN': guidance('অনুবাদ', 'কৃত্রিম কণ্ঠ', 'অর্থ যাচাই করা যায়নি। আসল কণ্ঠ শুনুন বা অন্যভাবে বলতে বলুন।', 'পরিষেবা পাওয়া যাচ্ছে না। পরে চেষ্টা করুন বা আসল কণ্ঠ শুনুন।'),
  'gu-IN': guidance('અનુવાદ', 'કૃત્રિમ અવાજ', 'અર્થ ચકાસી શકાયો નથી. મૂળ અવાજ સાંભળો અથવા બીજી રીતે કહેવા કહો.', 'સેવા ઉપલબ્ધ નથી. પછી પ્રયાસ કરો અથવા મૂળ અવાજ સાંભળો.'),
  'pa-IN': guidance('ਅਨੁਵਾਦ', 'ਬਣਾਵਟੀ ਆਵਾਜ਼', 'ਅਰਥ ਦੀ ਪੁਸ਼ਟੀ ਨਹੀਂ ਹੋਈ। ਅਸਲ ਆਵਾਜ਼ ਸੁਣੋ ਜਾਂ ਹੋਰ ਸ਼ਬਦਾਂ ਵਿੱਚ ਕਹਿਣ ਲਈ ਕਹੋ।', 'ਸੇਵਾ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਬਾਅਦ ਵਿੱਚ ਕੋਸ਼ਿਸ਼ ਕਰੋ ਜਾਂ ਅਸਲ ਆਵਾਜ਼ ਸੁਣੋ।'),
  'od-IN': guidance('ଅନୁବାଦ', 'କୃତ୍ରିମ ସ୍ୱର', 'ଅର୍ଥ ଯାଞ୍ଚ ହୋଇପାରିଲା ନାହିଁ। ମୂଳ ସ୍ୱର ଶୁଣନ୍ତୁ କିମ୍ବା ଅନ୍ୟ ଭାବେ କହିବାକୁ କୁହନ୍ତୁ।', 'ସେବା ଉପଲବ୍ଧ ନାହିଁ। ପରେ ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ମୂଳ ସ୍ୱର ଶୁଣନ୍ତୁ।'),
}

export type Operation = 'saaras' | 'translate' | 'bulbul'
export function processingProblem(error: unknown, locale: Language, step: Operation) {
  const t = processing[locale]
  if (error instanceof VoiceFailure) {
    const stage = error.stage
    if (stage === 'saaras' || stage === 'translate' || stage === 'bulbul') step = stage
  }
  const operation = { saaras: questionCopy[locale].transcribe, translate: t.translation, bulbul: t.synthesis }[step]
  const issue = error instanceof VoiceFailure ? error.message : ''
  const reason = issue === 'unsafe' ? t.unsafe
    : issue === 'validation' && step === 'bulbul' ? copy[locale].voiceUnavailable + ' · ' + voiceCopy[locale].play
    : ['http', 'response', 'unavailable'].includes(issue) ? t.service : voiceProblem(error, locale)
  return operation + ' · ' + reason
}

// Never display an arbitrary header, provider response or network exception.
export function voiceProblem(error: unknown, locale: Language) {
  const t = help[locale]
  const issue = error instanceof Error ? error.name === 'TimeoutError' ? 'timeout' : error.message : ''
  switch (issue) {
    case 'empty': case 'language': return t.language
    case 'timeout': return t.timeout
    case 'rate': case 'busy': return t.rate
    case 'consent': return t.consent
    case 'limit': return voiceCopy[locale].limit
    default: return copy[locale].unavailable
  }
}

export function Wording({ locale, value, change, disabled }: {
  locale: Language; value: SpeakerGender | undefined; change: (value?: SpeakerGender) => void; disabled: boolean
}) {
  const t = help[locale]
  return <>
    <label className="row">{t.form}
      <select disabled={disabled} value={value ?? ''} onChange={e => {
        const choice = e.target.value
        change(choice === 'Male' || choice === 'Female' ? choice : undefined)
      }}>
        <option value="">{t.none}</option>
        <option value="Male">{t.male}</option>
        <option value="Female">{t.female}</option>
      </select>
    </label>
    <small>{value ? t.share : translationCopy[locale].share}</small>
  </>
}
