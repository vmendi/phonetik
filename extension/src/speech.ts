// Speech is a reading of the spelling. The browser chooses the pronunciation.
export function playback() {
  const synth = window.speechSynthesis
  let pending = 0
  // Chrome can return an empty list on the first interaction.
  const ready = new Promise<void>(resolve => {
    if (!synth || synth.getVoices().length) return resolve()
    const done = () => {
      clearTimeout(timeout)
      synth.removeEventListener('voiceschanged', done)
      resolve()
    }
    const timeout = window.setTimeout(done, 1500)
    synth.addEventListener('voiceschanged', done)
  })
  let current: SpeechSynthesisUtterance | undefined
  let update = () => {}
  let label = ''

  function stop() {
    pending++
    if (!current) return
    current = undefined
    synth.cancel()
    update()
  }

  function controls(parent: HTMLElement, word: string, passage: string) {
    const row = document.createElement('div')
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px'
    const status = document.createElement('div')
    status.setAttribute('role', 'status')
    status.style.cssText = 'font:12px/1.4 system-ui;color:#c5d9dd;margin-top:6px'
    function button(text: string, action: () => void) {
      const b = document.createElement('button')
      b.type = 'button'
      b.style.cssText = 'cursor:pointer;border:0;border-radius:6px;background:#b9f7de;color:#142c34;font:600 13px system-ui;padding:6px 9px'
      b.textContent = text
      b.onclick = e => {
        if (e.isTrusted) action()
      }
      row.append(b)
      return b
    }

    async function play(text: string, description: string) {
      stop()
      const request = pending
      await ready
      if (request !== pending) return
      const voices = synth?.getVoices().filter(v =>
        v.localService && /^en[-_]US$/i.test(v.lang))
      const voice = voices?.find(v => v.name === 'Samantha') ?? voices?.[0]
      if (!voice) {
        status.textContent = 'No offline US English voice available. Install one in system settings and retry.'
        return
      }
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.onend = () => {
        if (current !== utterance) return
        current = undefined
        update()
      }
      utterance.onerror = () => {
        if (current !== utterance) return
        current = undefined
        update()
        status.textContent = 'Playback failed. Try a shorter selection or check your system voice.'
      }
      current = utterance
      label = description
      update()
      synth.speak(utterance)
    }

    button('Hear word', () => play(word, word))
    if (passage !== word) button('Hear passage', () => play(passage, 'passage'))
    const cancel = button('Stop', stop)
    update = () => {
      cancel.hidden = !current
      status.textContent = current ? 'Playing · ' + label : 'US voice reads the spelling. Audio may differ from IPA.'
    }
    update()
    parent.append(row, status)
  }
  return { controls, stop }
}
