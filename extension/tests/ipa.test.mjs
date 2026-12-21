import test from 'node:test'
import assert from 'node:assert/strict'
import { transcribe } from '../scripts/ipa.mjs'
import { readFileSync } from 'node:fs'

test('stress and rhotic vowels', () => {
  assert.equal(transcribe('D IH0 Z AY1 N'), 'dɪˈzaɪn')
  assert.equal(transcribe('B ER1 D'), 'bɝd')
  assert.equal(transcribe('W AO1 T ER0'), 'ˈwɔtɚ')
  assert.equal(transcribe('AH0 P R UW1 V'), 'əˈpruːv')
})
test('index preserves distinct readings and drops comments', () => {
  const index = JSON.parse(readFileSync('dist/lexicon.json'))
  assert.deepEqual(index.read, ['rɛd', 'riːd'])
  assert.deepEqual(index.is, ['ɪz'])
  assert.deepEqual(index.system, ['ˈsɪstəm'])
  assert.equal(index.aalborg[0].includes('#'), false)
})

test('each curated contrast has examples and both readings in the offline index', () => {
  const index = JSON.parse(readFileSync('dist/lexicon.json'))
  const cards = JSON.parse(readFileSync('src/readings.json'))
  for (const [word, {at, rows}] of Object.entries(cards)) {
    assert.equal(word[at], 's', word)
    const sounds = new Set()
    for (const {role, ipa, example} of rows) {
      assert.ok(role && example.split(' ').includes(word), word)
      for (const reading of ipa) {
        assert.ok(index[word].includes(reading), reading)
        sounds.add(reading.match(/[sz]/g)?.at(word.endsWith('ses') ? -2 : -1))
      }
    }
    assert.deepEqual(sounds, new Set(['s','z']), word)
  }
  assert.deepEqual(index.house, ['haʊs','haʊz'])
  assert.deepEqual(index.use, ['juːs','juːz'])
})
