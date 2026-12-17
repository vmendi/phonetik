import { modelName } from './settings.js'
import { voices, preferences } from './preferences.js'

document.querySelector('#model').textContent = modelName
const saved = preferences()
const slider = document.querySelector('#speed')
const preview = document.querySelector('#preview')
const status = document.querySelector('[role=status]')
let request = 0
let port
function stop(message = '') {
  request++
  port?.disconnect()
  port = undefined
  status.textContent = message
  preview.classList.remove('active')
  preview.textContent = 'Preview voice'
}

for (const name of voices) {
  const label = document.createElement('label')
  const choice = document.createElement('input')
  choice.type = 'radio'
  choice.name = 'voice'
  choice.value = name
  choice.checked = saved.voice === name
  choice.onchange = () => {
    stop()
    localStorage.setItem('voice', name)
  }
  label.append(choice, name)
  document.querySelector('#voices').append(label)
}
function displaySpeed() {
  document.querySelector('output').value = slider.valueAsNumber.toFixed(2) + '×'
}
slider.value = String(saved.speed)
displaySpeed()
slider.oninput = () => {
  stop()
  localStorage.setItem('speed', slider.value)
  displaySpeed()
}
document.querySelector('#reset').onclick = () => {
  slider.value = '1'
  slider.dispatchEvent(new Event('input'))
}
preview.onclick = async () => {
  if (preview.classList.contains('active')) return stop()
  const id = ++request
  const fail = () => {
    if (id === request) stop('Preview unavailable. Please try again.')
  }
  status.textContent = ''
  preview.classList.add('active')
  preview.textContent = 'Stop preview'
  try {
    const ready = await chrome.runtime.sendMessage('prepare-audio')
    if (id !== request) return
    if (!ready) return fail()
    port = chrome.runtime.connect({ name: 'phonetik-audio' })
    port.onDisconnect.addListener(fail)
    port.onMessage.addListener((message) => {
      if (message.id !== request) return
      if (message.state === 'error') fail()
      if (message.state === 'done') stop()
    })
    port.postMessage({ id, text: 'We were ready to share the new design.' })
  } catch {
    fail()
  }
}
