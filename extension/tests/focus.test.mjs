import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  addLabel,
  focusParts,
  normalize,
  ALL,
  VOWELS,
  SZ,
  SZ_EXCEPTIONS,
  VF,
  VF_EXCEPTIONS,
  TH,
  ED,
  SCHWAS,
} from '../src/focus.ts'
const index = JSON.parse(readFileSync('dist/lexicon.json'))
test('Add names the selected sound group and treats exceptions as modifiers', () => {
  assert.equal(addLabel(ALL), 'Add Full IPA')
  assert.equal(addLabel(SCHWAS), 'Add Schwa')
  assert.equal(addLabel(VOWELS), 'Add Vowels')
  assert.equal(addLabel(SZ), 'Add S and Z')
  assert.equal(addLabel(SZ | SZ_EXCEPTIONS), 'Add S/Z exceptions')
  assert.equal(addLabel(VF), 'Add V and F')
  assert.equal(addLabel(VF | VF_EXCEPTIONS), 'Add V/F exceptions')
  assert.equal(addLabel(TH), 'Add TH')
  assert.equal(addLabel(ED), 'Add -ed endings')
  assert.equal(addLabel(SZ | SCHWAS), 'Add Sound Focus')
})

function render(word, mask) {
  const parts = focusParts(word, index[word.toLowerCase()][0], mask, index)
  return (
    parts.map((p) => (p.sound ? '[' + p.text + ']' : p.text)).join('') || word
  )
}
test('focus matches sounds, not just letters', () => {
  assert.equal(render('Design', SZ), 'De[z]ign')
  assert.equal(render('system', SZ), '[s]y[s]tem')
  assert.equal(render('city', SZ), '[s]ity')
  assert.equal(render('business', SZ), 'bu[z]ine[s]')
  assert.equal(render('shoes', SZ), 'shoe[z]')
  assert.equal(render('island', SZ), 'island')
  assert.equal(render('of', VF), 'o[v]')
  assert.equal(render('off', VF), 'o[f]')
  assert.equal(render('phone', VF), '[f]one')
  assert.equal(render('laugh', VF), 'lau[f]')
  assert.equal(render('five', VF), '[f]i[v]e')
  assert.equal(render('vase', VF | SZ), '[v]a[s]e')
  assert.equal(render('this', TH), '[ð]is')
  assert.equal(render('think', TH), '[θ]ink')
  assert.equal(render('Thomas', TH), 'Thomas')
  assert.equal(render('bath', TH), 'ba[θ]')
  assert.equal(render('mother', TH | SCHWAS), 'm[ʌ][ð][ɚ]')
  assert.equal(render('side', VOWELS), 's[aɪ]d')
  assert.equal(render('butter', SCHWAS), 'b[ʌ]tt[ɚ]')
  assert.equal(render('above', SCHWAS), '[ə]b[ʌ]ve')
  assert.equal(render('handcuffs', SCHWAS), 'handc[ʌ]ffs')
  assert.equal(render('about', SCHWAS), '[ə]bout')
  assert.equal(render('people', SCHWAS), 'peop[ə]l')
  assert.equal(render('bird', SCHWAS), 'bird')
  assert.equal(render('system', VOWELS | SZ), '[s][ɪ][s]t[ə]m')
  assert.deepEqual(focusParts('odd', 'zzzzz', SZ, index), [])
})
test('regular endings follow the dictionary and combine with sound filters', () => {
  for (const [word, expected] of Object.entries({
    walked: 'walk[t]',
    played: 'play[d]',
    wanted: 'want[ɪd]',
    needed: 'need[əd]',
    stopped: 'stopp[t]',
    tried: 'tri[d]',
    loved: 'lov[d]',
    agreed: 'agree[d]',
    watched: 'watch[t]',
    changed: 'chang[d]',
  }))
    assert.equal(render(word, ED), expected, word)
  for (const word of [
    'red',
    'bed',
    'hundred',
    'wicked',
    'naked',
    'feed',
    'seed',
    'speed',
    'need',
  ])
    assert.equal(render(word, ED), word)
  assert.equal(render('missed', SZ | ED), 'mi[s][t]')
  assert.equal(render('needed', VOWELS | ED), 'n[iː]d[əd]')
  assert.equal(normalize(ED | SCHWAS), ED | SCHWAS)
})
test('S and Z exceptions only marks swapped spellings', () => {
  const mode = SZ | SZ_EXCEPTIONS
  for (const word of [
    'city',
    'zoo',
    'amazing',
    'simple',
    'system',
    'glass',
    'box',
  ])
    assert.equal(render(word, mode), word)
  for (const [word, marked] of Object.entries({
    design: 'de[z]ign',
    music: 'mu[z]ic',
    quartz: 'quart[s]',
    blitz: 'blit[s]',
    waltz: 'walt[s]',
    pizza: 'pit[s]a',
  })) {
    assert.equal(render(word, mode), marked, word)
    assert.equal(render(word, SZ), marked, word)
  }
  assert.equal(render('system', mode | VOWELS), 's[ɪ]st[ə]m')
  assert.equal(normalize(SZ_EXCEPTIONS | VF), VF)
  assert.equal(normalize(mode), mode)
})
test('V and F exceptions only marks swaps independently of S and Z', () => {
  const mode = VF | VF_EXCEPTIONS
  assert.equal(render('of', mode), 'o[v]')
  assert.equal(render('Gustav', mode), 'Gusta[f]')
  for (const word of ['off', 'five', 'phone', 'laugh', 'have'])
    assert.equal(render(word, mode), word)
  assert.equal(render('vase', mode | SZ), 'va[s]e')
  assert.equal(render('vase', mode | SZ | SZ_EXCEPTIONS), 'vase')
  assert.equal(render('five', VF | SZ | SZ_EXCEPTIONS), '[f]i[v]e')
  assert.equal(normalize(VF_EXCEPTIONS | SZ), SZ)
  assert.equal(normalize(mode | SZ | SZ_EXCEPTIONS), mode | SZ | SZ_EXCEPTIONS)
})
test('inclusive choices win', () => {
  assert.equal(normalize(TH | VF | SZ), TH | VF | SZ)
  assert.equal(normalize(ALL | TH), ALL)
  assert.equal(normalize(8), ALL)
  assert.equal(normalize(ALL | VF), ALL)
  assert.equal(normalize(VF | SZ), VF | SZ)
  assert.equal(normalize(ALL | VOWELS), ALL)
  assert.equal(normalize(SCHWAS | SZ | VOWELS), VOWELS | SZ)
  assert.equal(normalize(SCHWAS | SZ), SCHWAS | SZ)
})

test('negative contractions preserve apostrophes and align the extra schwa', () => {
  for (const [word, expected] of [
    ["doesn't", "doe[z]n't"],
    ["isn't", "i[z]n't"],
    ["wasn't", "wa[z]n't"],
    ["hasn't", "ha[z]n't"],
  ]) {
    for (const mask of [SZ, SZ | SZ_EXCEPTIONS]) {
      assert.equal(render(word, mask), expected)
      for (const ipa of index[word]) {
        const parts = focusParts(word.replace("'", '’'), ipa, mask, index)
        assert.equal(parts.map(p => p.sound ? '[' + p.text + ']' : p.text).join(''),
          expected.replace("'", '’'))
      }
    }
  }
  assert.equal(render("doesn't", SZ | SCHWAS), "d[ʌ]e[z][ə]n't")
  assert.equal(render("didn't", SCHWAS), "did[ə]n't")
  assert.equal(render("mustn't", SZ | SZ_EXCEPTIONS), "mustn't")
  assert.equal(render("don't", SZ | SCHWAS), "don't")
  assert.deepEqual(focusParts('sun', 'sʌən', SZ, index), [])
})

test('ambiguous keeps the disputed letter, even when only another reading is exceptional', () => {
  const cases = {
    use: 1, uses: 1, abuse: 3, abuses: 3, misuse: 4, misuses: 4,
    reuse: 3, reuses: 3, excuse: 4, excuses: 4, close: 3, closer: 3,
    diffuse: 5, house: 3, warehouse: 7, refuse: 4,
  }
  for (const [word, at] of Object.entries(cases)) {
    for (const mask of [SZ, SZ | SZ_EXCEPTIONS]) {
      const parts = focusParts(word, index[word][0], mask, index)
      const marked = parts.filter(p => p.ambiguous)
      assert.deepEqual(marked.map(p => p.text), ['s'], word)
      assert.equal(parts.slice(0, parts.indexOf(marked[0])).map(p=>p.text).join('').length,
        at + (word.startsWith('excuse') && mask === SZ ? 1 : 0), word)
    }
  }
  const parts = (word, mask) => focusParts(word, index[word.toLowerCase()][0], mask, index)
    .map(p => p.ambiguous ? '{'+p.text+'}' : p.sound ? '['+p.text+']' : p.text).join('')
  assert.equal(parts('USE', SZ | SZ_EXCEPTIONS), 'U{S}E')
  assert.equal(parts('uses', SZ | SZ_EXCEPTIONS), 'u{s}e[z]')
  assert.equal(parts('misuse', SZ), 'mi[s]u{s}e')
  assert.equal(parts('abuse', SZ | SCHWAS), '[ə]bu{s}e')
  assert.equal(parts('use', VOWELS), 'j[uː]s')
  assert.equal(parts("doesn't", SZ), "doe[z]n't")
  assert.equal(parts('design', SZ), 'de[z]ign')
  assert.equal(parts('rise', SZ), 'ri[z]e')
  assert.equal(parts('promise', SZ | SZ_EXCEPTIONS), '')
  assert.equal(parts('constructor', SZ).includes('{'), false)
})
