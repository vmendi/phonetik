import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readingFor } from '../src/cards.ts'
import cards from '../src/explanations.json' with { type: 'json' }
import original from '../src/readings.json' with { type: 'json' }

const index = JSON.parse(readFileSync('dist/lexicon.json'))
const normalize = text => text.toLowerCase().replaceAll('’', "'")

test('reviewed examples cover existing readings without overriding the original cards', () => {
  assert.equal(Object.keys(original).length, 16)
  assert.equal(Object.keys(cards).length, 263)
  for (const [word, card] of Object.entries(cards)) {
    assert.ok(!Object.hasOwn(original, word), word)
    assert.equal(readingFor(word.toUpperCase()), card)
    const variants = index[word]
    assert.ok(variants.length > 1, word)
    if (card.rows) {
      assert.deepEqual(new Set(card.rows.flatMap(r => r.ipa)), new Set(variants), word)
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
  assert.equal(readingFor('WE’LL'), cards["we'll"])
  for (const word of ['advocate', 'will', 'record', 'vase', 'constructor'])
    assert.equal(readingFor(word), undefined, word)
})
