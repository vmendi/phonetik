import readings from '../src/readings.json' with { type: 'json' }
import { dictionary } from 'cmu-pronouncing-dictionary'
import { writeFileSync } from 'node:fs'
import { transcribe } from './ipa.mjs'

const index = Object.create(null)
for (const [key, input] of Object.entries(dictionary)) {
  const word = key.replace(/\(\d+\)$/, '')
  const variants = (index[word] ??= [])
  const ipa = transcribe(input.split('#')[0].trim())
  if (!variants.includes(ipa)) variants.push(ipa)
}
// Keep dictionary order while filling gaps documented in READINGS.md.
for (const [word, { rows }] of Object.entries(readings)) {
  const variants = index[word] ??= []
  for (const ipa of rows.flatMap(row => row.ipa)) {
    if (!variants.includes(ipa)) variants.push(ipa)
  }
}
writeFileSync('dist/lexicon.json', JSON.stringify(index))
console.log(Object.keys(index).length, 'dictionary entries')
