import practice from './practice.json' with { type: 'json' }

// Focus is a union. Full IPA has its own value outside the filter flags.
export const ALL = 8,
  VOWELS = 1,
  SZ = 2,
  SCHWAS = 4,
  VF = 16,
  TH = 32,
  ED = 64,
  SZ_EXCEPTIONS = 128,
  VF_EXCEPTIONS = 256,
  CUT_CUTE = 512,
  PULL_POOL = 1024,
  U_SOUNDS = CUT_CUTE | PULL_POOL
// Keep the stored Full IPA value (8) distinct from every filter combination.
const filters =
  VOWELS | SZ | SCHWAS | VF | TH | ED | SZ_EXCEPTIONS | VF_EXCEPTIONS | U_SOUNDS
export function normalize(mask: number) {
  if (!Number.isInteger(mask) || mask < 1 || mask > filters || mask & ALL)
    return ALL
  if (!(mask & SZ)) mask &= ~SZ_EXCEPTIONS
  if (!(mask & VF)) mask &= ~VF_EXCEPTIONS
  if (!mask) return ALL
  return mask & VOWELS ? mask & ~(SCHWAS | U_SOUNDS) : mask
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
  if ((mask & U_SOUNDS) === U_SOUNDS) names.push('U sounds')
  else if (mask & CUT_CUTE) names.push('Cut / Cute')
  else if (mask & PULL_POOL) names.push('Pull / Pool')
  return names
}

export function addLabel(mask: number) {
  if (mask === SCHWAS) return 'Add Schwa'
  if (mask === ED) return 'Add -ed endings'
  const names = focusNames(mask)
  return names.length === 1 ? 'Add ' + names[0] : 'Add Sound Focus'
}

type Part = { text: string; sound: boolean; ambiguous?: boolean }

// Reviewed defaults for neutral speech. Keep the full, ordered list for hover.
// A change to a card label must never change pronunciation selection.
const weakForms: Record<string, string> = {
  a: 'ə', an: 'ən', and: 'ənd', are: 'ɚ', can: 'kən', for: 'fɚ',
  has: 'həz', her: 'hɚ', or: 'ɚ', than: 'ðən', the: 'ðə', them: 'ðəm',
  to: 'tə', was: 'wəz',
}

// Each review covers exactly one pair. A new or changed reading needs review.
const pairs: Record<string, string[]> = practice
export function practiceReading(original: string, variants: string[]) {
  if (variants.length !== 2) return
  const word = original.toLowerCase().replaceAll('’', "'")
  if (!Object.hasOwn(pairs, word)) return
  const [target, other] = pairs[word]
  if (variants.includes(target) && variants.includes(other)) return target
}

export function inlineReadings(original: string, variants: string[]) {
  if (variants.length < 2) return variants
  const word = original.toLowerCase()
  const weak = Object.hasOwn(weakForms, word) && weakForms[word]
  if (weak && variants.includes(weak)) return [weak]
  const target = practiceReading(original, variants)
  return target ? [target] : variants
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
  hw: 'wh',
  s: 's ss c sc ps st z',
  ts: 'zz',
  z: 's z zz ss x',
  ʃ: 'sh ti ci si ss ch s c sci sch',
  ʒ: 's si g z',
  θ: 'th',
  ð: 'th',
  ŋ: 'ng n',
  ŋk: 'ng',
  tʃ: 'ch tch t tu ci',
  dʒ: 'j g dg d gg',
  əl: 'le',
  ən: 'n',
  j: 'y i',
  jə: 'u ua',
  ks: 'x',
  ɡz: 'x',
  kw: 'qu',
  juː: 'u ew eu eau ue iew',
  jʊ: 'u',
  ɚ: 'er or ar ir ur yr re our ear are',
  ɝ: 'er ir ur or ear our yr ere',
  aɪ: 'i y igh ie ei eye uy ye ai',
  aʊ: 'ou ow',
  eɪ: 'a ai ay ea ei eigh ey e',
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
// Less common reductions cost more than ordinary spellings.
for (const [letters, phone] of [
  ['o', ''], ['a', ''], ['r', ''], ['f', ''], ['th', ''], ['or', 'r'],
  ['er', 'r'], ['ur', 'r'], ['ar', 'r'], ['ou', 'ɑ'], ['r', 'ɚ'],
  ['ua', 'uː'], ['ua', 'juː'], ['tu', 'ʃ'], ['al', 'ɑ'], ['ay', 'i'],
  ['l', 'əl'], ['ur', 'ə'], ['wa', 'ɔ'], ['au', 'aʊ'],
  ['e', 'ʌ'], ['ar', 'ɝ'], ['u', 'ɚ'],
  ['e', 'æ'], ['a', 'ɛ'], ['u', 'ɑ'], ['o', 'ɚ'],
  ['t', 'ʃ'], ['si', 'tʃ'], ['ti', 'tʃ'], ['x', 'k'], ['t', 'd'],
  ['w', 'hw'], ['a', 'weɪ'], ['a', 'wə'],
  ['i', 'jə'], ['ur', 'jɝ'], ['ur', 'jɚ'], ['n', 'm'],
  ['re', 'ɝ'], ['rr', 'ɝ'],
]) rules.push({ letters, phone, cost: phone ? 4 : 8 })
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
      if (rule.letters === 'are' && word !== 'are') continue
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
function hasPastEnding(word: string, ipa: string, index: Lexicon) {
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
  return bases.some(
    base => Object.hasOwn(index, base) &&
      index[base].some(p => p.replace(/[ˈˌ]/g, '') === stem),
  )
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

type Segment = {
  end: number
  parts: Part[]
  stressed?: boolean
  vowel?: boolean
  splitVowel?: boolean
  silentE?: boolean
  unaligned?: boolean
}

// Keep source boundaries even when rendering changes the number of characters.
function segments(original: string, pronunciation: string, mask: number): Segment[] {
  const ipa = pronunciation.replace(/[ˈˌ]/g, '')
  const stress = pronunciation.indexOf('ˈ')
  const onset = stress < 0 ? -1 : pronunciation.slice(0, stress).replaceAll('ˌ', '').length
  const word = original.toLowerCase().replaceAll('’', "'")
  let step = align(word, ipa)
  const result: Segment[] = []
  let offset = 0
  let phoneOffset = 0
  let foundStress = false
  while (step?.next) {
    let { letters, phone } = step
    // For U practice, /juː/ is one target whether spelled together (cute)
    // or aligned in separate steps (y + ou in you). Skip intervening silence.
    if (mask & U_SOUNDS && phone === 'j' && ipa.startsWith('juː', phoneOffset)) {
      while (step.next && phone !== 'juː') {
        step = step.next
        letters += step.letters
        phone += step.phone
      }
    }
    const text = original.slice(offset, offset + letters.length)
    const glide = /^[jw]/.test(phone) && vowels.has(phone.slice(1))
    const nucleus = glide ? phone.slice(1) : phone
    const vowel = vowels.has(nucleus)
    const includeGlide = Boolean(mask & CUT_CUTE) && phone === 'juː'
    const match = Boolean(
      (mask & VOWELS && vowel) ||
        includeGlide ||
        (mask & CUT_CUTE && phone === 'ʌ') ||
        (mask & PULL_POOL && (nucleus === 'ʊ' || phone === 'uː')) ||
        (mask & SCHWAS && ['ə', 'ʌ', 'ɚ'].includes(nucleus)) ||
        (mask & TH && (phone === 'ð' || phone === 'θ')) ||
        matchesVF(phone, letters, mask) ||
        matchesSZ(phone, letters, mask),
    )
    const parts: Part[] = []
    if ((phone === 'əl' || phone === 'ən') && mask & (VOWELS | SCHWAS)) {
      parts.push({ text: 'ə', sound: true }, { text: text[0], sound: false })
    } else if (
      match &&
      (phone === 'ts' || phone === 'ks' || phone === 'ɡz' || (glide && !includeGlide))
    ) {
      parts.push(
        { text: phone[0], sound: false },
        { text: phone.slice(1), sound: true },
      )
    } else {
      parts.push({ text: match ? phone : text, sound: match })
    }
    const stressed: boolean = Boolean(mask & VOWELS) && vowel && onset >= 0 && phoneOffset >= onset && !foundStress
    foundStress ||= stressed
    phoneOffset += phone.length
    offset += letters.length
    result.push({
      end: offset, parts, stressed, vowel,
      splitVowel: match && step.letters.length === 1 && ['aɪ', 'eɪ', 'oʊ', 'iː', 'juː', 'uː'].includes(phone),
      silentE: letters === 'e' && !phone && offset === word.length,
    })
    step = step.next ?? null
  }
  return result
}

// Compare only selected phones between boundaries shared by every alignment.
// For example, "ea" in read spans two letters. In uses the two s's are
// independent. A missing alignment is never evidence of a silent sound.
function compare(original: string, paths: Segment[][]) {
  const result: Segment[] = []
  const compareStress = paths.every(path => path.some(s => s.stressed))
  const cursors = paths.map(() => 0)
  let start = 0
  for (const { end } of paths[0]) {
    if (!paths.every(path => path.some(s => s.end === end))) continue
    const groups = paths.map((path, i) => {
      const group: Segment[] = []
      let segment
      do {
        segment = path[cursors[i]++]
        group.push(segment)
      } while (segment.end < end)
      return group
    })
    const sounds = groups.map(group => group.flatMap(s =>
      s.parts.filter(p => p.sound).map(p => (compareStress && s.stressed ? 'ˈ' : '') + p.text)
    ).join(' '))
    if (sounds.some(s => s !== sounds[0]) && !groups.some(g => g.some(s => s.unaligned)))
      result.push({
        end,
        vowel: groups[0].some(s => s.vowel),
        parts: [{ text: original.slice(start, end), sound: true, ambiguous: true }],
      })
    else result.push(...groups[0])
    start = end
  }
  return result
}

export function focusParts(
  original: string,
  pronunciation: string,
  mask: number,
  index: Lexicon,
): Part[] {
  if (original.length > 80) return []
  const word = original.toLowerCase().replaceAll('’', "'")
  const variants = Object.hasOwn(index, word) ? index[word] : []
  const readings = variants.includes(pronunciation)
    ? inlineReadings(word, variants)
    : [pronunciation]
  // Verify the base once per spelling. A reduced stem (asked /æst/) can
  // still have exactly the same ending as the full reading (/æskt/).
  const ending = mask & ED && word.endsWith('ed') &&
    readings.some(ipa => hasPastEnding(word, ipa.replace(/[ˈˌ]/g, ''), index))
  if (mask === ED && !ending) return []
  const paths = readings.map(ipa => {
    // The last ɪ of /eɪ/, /aɪ/ or /ɔɪ/ belongs to the stem (played).
    const suffix = ending && ipa.match(/(?<![eaɔ])[ɪə]d$|[td]$/)?.[0]
    if (!suffix) return segments(original, ipa, mask)
    const prefix = original.slice(0, word.endsWith('eed') ? -1 : -2)
    const path = mask === ED ? [] : segments(prefix, ipa.slice(0, -suffix.length), mask & ~ED)
    if (!path.length)
      path.push({ end: prefix.length, parts: [{ text: prefix, sound: false }], unaligned: mask !== ED })
    path.push({ end: word.length, parts: [{ text: suffix, sound: true }] })
    return path
  })
  if (!paths[0].length) return []
  const aligned = paths.filter(path => path.length)
  const result = aligned.length > 1 ? compare(original, aligned) : aligned[0]
  // A final silent e belongs to a split vowel only if that vowel was replaced.
  if (result.at(-1)?.silentE) {
    for (let i = result.length - 2; i >= 0; i--) {
      const s = result[i]
      if (s.splitVowel) result.pop()
      if (s.vowel) break
    }
  }
  const parts = result.flatMap(s => s.parts)
  return parts.some(part => part.sound) ? parts : []
}
