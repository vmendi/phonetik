import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'

const model = 'phonon-31m-en/resolve/0a1604157a6c659480e779361a61f809451d0d49/'
const voice =
  'phonon-voices/resolve/48cc4f312168a83651a71485b58640f09ad4bc36/voices/LMDIYE0Oa377Qh6Z.safetensors'
const files = {
  'model.q8.gguf':
    'a7d9aad2cd6dc66473f24a08bc6d2939030ef4d751ef82349361fbef3272dbae',
  'tokenizer.json':
    '691a00068fa7b989f2f3e5ae5daa2d1a5bb319f2d5360deafcfb19a8bb6e7936',
  'config.json':
    'b5d0f88353638370d94035b7d73d7d6577c0554d78f8d7ecfd40490aae39ae85',
  'Easton.safetensors':
    '45c582673cb20edb04ddcca2b5a8865ddfb0a82599efadb269021e87d20fbdd4',
  LICENSE: 'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
}
const cache = 'node_modules/.cache/phonon/'
mkdirSync(cache, { recursive: true })
mkdirSync('dist/model', { recursive: true })
const sources = []
for (const [name, expected] of Object.entries(files)) {
  const url =
    'https://huggingface.co/gradium/' +
    (name === 'Easton.safetensors' ? voice : model + name)
  sources.push(url)
  const path = cache + name
  let bytes
  if (existsSync(path)) bytes = readFileSync(path)
  else {
    const response = await fetch(url)
    if (!response.ok) throw Error(name + ' download failed ' + response.status)
    bytes = Buffer.from(await response.arrayBuffer())
  }
  if (createHash('sha256').update(bytes).digest('hex') !== expected)
    throw Error('Invalid Phonon asset. Remove ' + path + ' and rebuild.')
  if (!existsSync(path)) writeFileSync(path, bytes)
  writeFileSync('dist/model/' + name, bytes)
}
writeFileSync(
  'dist/model/NOTICE.txt',
  ['Gradium Phonon 31M English and Easton voice, Apache 2.0', ...sources].join(
    '\n',
  ),
)
// Keep native ES modules and the WASM worker together. No runtime CDN.
cpSync('node_modules/phonon-tts', 'dist/phonon', { recursive: true })
