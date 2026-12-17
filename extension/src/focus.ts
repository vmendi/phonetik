// Focus is a union. The all-words mode keeps the existing full IPA transcription.
export const ALL = 8,
  VOWELS = 1,
  SZ = 2,
  SCHWAS = 4,
  VF = 16,
  TH = 32
// Keep the stored All words value (8) distinct from every filter combination.
const filters = VOWELS | SZ | SCHWAS | VF | TH
export function normalize(mask: number) {
  if (!Number.isInteger(mask) || mask < 1 || mask > filters || mask & ALL)
    return ALL
  return mask & VOWELS ? mask & ~SCHWAS : mask
}

type Part = { text: string; sound: boolean }
type Step = { letters: string; phone: string; cost: number; next?: Step }
const vowels = new Set('ɑ æ ʌ ɔ aʊ aɪ ɛ ɝ eɪ ɪ iː oʊ ɔɪ ʊ uː ə ɚ i'.split(' '))
const spellings: Record<string, string> = {
  b: 'b bb',
  d: 'd dd ed',
  f: 'f ff ph gh',
  ɡ: 'g gg gu gh',
  h: 'h wh',
  k: 'k c ck ch q cc kh qu',
  l: 'l ll',
  m: 'm mm mb mn',
  n: 'n nn kn gn pn',
  p: 'p pp',
  r: 'r rr wr rh',
  t: 't tt ed th bt',
  v: 'v f vv ph',
  w: 'w wh u o',
  s: 's ss c sc ps st',
  z: 's z zz ss x',
  ʃ: 'sh ti ci si ss ch s c sci sch',
  ʒ: 's si g z',
  θ: 'th',
  ð: 'th',
  ŋ: 'ng n',
  tʃ: 'ch tch t tu',
  dʒ: 'j g dg d gg',
  əl: 'le',
  j: 'y i',
  ks: 'x',
  ɡz: 'x',
  kw: 'qu',
  juː: 'u ew eu eau ue iew',
  jʊ: 'u',
  ɚ: 'er or ar ir ur yr re our ear',
  ɝ: 'er ir ur or ear our yr ere',
  aɪ: 'i y igh ie ei eye uy ye ai',
  aʊ: 'ou ow',
  eɪ: 'a ai ay ea ei eigh ey',
  oʊ: 'o oa ow oe ough ou',
  ɔɪ: 'oi oy',
  ɔ: 'o a aw au ough augh al',
  uː: 'u oo ou ew ue ui o oe ough',
  iː: 'e ee ea ie ei i ey y eo',
  i: 'y i ie ey ee e ea',
  ɑ: 'o a au ah',
  æ: 'a',
  ʌ: 'u o ou oo',
  ɛ: 'e ea a ai ay ie',
  ɪ: 'i y e u a ui ea o ie',
  ʊ: 'oo u ou o',
  ə: 'a e o u i y ou ai io ea eo au ia iu ue',
}
const rules = Object.entries(spellings).flatMap(([phone, list]) =>
  list.split(' ').map((letters) => ({ phone, letters, cost: 1 })),
)
// Silent letters remain in the spelling. Split vowels such as i…e consume
// their final e only when the corresponding vowel is being replaced.
for (const letters of [
  "'",
  'e',
  'h',
  'w',
  'b',
  'k',
  'g',
  'l',
  's',
  't',
  'i',
  'gh',
  'u',
  'n',
  'p',
  'd',
])
  rules.push({ phone: '', letters, cost: letters === "'" ? 0 : 6 })
const byLetter = new Map<string, typeof rules>()
for (const rule of rules) {
  const first = rule.letters[0]
  if (!byLetter.has(first)) byLetter.set(first, [])
  byLetter.get(first)!.push(rule)
}

// Align the entire spelling and pronunciation. Prefer common multi-letter
// spellings over skipping letters. Never synthesize a missing phone.
function align(word: string, ipa: string) {
  const memo = new Map<number, Step | null>()
  function visit(i: number, j: number): Step | null {
    if (i === word.length)
      return j === ipa.length ? { cost: 0, phone: '', letters: '' } : null
    const key = i * (ipa.length + 1) + j
    if (memo.has(key)) return memo.get(key)!
    let best: Step | null = null
    for (const rule of byLetter.get(word[i]) ?? []) {
      if (!word.startsWith(rule.letters, i) || !ipa.startsWith(rule.phone, j))
        continue
      const next = visit(i + rule.letters.length, j + rule.phone.length)
      if (!next) continue
      const cost = rule.cost + next.cost
      if (!best || cost < best.cost) best = { ...rule, cost, next }
    }
    memo.set(key, best)
    return best
  }
  return visit(0, 0)
}

export function focusParts(
  original: string,
  pronunciation: string,
  mask: number,
): Part[] {
  const ipa = pronunciation.replace(/[ˈˌ]/g, '')
  if (original.length > 80) return []
  const word = original.toLowerCase().replaceAll('’', "'")
  let step = align(word, ipa)
  const parts: Part[] = []
  let offset = 0
  let splitVowel = false
  while (step?.next) {
    const { letters, phone } = step
    const text = original.slice(offset, offset + letters.length)
    const vowel = vowels.has(phone) || phone === 'juː' || phone === 'jʊ'
    const match = Boolean(
      (mask & VOWELS && vowel) ||
        (mask & SCHWAS && (phone === 'ə' || phone === 'ɚ')) ||
        (mask & TH && (phone === 'ð' || phone === 'θ')) ||
        (mask & VF && (phone === 'v' || phone === 'f')) ||
        (mask & SZ && ['s', 'z', 'ks', 'ɡz'].includes(phone)),
    )
    if (phone === 'əl' && mask & (VOWELS | SCHWAS)) {
      parts.push({ text: 'ə', sound: true }, { text: text[0], sound: false })
    } else if (
      match &&
      (phone === 'ks' || phone === 'ɡz' || phone.startsWith('j'))
    ) {
      parts.push(
        { text: phone[0], sound: false },
        { text: phone.slice(1), sound: true },
      )
    } else if (
      !(splitVowel && letters === 'e' && !phone && offset === word.length - 1)
    ) {
      parts.push({ text: match ? phone : text, sound: match })
    }
    if (vowel)
      splitVowel =
        match &&
        letters.length === 1 &&
        ['aɪ', 'eɪ', 'oʊ', 'iː', 'juː', 'uː'].includes(phone)
    offset += letters.length
    step = step.next
  }
  return parts.some((part) => part.sound) ? parts : []
}
