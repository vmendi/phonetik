import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { focusParts, normalize, ALL, VOWELS, SZ, SCHWAS } from '../src/focus.ts'
const index = JSON.parse(readFileSync('dist/lexicon.json'))
function render(word, mask) {
  const parts = focusParts(word, index[word.toLowerCase()][0], mask)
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
  assert.equal(render('side', VOWELS), 's[aɪ]d')
  assert.equal(render('butter', SCHWAS), 'butt[ɚ]')
  assert.equal(render('about', SCHWAS), '[ə]bout')
  assert.equal(render('people', SCHWAS), 'peop[ə]l')
  assert.equal(render('bird', SCHWAS), 'bird')
  assert.equal(render('system', VOWELS | SZ), '[s][ɪ][s]t[ə]m')
  assert.deepEqual(focusParts('odd', 'zzzzz', SZ), [])
})
test('inclusive choices win', () => {
  assert.equal(normalize(ALL | VOWELS), ALL)
  assert.equal(normalize(SCHWAS | SZ | VOWELS), VOWELS | SZ)
  assert.equal(normalize(SCHWAS | SZ), SCHWAS | SZ)
})
