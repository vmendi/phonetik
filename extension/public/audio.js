import { PhononTTS } from './phonon/index.js'

import { voices, preferences } from './preferences.js'
import { adjustTempo } from './tempo.js'

let loading
function load() {
  return (loading ??= PhononTTS.load({
    lang: 'en',
    device: 'cpu',
    threads: 1,
    cache: false,
    model: {
      weights: { q8: './model/model.q8.gguf' },
      tokenizer: './model/tokenizer.json',
      config: './model/config.json',
      voices: Object.fromEntries(
        voices.map((name) => [name, './model/' + name + '.safetensors']),
      ),
    },
  }).catch((error) => {
    loading = undefined
    throw error
  }))
}
void load().catch(() => {}) // Retry on demand if preloading failed.

let current
function finish(job, state = 'done') {
  if (current !== job) return
  current = undefined
  job.abort.abort()
  void job.audio?.close()
  if (job.port) job.port.postMessage({ id: job.id, state })
}

async function play(port, { text, id }) {
  if (current) finish(current)
  const job = (current = { port, id, abort: new AbortController() })
  try {
    const { voice, speed } = preferences()
    const audio = (job.audio = new AudioContext({ latencyHint: 'interactive' }))
    const [model] = await Promise.all([load(), audio.resume()])
    if (current !== job) return
    let next = 0
    let pending = 0
    let generated = false
    const stream = model.stream(text, { voice, signal: job.abort.signal })
    const trimmed = skipQuietStart(stream, model.sampleRate)
    for await (const samples of adjustTempo(trimmed, model.sampleRate, speed)) {
      if (current !== job) return
      const buffer = audio.createBuffer(1, samples.length, model.sampleRate)
      buffer.copyToChannel(samples, 0)
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(audio.destination)
      pending++
      source.onended = () => {
        if (--pending === 0 && generated) finish(job)
      }
      // Schedule against the audio clock, without waiting for the prior frame to end.
      const start = Math.max(next, audio.currentTime + 0.008)
      source.start(start)
      if (!next) port.postMessage({ id, state: 'playing' })
      next = start + buffer.duration
    }
    generated = true
    if (!pending) finish(job, next ? 'done' : 'error')
  } catch {
    finish(job, 'error')
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'phonetik-audio') return
  if (
    !port.sender?.tab &&
    port.sender?.url !== chrome.runtime.getURL('popup.html')
  )
    return
  port.onDisconnect.addListener(() => {
    if (current?.port === port) {
      current.port = null
      finish(current)
    }
  })
  port.onMessage.addListener((message) => {
    if (message.text) void play(port, message)
    else if (current?.port === port) finish(current)
  })
})

// Retain 30 ms before the first sound. Never remove pauses inside speech.
async function* skipQuietStart(stream, rate) {
  const lead = Math.round(rate * 0.03)
  let tail = new Float32Array()
  let started = false
  for await (const chunk of stream) {
    if (started) {
      yield chunk
      continue
    }
    const onset = chunk.findIndex((value) => Math.abs(value) >= 0.002)
    if (onset < 0) {
      tail = chunk.slice(-lead)
      continue
    }
    started = true
    const prefix = tail.slice(Math.max(0, tail.length + onset - lead))
    const rest = chunk.subarray(Math.max(0, onset - lead))
    const first = new Float32Array(prefix.length + rest.length)
    first.set(prefix)
    first.set(rest, prefix.length)
    yield first
  }
}
