import { ALL, focusParts, inlineReadings, practiceReading } from './focus'
import { readingFor } from './cards'
import { savedFocus } from './focus-menu'
import {
  annotations,
  owner,
  selectionMenu,
  selectedText,
  selectionKinds,
  english,
} from './selection'
import { playback } from './speech'
import { words, type Index } from './words'

let index: Index | undefined
// A toolbar conversion belongs to this document, independent of saved filters.
let pageApplied = false
// Reuse one wrapper for each original text node, even across disjoint additions.
const wrappers = new Map<HTMLElement, Text>()
let tip: ReturnType<typeof tooltip> | undefined

function describeReadings(box: HTMLElement, original: string, variants: string[]) {
  const reading = readingFor(original)
  const format = (ipa: string[]) => ipa.map(v => '/' + v + '/').join('  ·  ')
  if (!reading) {
    const target = practiceReading(original, variants)
    if (target) {
      const extra = document.createElement('div')
      extra.textContent = 'Also listed ' + format(variants.filter(v => v !== target))
      box.append('Practice ' + format([target]), extra)
    } else box.append(variants.length ? format(variants) : 'No dictionary entry')
    return
  }
  const note = document.createElement('div')
  note.style.cssText = 'font:14px/1.45 system-ui;color:#f3fafb;margin:5px 0 8px'
  note.textContent = reading.note ?? ''
  if (!('rows' in reading)) {
    box.append(format(variants), note)
    if (!reading.example) return
    const phrase = document.createElement('div')
    phrase.style.cssText = 'font:italic 14px/1.5 system-ui;color:#ffc399;margin-bottom:10px'
    phrase.textContent = reading.example
    box.append(phrase)
    return
  }
  const list = document.createElement('div')
  list.style.cssText = 'display:grid;grid-template-columns:auto 1fr;gap:6px 13px;margin:6px 0 11px;align-items:baseline'
  const extra = new Set(variants)
  for (const {role, ipa, example} of reading.rows) {
    const label = document.createElement('span')
    label.style.cssText = 'font:500 13px/1.5 system-ui;color:#ffc399'
    label.textContent = role
    const pronunciation = document.createElement('div')
    const symbols = document.createElement('span')
    symbols.textContent = format(ipa)
    pronunciation.append(symbols)
    const phrase = document.createElement('div')
    phrase.style.cssText = 'font:14px/1.4 system-ui;color:#f3fafb'
    phrase.textContent = example
    pronunciation.append(phrase)
    list.append(label, pronunciation)
    for (const v of ipa) extra.delete(v)
  }
  box.append(list)
  if (extra.size) box.append('Also listed ' + format([...extra]))
  if (reading.note) box.append(note)
}

function tooltip() {
  const audio = playback()
  let timer: number | undefined
  const keep = () => window.clearTimeout(timer)
  const leave = () => {
    keep()
    timer = window.setTimeout(hide, 320)
  }
  const host = document.createElement('div')
  host.popover = 'manual'
  host.style.cssText =
    'all:initial!important;position:fixed!important;inset:auto!important;pointer-events:auto!important'
  const root = host.attachShadow({ mode: 'open' })
  const box = document.createElement('div')
  box.style.cssText =
    'background:#142c34;color:#a8d9ff;border:1px solid #30505b;border-radius:10px;padding:10px 14px;box-shadow:0 5px 18px #00152233;font:17px/1.45 Arial,sans-serif;max-width:min(310px,80vw);max-height:calc(100vh - 36px);overflow:auto;overflow-wrap:anywhere;text-align:left'
  root.append(box)
  let activeWord: HTMLElement | undefined
  function highlight(word?: HTMLElement) {
    if (activeWord) {
      for (const property of ['background-color', 'color', 'border-radius'])
        activeWord.style.removeProperty(property)
    }
    activeWord = word
    if (!word) return
    word.style.setProperty('background-color', '#dceeff', 'important')
    word.style.setProperty('color', '#142c34', 'important')
    word.style.setProperty('border-radius', '0.15em', 'important')
  }
  const hide = () => {
    keep()
    highlight()
    host.remove()
  }
  host.onpointerenter = keep
  host.onpointerleave = leave
  function show(
    word: HTMLElement,
    original: string,
    variants: string[],
    passage: string,
  ) {
    keep()
    const title = document.createElement('strong')
    title.style.cssText =
      'display:block;color:white;font:600 14px/1.6 system-ui'
    title.textContent = original
    box.replaceChildren(title)
    describeReadings(box, original, variants)
    if (variants.length) audio.warm()
    if (variants.length) audio.controls(box, original, passage)
    document.documentElement.append(host)
    host.showPopover()
    highlight(word)
    const r = word.getBoundingClientRect()
    const x = r.left + (r.width - host.offsetWidth) / 2
    const y = r.top - host.offsetHeight - 8
    host.style.setProperty(
      'left',
      Math.max(6, Math.min(innerWidth - host.offsetWidth - 6, x)) + 'px',
      'important',
    )
    host.style.setProperty(
      'top',
      (y < 6 ? Math.min(r.bottom + 8, innerHeight - host.offsetHeight - 6) : y) + 'px',
      'important',
    )
  }
  return {
    show,
    hide,
    leave,
    hearWord: audio.hearWord,
    warm: audio.warm,
    dispose: audio.dispose,
    stop: audio.stop,
  }
}

function fullIPA(span: HTMLElement, ipa: string) {
  span.textContent = ipa
  span.style.setProperty(
    'font-family',
    'Arial,Helvetica,sans-serif',
    'important',
  )
}

function underlineAlternatives(span: HTMLElement) {
  span.style.setProperty('text-decoration', 'underline dotted 1px', 'important')
  span.style.setProperty('text-underline-offset', '0.17em', 'important')
}

function convert(index: Index, mask: number, range: Range, wholePage = false) {
  const root = range.commonAncestorContainer
  if (!document.body.contains(root)) return
  const selectionText = wholePage ? undefined : english(range)
  const changes: { node: Text; replacement: Node }[] = []
  const upgrades = new Set<HTMLElement>()
  for (const { node: n, parent, start, end } of selectedText(range)) {
    const existing = annotations.get(parent)
    if (existing) {
      if (
        pageApplied &&
        mask === ALL &&
        existing.focused &&
        parent.textContent === existing.rendered
      )
        upgrades.add(parent)
      continue
    }
    if (
      wholePage &&
      parent.closest(
        'noscript,template,[inert],[aria-hidden="true"],[role="button"],[role="textbox"],[contenteditable]',
      )
    )
      continue
    const passage = selectionText ?? n.data.trim()
    const tokens = words(n.data, start, end, index)
    if (!tokens.length) continue
    const wrapper = document.createDocumentFragment()
    let pos = 0
    for (const { original, offset, variants } of tokens) {
      let hasAmbiguity = false
      const span = document.createElement('span')
      span.style.cssText =
        'all:unset!important;display:inline!important;text-transform:none!important'
      if (mask === ALL) {
        if (variants.length) fullIPA(span, inlineReadings(original, variants)[0])
        else span.textContent = original
      } else {
        if (!variants.length) continue
        const parts = focusParts(original, variants[0], mask, index)
        if (!parts.length) continue
        for (const part of parts) {
          if (!part.sound) {
            span.append(part.text)
            continue
          }
          const mark = document.createElement('span')
          mark.style.cssText =
            'all:unset!important;display:inline!important;background:#a8d9ff!important;color:#082c55!important;border-radius:.22em!important;font-family:Arial,Helvetica,sans-serif!important;font-weight:600!important'
          if (part.ambiguous) {
            hasAmbiguity = true
            mark.style.setProperty('text-decoration', 'underline solid currentColor .1em', 'important')
            mark.style.setProperty('text-underline-offset', '.06em', 'important')
            mark.style.setProperty('text-decoration-skip-ink', 'none', 'important')
          }
          mark.textContent = part.text
          owner.set(mark, span)
          span.append(mark)
        }
      }
      const annotation = {
        original,
        rendered: span.textContent!,
        variants,
        focused: mask !== ALL,
        passage,
      }
      annotations.set(span, annotation)
      if (variants.length > 1 && !hasAmbiguity) underlineAlternatives(span)
      if (!variants.length) {
        span.style.setProperty('text-decoration', 'underline dashed #a97a46', 'important')
        span.style.setProperty('text-underline-offset', '0.17em', 'important')
      }
      if (
        variants.length &&
        !parent.closest('a[href], [role="link"], [role="button"]')
      ) {
        span.style.setProperty('cursor', 'pointer', 'important')
        span.onclick = (event) => {
          if (
            !event.isTrusted ||
            event.button !== 0 ||
            event.detail > 1 ||
            event.altKey ||
            event.ctrlKey ||
            event.metaKey ||
            event.shiftKey ||
            !getSelection()?.isCollapsed
          )
            return
          tip?.hearWord(original)
        }
      }
      span.onpointerenter = (event) => {
        if (!event.buttons && getSelection()?.isCollapsed)
          tip?.show(span, original, variants, annotation.passage)
      }
      span.onpointerleave = () => tip?.leave()
      wrapper.append(n.data.slice(pos, offset), span)
      pos = offset + original.length
    }
    if (!pos) continue
    wrapper.append(n.data.slice(pos))
    if (wrappers.has(parent)) {
      changes.push({ node: n, replacement: wrapper })
    } else {
      const outer = document.createElement('span')
      outer.style.cssText = 'all:unset!important;display:inline!important'
      outer.append(wrapper)
      wrappers.set(outer, n)
      changes.push({ node: n, replacement: outer })
    }
  }
  if (!changes.length && !upgrades.size) return
  if (!tip) {
    tip = tooltip()
    document.addEventListener('scroll', tip.hide, true)
  }
  tip.warm()
  getSelection()?.removeAllRanges()
  // Apply once per word, after walking the live range. A highlighted word
  // can have several nested marks and no longer has its English spelling.
  for (const span of upgrades) {
    const word = annotations.get(span)!
    word.rendered = inlineReadings(word.original, word.variants)[0]
    word.focused = false
    word.passage = selectionText ?? word.passage
    fullIPA(span, word.rendered)
    if (word.variants.length > 1) underlineAlternatives(span)
  }
  for (const { node, replacement } of changes) node.replaceWith(replacement)
}

function restore(range?: Range) {
  const targets = range
    ? new Set(Array.from(selectedText(range), (part) => part.parent))
    : undefined
  tip?.hide()
  tip?.stop()
  for (const [wrapper, node] of wrappers) {
    if (!wrapper.isConnected) {
      wrappers.delete(wrapper)
      continue
    }
    for (const child of Array.from(wrapper.children)) {
      if (!(child instanceof HTMLElement) || (targets && !targets.has(child)))
        continue
      const word = annotations.get(child)
      if (!word) continue
      if (child.textContent === word.rendered) child.replaceWith(word.original)
      else child.replaceWith(...child.childNodes)
    }
    if (
      Array.from(wrapper.children).some(
        (el) => el instanceof HTMLElement && annotations.has(el),
      )
    )
      continue
    wrappers.delete(wrapper)
    if (!wrapper.childElementCount && node.data === wrapper.textContent)
      wrapper.replaceWith(node)
    else wrapper.replaceWith(...wrapper.childNodes)
  }
  getSelection()?.removeAllRanges()
  if (!wrappers.size) pageApplied = false
  if (!wrappers.size && tip) {
    document.removeEventListener('scroll', tip.hide, true)
    tip.dispose()
    tip = undefined
  }
}

function shouldRestore() {
  if (!wrappers.size) return false
  const sel = getSelection()
  return (
    !sel?.rangeCount || sel.isCollapsed || selectionKinds(sel.getRangeAt(0)).ipa
  )
}

let busy = false
async function toggle(action?: 'add' | 'remove', mask?: number) {
  if (busy) return
  busy = true
  try {
    menu.dismiss()
    const selection = getSelection()
    const range =
      selection?.rangeCount && !selection.isCollapsed
        ? selection.getRangeAt(0)
        : undefined
    // A stale popup must never turn a selection-only removal into restore-all.
    if (action && !range) return
    if (action === 'remove' || (!action && shouldRestore())) {
      restore(range)
    } else if (range && selection) {
      mask ??= pageApplied ? ALL : await savedFocus()
      index ??= JSON.parse(await chrome.runtime.sendMessage('dictionary'))
      if (index && selection.rangeCount && selection.getRangeAt(0) === range)
        convert(index, mask, range)
    }
  } finally {
    busy = false
  }
}

function refreshMenu() {
  if (chrome.runtime.id) void chrome.runtime.sendMessage('passage-changed')
}
let menu: ReturnType<typeof selectionMenu>
const state = globalThis as typeof globalThis & { phonetikReady?: boolean }
if (!state.phonetikReady) {
  state.phonetikReady = true
  install()
}

function install() {
  menu = selectionMenu(
    () => pageApplied,
    () => tip?.hide(),
    async (action, mask) => {
      await toggle(action, mask)
      refreshMenu()
    },
  )
  let menuTimer = 0
  document.addEventListener('selectionchange', () => {
    clearTimeout(menuTimer)
    if (wrappers.size) menuTimer = window.setTimeout(refreshMenu, 80)
  })
  chrome.runtime.onMessage.addListener((command, _, reply) => {
    if (command?.action === 'page-add' || command?.action === 'page-remove') {
      changePage(command.action === 'page-add', command.mask).then(reply, () =>
        reply('Could not update this page. Try refreshing the tab.'),
      )
      return true
    }
    if (command === 'status') reply(shouldRestore())
    if (command !== 'toggle') return
    toggle().finally(() => reply(shouldRestore()))
    return true
  })
}

// Keep the visible block in place even if earlier paragraphs wrap differently.
async function changePage(add: boolean, mask: number) {
  if (busy || !document.body) return 'Page is busy. Try again.'
  busy = true
  try {
    menu.dismiss()
    if (add)
      index ??= JSON.parse(await chrome.runtime.sendMessage('dictionary'))
    const x = scrollX,
      y = scrollY
    const anchor = document
      .elementFromPoint(innerWidth / 2, innerHeight / 3)
      ?.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,article,section,div')
    const top = anchor?.getBoundingClientRect().top ?? 0
    const hadWords = wrappers.size > 0
    restore()
    if (add && index) {
      const range = document.createRange()
      range.selectNodeContents(document.body)
      convert(index, mask, range, true)
      pageApplied = wrappers.size > 0
    }
    const target =
      y && anchor?.isConnected
        ? scrollY + (anchor.getBoundingClientRect().top - top)
        : y
    scrollTo({ left: x, top: target, behavior: 'instant' })
    refreshMenu()
    if (add)
      return wrappers.size
        ? 'IPA applied to this page.'
        : 'No matching words found.'
    return hadWords ? 'Original text restored.' : 'No IPA to remove.'
  } finally {
    busy = false
  }
}
