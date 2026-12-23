import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readingFor } from '../src/cards.ts'
import { inlineReadings } from '../src/focus.ts'
import cards from '../src/explanations.json' with { type: 'json' }
import original from '../src/readings.json' with { type: 'json' }
import practice from '../src/practice.json' with { type: 'json' }
import contrasts from '../src/contrasts.json' with { type: 'json' }

const index = JSON.parse(readFileSync('dist/lexicon.json'))
const normalize = text => text.toLowerCase().replaceAll('’', "'")

test('reviewed examples cover existing readings without overriding the original cards', () => {
  assert.equal(Object.keys(original).length, 16)
  assert.equal(Object.keys(cards).length, 282)
  const unclassified = { to: 'tɪ', the: 'ðʌ', for: 'frɚ' }
  for (const [word, card] of Object.entries(cards)) {
    assert.ok(!Object.hasOwn(original, word), word)
    assert.equal(readingFor(word.toUpperCase()), card)
    const variants = index[word]
    assert.ok(variants.length > 1, word)
    if (card.rows) {
      const assigned = new Set(card.rows.flatMap(r => r.ipa))
      const extra = unclassified[word]
      if (extra) assert.ok(!assigned.has(extra), word)
      assert.deepEqual(new Set([...assigned, ...(extra ? [extra] : [])]), new Set(variants), word)
      for (const r of card.rows) assert.ok(r.role && r.ipa.length, word)
    } else {
      assert.ok(card.note, word)
    }
    for (const { example } of card.rows ?? [card])
      assert.ok(normalize(example).split(/[^a-z']+/).includes(word), word)
    for (const [, sound] of card.note?.matchAll(/\/([^/]+)\//g) ?? [])
      assert.ok(variants.some(v => v.replace(/[ˈˌ]/g, '').includes(sound)), word)
  }
})

test('contrast notes name sounds in the dictionary without assigning roles', () => {
  const seen = new Set([...Object.keys(original), ...Object.keys(cards), ...Object.keys(practice)])
  assert.equal(Object.values(contrasts).flat().length, 404)
  for (const [note, words] of Object.entries(contrasts)) {
    assert.ok(note && words.length)
    for (const word of words) {
      assert.ok(!seen.has(word), word)
      seen.add(word)
      assert.equal(index[word].length, 2, word)
      assert.deepEqual(readingFor(word.toUpperCase().replaceAll("'", '’')), { note }, word)
      for (const [, sound] of note.matchAll(/\/([^/]+)\//g))
        assert.ok(index[word].some(v => v.replace(/[ˈˌ]/g, '').includes(sound)), word)
    }
  }
})

test('only reviewed weak forms and practice pairs override inline comparison', () => {
  const weak = Object.keys(cards).filter(word => cards[word].rows?.[0].role === 'Weak')
  assert.deepEqual(weak, ['a','an','and','are','can','for','has','her','or','than','the','them','to','was'])
  assert.equal(Object.keys(practice).length, 193)
  for (const [word, pair] of Object.entries(practice)) {
    assert.equal(readingFor(word), undefined, word)
    assert.equal(pair.length, 2)
    assert.deepEqual(new Set(pair), new Set(index[word]), word)
    assert.deepEqual(inlineReadings(word, [...pair].reverse()), [pair[0]], word)
  }
  for (const [word, variants] of Object.entries(index)) {
    if (variants.length < 2) continue
    const original = [...variants]
    const expected = weak.includes(word) ? cards[word].rows[0].ipa
      : Object.hasOwn(practice, word) ? [practice[word][0]] : original
    assert.deepEqual(inlineReadings(word.toUpperCase(), variants), expected, word)
    assert.deepEqual(variants, original, word)
  }
  assert.deepEqual(inlineReadings('to', ['tuː', 'tɪ']), ['tuː', 'tɪ'])
  for (const pair of [['ɡʊd', 'ɡəd'], ['ɡʊd', 'ɡɪd', 'ɡəd'], ['ɡɪd', 'ɡəd']])
    assert.deepEqual(inlineReadings('good', pair), pair)
  assert.deepEqual(inlineReadings('constructor', ['a', 'b']), ['a', 'b'])
})

test('roles depend on meaning, contractions normalize and drafts stay out', () => {
  const examples = word => Object.fromEntries(readingFor(word).rows.map(r => [r.example, r.ipa]))
  assert.deepEqual(examples('putting'), {
    'putting on the green': ['ˈpʌtɪŋ'],
    'putting a cup down': ['ˈpʊtɪŋ'],
  })
  assert.deepEqual(examples('learned')['a learned response'], ['lɝnd'])
  assert.deepEqual(examples('learned')['a learned professor'], ['ˈlɝnɪd'])
  assert.deepEqual(examples('address')['your home address'], ['ˈæˌdrɛs','əˈdrɛs'])
  assert.deepEqual(examples('lived')['a short-lived trend'], ['lɪvd','laɪvd'])
  assert.deepEqual(examples('transfer'), {
    'a bank transfer': ['ˈtrænsfɚ'],
    'transfer the money': ['trænsˈfɝ', 'ˈtrænsfɚ'],
  })
  assert.deepEqual(examples('appropriate')['an appropriate answer'], ['əˈproʊpriət'])
  assert.deepEqual(examples('appropriate')['appropriate the funds'], ['əˈproʊpriˌeɪt'])
  assert.equal(readingFor('WE’LL'), cards["we'll"])
  for (const word of ['advocate', 'will', 'record', 'vase', 'constructor'])
    assert.equal(readingFor(word), undefined, word)
})
