import { voices } from './settings.js'
export { voices }
export function preferences() {
  const voice = localStorage.getItem('voice')
  const speed = Number(localStorage.getItem('speed'))
  return {
    voice: voices.includes(voice) ? voice : 'Easton',
    speed: speed >= 0.5 && speed <= 1.5 ? speed : 1,
  }
}
