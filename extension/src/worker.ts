const id = 'phonetik'
function options(active: boolean): chrome.contextMenus.CreateProperties {
  return {
    title: active ? 'Restore original text' : 'Convert to IPA',
    contexts: active ? ['all'] : ['selection'],
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() =>
    chrome.contextMenus.create({ id, ...options(false) }),
  )
})

async function ask(tab: number, command: string): Promise<boolean | undefined> {
  try {
    return await chrome.tabs.sendMessage(tab, command, { frameId: 0 })
  } catch {
    return undefined // Restricted or unloaded page.
  }
}

// Chrome's context menu is shared by tabs. Ignore stale replies when switching.
let revision = 0
async function refresh() {
  const current = ++revision
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  })
  const active = tab?.id && (await ask(tab.id, 'status'))
  if (current === revision)
    await chrome.contextMenus.update(id, options(!!active))
}
chrome.tabs.onActivated.addListener(refresh)
chrome.windows.onFocusChanged.addListener(refresh)
chrome.tabs.onUpdated.addListener((_, change, tab) => {
  if (tab.active && change.status) void refresh()
})
chrome.runtime.onStartup.addListener(refresh)

const busy = new Set<number>()
async function toggle(tab?: chrome.tabs.Tab, inFrame = false) {
  const target = tab?.id
  if (!target || busy.has(target)) return
  busy.add(target)
  try {
    await activate(target)
    await ask(target, inFrame ? 'toggle-frame' : 'toggle')
  } catch (error) {
    console.warn('Cannot run Phonetik on this page', error)
  } finally {
    busy.delete(target)
    await refresh()
  }
}
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === id) void toggle(tab, !!info.frameId)
})
chrome.commands.onCommand.addListener((name, tab) => {
  if (name === 'toggle-ipa') void toggle(tab)
})

// One audio document serves all tabs. Chrome can retire it after silence.
let opening: Promise<void> | undefined
async function ensureAudio() {
  if (await chrome.offscreen.hasDocument()) return
  await chrome.offscreen.createDocument({
    url: 'audio.html',
    reasons: [chrome.offscreen.Reason.AUDIO_PLAYBACK],
    justification:
      'Stream locally generated pronunciation audio when requested.',
  })
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message !== 'prepare-audio') return
  if (!sender.tab && sender.url !== chrome.runtime.getURL('popup.html')) return
  opening ??= ensureAudio().finally(() => {
    opening = undefined
  })
  opening.then(
    () => reply(true),
    () => reply(false),
  )
  return true
})

// Keep the dictionary private and load it only for a conversion.
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!sender.tab || sender.frameId !== 0) return
  if (message === 'passage-changed') void refresh()
  if (message !== 'dictionary') return
  fetch(chrome.runtime.getURL('lexicon.json'))
    .then((response) => response.text())
    .then(reply, () => reply(null))
  return true
})

// Only explicit gestures inject into an existing tab. Status probes stay passive.
async function activate(tabId: number) {
  if ((await ask(tabId, 'status')) !== undefined) return
  await chrome.scripting.executeScript({ target: { tabId }, files: ['reader.js'] })
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.url !== chrome.runtime.getURL('popup.html') ||
      !Number.isInteger(message?.activate)) return
  activate(message.activate).then(() => reply(true), () => reply(false))
  return true
})

// Chrome owns the site list. Keep one persistent top-frame registration in sync.
const readerId = 'phonetik-reader'
async function syncSites() {
  const { origins = [] } = await chrome.permissions.getAll()
  const matches = origins.filter(origin => /^https?:\/\//.test(origin))
  const scripts = await chrome.scripting.getRegisteredContentScripts({ ids: [readerId] })
  const script = { id: readerId, matches, js: ['reader.js'], runAt: 'document_start' as const }
  if (scripts.length && !matches.length)
    await chrome.scripting.unregisterContentScripts({ ids: [readerId] })
  else if (scripts.length) await chrome.scripting.updateContentScripts([script])
  else if (matches.length) await chrome.scripting.registerContentScripts([script])
}

let pending = Promise.resolve()
function scheduleSync() {
  pending = pending.then(syncSites).catch(() => console.warn('Cannot update Phonetik site access'))
}
chrome.permissions.onAdded.addListener(scheduleSync)
chrome.permissions.onRemoved.addListener(scheduleSync)
chrome.runtime.onStartup.addListener(scheduleSync)
chrome.runtime.onInstalled.addListener(async ({ previousVersion }) => {
  // Pre-1.0 builds required every site. Never treat that as an opt-in.
  if (previousVersion?.startsWith('0.'))
    await chrome.permissions.remove({ origins: ['http://*/*', 'https://*/*'] })
  scheduleSync()
})
