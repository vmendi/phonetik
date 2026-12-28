// The offscreen document owns synthesis. A port ties playback to this passage.
export function playback(onState: (state: string) => void = () => {}) {
  let connecting: Promise<chrome.runtime.Port> | undefined
  let port: chrome.runtime.Port | undefined
  let request = 0
  let state = ''
  let label = ''
  let render = () => {}
  function update() {
    render()
    onState(state)
  }
  let disposed = false

  function connect() {
    return (connecting ??= chrome.runtime
      .sendMessage('prepare-audio')
      .then((ok) => {
        if (!ok || disposed) throw Error('Audio unavailable')
        const channel = chrome.runtime.connect({ name: 'phonetik-audio' })
        port = channel
        channel.onDisconnect.addListener(() => {
          void chrome.runtime.lastError
          if (port !== channel) return
          port = connecting = undefined
          if (state) state = 'error'
          update()
        })
        channel.onMessage.addListener((message) => {
          if (message.id !== request) return
          state = message.state === 'done' ? '' : message.state
          update()
        })
        return channel
      })
      .catch((error) => {
        connecting = undefined
        throw error
      }))
  }
  function warm() {
    void connect().catch(() => {})
  }
  function stop() {
    request++
    if (state && port) port.postMessage({})
    state = ''
    update()
  }
  function dispose() {
    disposed = true
    request++
    port?.disconnect()
  }
  async function play(text: string, description: string) {
    const id = ++request
    label = description
    state = 'loading'
    update()
    try {
      const channel = await connect()
      if (id === request) channel.postMessage({ text, id })
    } catch {
      if (id === request) {
        state = 'error'
        update()
      }
    }
  }
  function hearWord(word: string) {
    void play(word, word)
  }
  function controls(parent: HTMLElement, word: string, passage: string) {
    const row = document.createElement('div')
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px'
    const status = document.createElement('div')
    status.setAttribute('role', 'status')
    status.style.cssText =
      'font:12px/1.4 system-ui;color:#c5d9dd;margin-top:6px'
    function button(text: string, action: () => void) {
      const b = document.createElement('button')
      b.type = 'button'
      b.style.cssText =
        'cursor:pointer;border:0;border-radius:6px;background:#b9f7de;color:#142c34;font:600 13px system-ui;padding:6px 9px'
      b.textContent = text
      b.onclick = (e) => {
        if (e.isTrusted) action()
      }
      row.append(b)
      return b
    }

    button('Hear word', () => hearWord(word))
    if (passage && passage !== word) button('Hear passage', () => play(passage, 'passage'))
    const cancel = button('Stop', stop)
    render = () => {
      cancel.hidden = state !== 'loading' && state !== 'playing'
      status.textContent =
        state === 'playing'
          ? 'Playing · ' + label
          : state === 'loading'
            ? 'Preparing audio…'
            : state === 'error'
              ? 'Offline playback failed. Try again.'
              : 'US voice reads the spelling. Audio may differ from IPA.'
    }
    update()
    parent.append(row, status)
  }
  return { controls, hearWord, warm, dispose, play, stop }
}
