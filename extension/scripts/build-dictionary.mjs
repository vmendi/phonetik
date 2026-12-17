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
// An isolated-world script keeps the resource private to the extension.
writeFileSync(
  'dist/lexicon.js',
  'globalThis.phonetikIndex ??= JSON.parse(' +
    JSON.stringify(JSON.stringify(index)) +
    ');\n',
)
console.log(Object.keys(index).length, 'dictionary entries')
