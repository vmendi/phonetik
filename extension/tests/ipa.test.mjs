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
