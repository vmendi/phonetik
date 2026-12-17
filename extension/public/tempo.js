import Stretch from './stretch/Stretch.js'

// One overlap window per utterance keeps pitch continuous across model frames.
export async function* adjustTempo(chunks, sampleRate, speed) {
  if (speed === 1) return yield* chunks
  const pipe = new Stretch({ sampleRate, createBuffers: true })
  pipe.tempo = speed
  let input = 0
  let sent = 0
  function drain() {
    pipe.process()
    const frames = Math.min(
      pipe.outputBuffer.frameCount,
      Math.round(input / speed) - sent,
    )
    if (frames <= 0) return
    const stereo = new Float32Array(frames * 2)
    pipe.outputBuffer.receiveSamples(stereo, frames)
    const mono = new Float32Array(frames)
    for (let i = 0; i < frames; i++) mono[i] = stereo[i * 2]
    sent += frames
    return mono
  }
  for await (const samples of chunks) {
    input += samples.length
    const stereo = new Float32Array(samples.length * 2)
    for (let i = 0; i < samples.length; i++)
      stereo[i * 2] = stereo[i * 2 + 1] = samples[i]
    pipe.inputBuffer.putSamples(stereo)
    const output = drain()
    if (output) yield output
  }
  // Complete the final window and discard the padding.
  pipe.inputBuffer.putSamples(new Float32Array(sampleRate))
  const last = drain()
  if (last) yield last
}
