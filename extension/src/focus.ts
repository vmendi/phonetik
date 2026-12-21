import readings from './readings.json' with { type: 'json' }

// Focus is a union. Full IPA has its own value outside the filter flags.
export const ALL = 8,
  VOWELS = 1,
  SZ = 2,
  SCHWAS = 4,
  VF = 16,
  TH = 32,
  ED = 64,
  SZ_EXCEPTIONS = 128,
  VF_EXCEPTIONS = 256
// Keep the stored Full IPA value (8) distinct from every filter combination.
const filters =
  VOWELS | SZ | SCHWAS | VF | TH | ED | SZ_EXCEPTIONS | VF_EXCEPTIONS
export function normalize(mask: number) {
  if (!Number.isInteger(mask) || mask < 1 || mask > filters || mask & ALL)
    return ALL
  if (!(mask & SZ)) mask &= ~SZ_EXCEPTIONS
  if (!(mask & VF)) mask &= ~VF_EXCEPTIONS
  if (!mask) return ALL
  return mask & VOWELS ? mask & ~SCHWAS : mask
}

export function focusNames(mask: number) {
  if (mask === ALL) return ['Full IPA']
  const names: string[] = []
  if (mask & VOWELS) names.push('Vowels')
  if (mask & SZ) names.push(mask & SZ_EXCEPTIONS ? 'S/Z exceptions' : 'S and Z')
  if (mask & VF) names.push(mask & VF_EXCEPTIONS ? 'V/F exceptions' : 'V and F')
  if (mask & TH) names.push('TH')
  if (mask & ED) names.push('-ed')
  if (mask & SCHWAS) names.push('Schwas')
  return names
}

export function addLabel(mask: number) {
  if (mask === SCHWAS) return 'Add Schwa'
  if (mask === ED) return 'Add -ed endings'
  const names = focusNames(mask)
  return names.length === 1 ? 'Add ' + names[0] : 'Add Sound Focus'
}

type Part = { text: string; sound: boolean; ambiguous?: boolean }

export function readingFor(original: string) {
  const key = original.toLowerCase()
  return Object.hasOwn(readings, key) ? readings[key as keyof typeof readings] : undefined
}
type Step = { letters: string; phone: string; cost: number; next?: Step }
const vowels = new Set('ɑ æ ʌ ɔ aʊ aɪ ɛ ɝ eɪ ɪ iː oʊ ɔɪ ʊ uː ə ɚ i'.split(' '))
const spellings: Record<string, string> = {
  b: 'b bb',
  d: 'd dd ed',
  f: 'f ff ph gh v',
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
  s: 's ss c sc ps st z',
  ts: 'zz',
  z: 's z zz ss x',
  ʃ: 'sh ti ci si ss ch s c sci sch',
  ʒ: 's si g z',
  θ: 'th',
  ð: 'th',
  ŋ: 'ng n',
  tʃ: 'ch tch t tu',
  dʒ: 'j g dg d gg',
  əl: 'le',
  ən: 'n',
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
  iː: 'ee e ea ie ei i ey y eo',
  i: 'y i ie ey ee e ea',
  ɑ: 'o a au ah',
  æ: 'a',
  ʌ: 'u o ou oo a',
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
      // In doesn't, the schwa before n has no letter of its own.
      if (rule.phone === 'ən' && word.slice(i) !== "n't") continue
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

// A spelling ending in "ed" alone is insufficient (red, hundred, wicked).
// Check possible base spellings against the pronunciation without the ending.
type Lexicon = Record<string, string[]>
function pastEnding(word: string, ipa: string, index: Lexicon) {
  // See has an irregular past, so seeing cannot validate seed.
  if (!word.endsWith('ed') || word === 'seed') return
  const sound = ipa.match(/(?<=[td])[ɪə]d$|[td]$/)?.[0]
  if (!sound) return
  const stem = ipa.slice(0, -sound.length)
  const root = word.slice(0, -2)
  const bases = [root, root + 'e']
  if (root.endsWith('i')) bases.push(root.slice(0, -1) + 'y')
  if (/([^aeiou])\1$/.test(root)) bases.push(root.slice(0, -1))
  // Keep both e's in agreed. Require an attested -ing form to avoid feed.
  if (word.endsWith('eed') && !Object.hasOwn(index, root + 'eing')) return
  if (
    bases.some(
      (base) =>
        Object.hasOwn(index, base) &&
        index[base].some((p) => p.replace(/[ˈˌ]/g, '') === stem),
    )
  ) {
    return { sound, stem, length: word.endsWith('eed') ? 1 : 2 }
  }
}

function matchesVF(phone: string, letters: string, mask: number) {
  if (!(mask & VF)) return false
  if (mask & VF_EXCEPTIONS) {
    return (
      (phone === 'v' && letters === 'f') || (phone === 'f' && letters === 'v')
    )
  }
  return phone === 'v' || phone === 'f'
}

function matchesSZ(phone: string, letters: string, mask: number) {
  if (!(mask & SZ)) return false
  if (mask & SZ_EXCEPTIONS) {
    return (
      (phone === 'z' && (letters === 's' || letters === 'ss')) ||
      (phone === 's' && letters === 'z') ||
      phone === 'ts'
    )
  }
  return ['s', 'z', 'ks', 'ɡz', 'ts'].includes(phone)
}

export function focusParts(
  original: string,
  pronunciation: string,
  mask: number,
  index: Lexicon,
): Part[] {
  const ipa = pronunciation.replace(/[ˈˌ]/g, '')
  if (original.length > 80) return []
  const word = original.toLowerCase().replaceAll('’', "'")
  if (mask & ED) {
    const ending = pastEnding(word, ipa, index)
    if (ending) {
      const prefix = original.slice(0, -ending.length)
      const parts =
        mask === ED ? [] : focusParts(prefix, ending.stem, mask & ~ED, index)
      if (!parts.length) parts.push({ text: prefix, sound: false })
      parts.push({ text: ending.sound, sound: true })
      return parts
    }
    if (mask === ED) return []
  }
  // The two readings disagree only at the curated letter for S/Z focus.
  // Other letters (including the last s in uses) still follow normal rules.
  const ambiguous = mask & SZ ? readingFor(word)?.at : undefined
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
        (mask & SCHWAS && ['ə', 'ʌ', 'ɚ'].includes(phone)) ||
        (mask & TH && (phone === 'ð' || phone === 'θ')) ||
        matchesVF(phone, letters, mask) ||
        matchesSZ(phone, letters, mask),
    )
    if (offset === ambiguous && letters === 's' && (phone === 's' || phone === 'z')) {
      parts.push({ text, sound: true, ambiguous: true })
    } else if ((phone === 'əl' || phone === 'ən') && mask & (VOWELS | SCHWAS)) {
      parts.push({ text: 'ə', sound: true }, { text: text[0], sound: false })
    } else if (
      match &&
      (phone === 'ts' ||
        phone === 'ks' ||
        phone === 'ɡz' ||
        phone.startsWith('j'))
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
