import { createHash } from 'node:crypto'
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'

const selected = process.env.PHONETIK_MODEL ?? '40m'
if (!['31m', '40m'].includes(selected)) throw Error('Unknown Phonon model')
const large = selected === '40m'
const model = large
  ? 'phonon-40m-en/resolve/7f272ab628805f627d4551034d9b7be3555723e9/'
  : 'phonon-31m-en/resolve/0a1604157a6c659480e779361a61f809451d0d49/'
const voiceBase =
  'phonon-voices/resolve/48cc4f312168a83651a71485b58640f09ad4bc36/voices/'
const ids = {
  'Easton.safetensors': 'LMDIYE0Oa377Qh6Z',
  'Micah.safetensors': '40QrMVgAxFiUnP9f',
  'Zoey.safetensors': 'NbpkqMVS3CJeq2j8',
  'Juniper.safetensors': 'NIWIOv5vTi5eRMj8',
}
const files = {
  'model.q8.gguf': large
    ? 'f6acc8f43cb296be31341b4428a6f01b6402659cd0039b624c4aea224936cf95'
    : 'a7d9aad2cd6dc66473f24a08bc6d2939030ef4d751ef82349361fbef3272dbae',
  'tokenizer.json':
    '691a00068fa7b989f2f3e5ae5daa2d1a5bb319f2d5360deafcfb19a8bb6e7936',
  'config.json': large
    ? 'f6852aa041b306de1f34bbe6dc38f17073cc332e'
    : 'b5d0f88353638370d94035b7d73d7d6577c0554d78f8d7ecfd40490aae39ae85',
  'Easton.safetensors':
    '45c582673cb20edb04ddcca2b5a8865ddfb0a82599efadb269021e87d20fbdd4',
  'Micah.safetensors':
    '0de1098d1051686a138d068e83ff09deb5053328bc74ec9541a1fdb90bfc24da',
  'Zoey.safetensors':
    '97c7f8c253413574406ab80dd23f49c3ebb2517163b00a9bf86b9c4cf43e7e23',
  'Juniper.safetensors':
    '444378eb06b7c492b86e8fc7d13e4db1a3c0cf3e68891a960bf6f0a41a13ef35',
  LICENSE: 'c71d239df91726fc519c6eb72d318ec65820627232b2f796219e87dcf35d0ab4',
}
const terms = 'https://creativecommons.org/licenses/by-nc/4.0/legalcode.txt'
if (large)
  files['LICENSE-CC-BY-NC.txt'] =
    '41003d4a74749c0220e33dd415042164b5a1093ed401f36277234f772d22d3d0'
const cache = 'node_modules/.cache/phonon/'
mkdirSync(cache + selected, { recursive: true })
const prepare = process.argv.includes('--prepare')
if (!prepare) mkdirSync('dist/model', { recursive: true })
const sources = []
for (const [name, expected] of Object.entries(files)) {
  const gated =
    large && ['model.q8.gguf', 'config.json', 'tokenizer.json'].includes(name)
  const url =
    name === 'LICENSE-CC-BY-NC.txt'
      ? terms
      : name === 'LICENSE' && large
        ? 'https://huggingface.co/gradium/phonon-31m-en/resolve/0a1604157a6c659480e779361a61f809451d0d49/LICENSE'
        : 'https://huggingface.co/gradium/' +
          (ids[name] ? voiceBase + ids[name] + '.safetensors' : model + name)
  sources.push(url)
  const path =
    cache + (large && !ids[name] && name !== 'LICENSE' ? '40m/' : '') + name
  let bytes
  if (existsSync(path)) bytes = readFileSync(path)
  else if (gated && process.env.PHONETIK_MODEL_DIR) {
    bytes = readFileSync(process.env.PHONETIK_MODEL_DIR + '/' + name)
  } else {
    const token = gated && process.env.HF_TOKEN
    const response = await fetch(
      url,
      token ? { headers: { Authorization: 'Bearer ' + token } } : {},
    )
    if (gated && [401, 403].includes(response.status))
      throw Error(
        'Phonon 40M requires access at https://huggingface.co/gradium/phonon-40m-en and a local HF_TOKEN or PHONETIK_MODEL_DIR.',
      )
    if (!response.ok) throw Error(name + ' download failed ' + response.status)
    bytes = Buffer.from(await response.arrayBuffer())
  }
  // Hugging Face publishes a Git blob ID for the small config and SHA-256 for weights.
  const hash =
    expected.length === 40
      ? createHash('sha1').update('blob ' + bytes.length + '\0')
      : createHash('sha256')
  if (hash.update(bytes).digest('hex') !== expected)
    throw Error('Invalid Phonon asset. Remove ' + path + ' and rebuild.')
  if (!existsSync(path)) writeFileSync(path, bytes)
  if (!prepare) writeFileSync('dist/model/' + name, bytes)
}
if (prepare) process.exit(0)
console.log('Packaged Phonon', selected)
writeFileSync(
  'dist/model/NOTICE.txt',
  [
    large
      ? 'Gradium Phonon 40M English, unchanged, CC BY-NC 4.0 (noncommercial use only)'
      : 'Gradium Phonon 31M English, Apache 2.0',
    'Gradium Easton, Micah, Zoey and Juniper voices, Apache 2.0',
    ...sources,
  ].join('\n'),
)
// Keep native ES modules and the WASM worker together. No runtime CDN.
cpSync('node_modules/phonon-tts', 'dist/phonon', { recursive: true })

const core = 'node_modules/@soundtouchjs/core/'
mkdirSync('dist/stretch', { recursive: true })
for (const name of [
  'Stretch',
  'AbstractSamplePipe',
  'FifoSampleBuffer',
  'CircularSampleBuffer',
]) {
  cpSync(core + '.dist/' + name + '.js', 'dist/stretch/' + name + '.js')
}
cpSync(core + 'LICENSE', 'dist/stretch/LICENSE')
writeFileSync(
  'dist/settings.js',
  'export const modelName = ' +
    JSON.stringify('Phonon ' + selected.toUpperCase()) +
    '\nexport const voices = ' +
    JSON.stringify(Object.keys(ids).map((file) => file.split('.')[0])) +
    '\n',
)
