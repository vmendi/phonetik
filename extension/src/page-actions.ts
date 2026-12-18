import { focusMenu, savedFocus } from './focus-menu'
import {
  ALL,
  SZ,
  SZ_EXCEPTIONS,
  VF,
  VF_EXCEPTIONS,
  TH,
  ED,
  VOWELS,
  SCHWAS,
} from './focus'

const section = document.querySelector<HTMLElement>('#page')!
const add = document.querySelector<HTMLButtonElement>('#add')!
const remove = document.querySelector<HTMLButtonElement>('#remove')!
const result = document.querySelector('#result')!
const focus = focusMenu(
  (mask) => run('page-add', mask),
  () => {},
)
document.querySelector('#split')!.append(focus.arrow)
section.append(focus.panel)
function display(mask: number) {
  document.querySelector('#mode')!.textContent =
    mask === ALL
      ? 'All words'
      : [
          mask & VOWELS && 'Vowels',
          mask & SZ && (mask & SZ_EXCEPTIONS ? 'S/Z exceptions' : 'S and Z'),
          mask & VF && (mask & VF_EXCEPTIONS ? 'V/F exceptions' : 'V and F'),
          mask & TH && 'TH',
          mask & ED && '-ed',
          mask & SCHWAS && 'Schwas',
        ]
          .filter(Boolean)
          .join(' + ')
}
void savedFocus().then(display)
add.onclick = () => run('page-add')
remove.onclick = () => run('page-remove')
document.addEventListener('click', (e) => {
  if (e.target !== focus.arrow && !focus.panel.contains(e.target as Node))
    focus.close()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !focus.panel.hidden) {
    e.preventDefault()
    focus.close()
    focus.arrow.focus()
  }
})
async function run(action: 'page-add' | 'page-remove', mask?: number) {
  focus.close()
  add.disabled = remove.disabled = focus.arrow.disabled = true
  result.textContent = action === 'page-add' ? 'Adding IPA…' : 'Restoring text…'
  try {
    mask ??= await savedFocus()
    display(mask)
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    if (tab?.id === undefined) throw new Error()
    if (!(await chrome.runtime.sendMessage({ activate: tab.id }))) throw new Error()
    const reply = await chrome.tabs.sendMessage(
      tab.id,
      { action, mask },
      { frameId: 0 },
    )
    if (typeof reply !== 'string') throw new Error()
    result.textContent = reply
  } catch {
    result.textContent =
      'Open a regular webpage or refresh the tab and try again.'
  } finally {
    add.disabled = remove.disabled = focus.arrow.disabled = false
  }
}

const access = document.querySelector<HTMLSelectElement>('#access')!
const note = document.querySelector('#access-note')!
const allSites = ['http://*/*', 'https://*/*']
async function setupAccess() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id || !tab.url || !/^https?:\/\//.test(tab.url) ||
      !(await chrome.runtime.sendMessage({ activate: tab.id }))) {
    note.textContent = 'Open an ordinary webpage to use Phonetik.'
    return
  }
  const url = new URL(tab.url)
  const site = url.protocol + '//' + url.hostname + '/*'
  async function showAccess() {
    const { origins = [] } = await chrome.permissions.getAll()
    access.value = allSites.every(s => origins.includes(s)) ? 'all'
      : origins.includes(site) ? 'site' : 'click'
    note.textContent = access.value === 'site' ? url.hostname : ''
    access.disabled = false
  }
  await showAccess()
  access.onchange = async () => {
    access.disabled = true
    const choice = access.value
    let warning = ''
    try {
      const { origins = [] } = await chrome.permissions.getAll()
      if (choice !== 'all' && allSites.some(s => origins.includes(s)))
        await chrome.permissions.remove({ origins: allSites })
      if (choice === 'click') {
        await chrome.permissions.remove({ origins: [site] })
        warning = 'Reload open pages to clear existing menus.'
      } else {
        const granted = await chrome.permissions.request({
          origins: choice === 'all' ? allSites : [site],
        })
        if (!granted) warning = 'Permission declined. Check your setting above.'
      }
    } catch {
      warning = 'Could not change access. Check Chrome’s site settings.'
    }
    await showAccess()
    if (warning) note.textContent = warning
  }
}
void setupAccess()
