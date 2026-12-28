import { languages, type Language } from './languages.ts'

// Classify a copy only. Indic scripts are strong signals, while Latin script
// alone cannot distinguish English from a transliteration or a person's name.
const clues: Partial<Record<Language, Set<string>>> = {
  'kn-IN': new Set([
    'haudu', 'howdu', 'houdu', 'beku', 'beda', 'saaku', 'saku', 'banni', 'bartini', 'bekilla',
    'barthini', 'baruttene', 'baralla', 'barona', 'barthiya', 'naanu', 'nanu', 'nange',
    'barthene', 'bartheeni', 'barthira', 'gottilla', 'hogona', 'hogthini', 'barteeni',
    'nanage', 'nimge', 'neevu', 'nanna', 'ivattu', 'manege', 'chennagide', 'dhanyavada', 'namaskara',
  ]),
  'ml-IN': new Set([
    'athe', 'aanu', 'sheri', 'sheriyanu', 'venam', 'venda', 'mathi', 'varatte', 'evide',
    'njan', 'njaan', 'enikku', 'enikk', 'ente', 'ningal', 'ippo', 'innu', 'varam', 'varaam',
    'varum', 'varilla', 'varunnu', 'varoo', 'vannolu', 'sukham', 'nanni', 'namaskaram',
    'varunnilla', 'varunnundu', 'varumo', 'vegam', 'entha', 'kaanaam', 'undallo',
  ]),
  'en-IN': new Set([
    'yes', 'no', 'yeah', 'sure', 'hello', 'please', 'thanks', 'thank', 'sorry', 'maybe', 'later',
    'the', 'i', 'we', 'you', 'it', 'is', 'am', 'are', 'can', 'could', 'will', 'would', 'should',
    'do', 'does', 'have', 'not', 'my', 'your', 'me', 'this', 'that', 'to', 'at', 'in', 'with',
    'what', 'when', 'which', 'where', 'how', 'want', 'like', 'let', 'come', 'over', 'repeat',
    'give', 'moment', 'think', 'another', 'day', 'morning', 'evening', 'today', 'tomorrow',
    'sunday', 'monday', 'good', 'fine', 'works', 'tea', 'coffee', 'train', 'call', 'wait',
    'soon', 'see', 'great', 'ready', 'time', 'on', 'way', 'be', 'more', 'for', 'here',
    'there', 'love', 'home', 'lunch', 'dinner', 'busy', 'now', 'back',
  ]),
}

export function detectReplyLanguage(text: string): Language | null {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\u200c\u200d]+/gu) ?? []
  const votes = new Map<Language, number>()
  let unknown = 0
  for (const word of words) {
    if (!/\p{L}/u.test(word)) continue
    const matches = languages.filter(l => l.code !== 'en-IN' && l.script.test(word))
    let hit: Language | undefined
    if (/\p{Script=Devanagari}/u.test(word)) {
      // Devanagari alone is insufficient. Shared words such as रविवार abstain.
      if (/^(हाँ|हां|मैं|मुझे|नहीं|है|क्या|को|आओ|आऊँ|आप|चाहिए)$/u.test(word)) hit = 'hi-IN'
      if (/^(हो|मी|मला|नाही|आहे|आहेत|रविवारी|सोमवारी|येऊ|काय|तुम्ही|येतो)$/u.test(word)) hit = 'mr-IN'
      if (!hit) continue
    } else if (matches.length === 1) hit = matches[0]!.code
    else if (words.length > 1 || word.length > 1) {
      hit = languages.find(({ code }) => clues[code]?.has(word))?.code
    }
    if (hit) votes.set(hit, (votes.get(hit) ?? 0) + 1)
    else unknown++
  }
  // Require at least two thirds of the known words and at least as much
  // evidence as unknown words. Ties, numbers and weak hints stay undecided.
  const known = [...votes.values()].reduce((sum, n) => sum + n, 0)
  if (!known || known < unknown) return null
  return languages.find(({ code }) => (votes.get(code) ?? 0) * 3 >= known * 2)?.code ?? null
}
