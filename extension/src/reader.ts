import { ALL, focusParts, inlineReadings, practiceReading } from './focus'
import { readingFor } from './cards'
import { savedFocus } from './focus-menu'
import {
  annotations,
  owner,
  selectionMenu,
  selectedText,
  selectionKinds,
  paragraphText,
} from './selection'
import { playback } from './speech'
import { words, type Index } from './words'

let index: Index | undefined
// The top page and its readable frames share the current toolbar conversion.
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
  const gap = 2
  const margin = 6
  let timer: number | undefined
  const keep = () => window.clearTimeout(timer)
  const leave = () => {
    keep()
    timer = window.setTimeout(hide, 320)
  }
  const host = document.createElement('div')
  host.popover = 'manual'
  host.style.cssText =
    'all:initial!important;position:fixed!important;inset:auto!important;pointer-events:auto!important;width:max-content!important'
  const root = host.attachShadow({ mode: 'open' })
  const box = document.createElement('div')
  box.style.cssText =
    'background:#142c34;color:#a8d9ff;border:1px solid #30505b;border-radius:10px;padding:10px 14px;box-shadow:0 5px 18px #00152233;font:17px/1.45 Arial,sans-serif;box-sizing:border-box;max-width:min(340px,calc(80vw + 30px));overflow:auto;overflow-wrap:anywhere;text-align:left'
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
  function enter(word: HTMLElement, pointer?: PointerEvent) {
    keep()
    if (activeWord === word) return
    if (activeWord && pointer) {
      // A diagonal move to a button can briefly cross a neighboring word.
      // Only defer a switch near the card, leaving the line's center responsive.
      const card = host.getBoundingClientRect()
      const distance = Math.max(card.top - pointer.clientY, pointer.clientY - card.bottom)
      if (
        pointer.clientX >= card.left && pointer.clientX <= card.right &&
        distance < activeWord.getBoundingClientRect().height * 0.4
      ) {
        timer = window.setTimeout(() => show(word), 150)
        return
      }
    }
    show(word)
  }
  function show(word: HTMLElement) {
    const document = word.ownerDocument
    if (!word.isConnected || !document.defaultView) return
    const { innerHeight, innerWidth } = document.defaultView
    const { original, variants } = annotations.get(word)!
    const title = document.createElement('strong')
    title.style.cssText =
      'display:block;color:white;font:600 14px/1.6 system-ui'
    title.textContent = original
    box.replaceChildren(title)
    describeReadings(box, original, variants)
    if (variants.length) {
      audio.warm()
      audio.controls(box, original, paragraphText(word))
    }
    box.style.maxHeight = ''
    document.documentElement.append(host)
    host.showPopover()
    highlight(word)
    const r = word.getBoundingClientRect()
    const width = host.offsetWidth
    const x = r.left + (r.width - width) / 2
    const below = innerHeight - r.bottom
    const above = r.top >= box.offsetHeight + gap + margin || r.top > below
    box.style.maxHeight = Math.max(0, (above ? r.top : below) - gap - margin) + 'px'
    // The transparent padding keeps the pointer over the popover all the way
    // to the word. Anchor that edge even when the playback controls resize.
    host.style.setProperty('padding', above ? `0 0 ${gap}px` : `${gap}px 0 0`, 'important')
    host.style.setProperty('bottom', above ? `calc(100% - ${r.top}px)` : 'auto', 'important')
    host.style.setProperty('top', above ? 'auto' : r.bottom + 'px', 'important')
    host.style.setProperty(
      'left',
      Math.max(margin, Math.min(innerWidth - width - margin, x)) + 'px',
      'important',
    )
  }
  return {
    enter,
    hide,
    leave,
    hearWord: audio.hearWord,
    warm: audio.warm,
    dispose: audio.dispose,
    stop: audio.stop,
  }
}

function underlineAlternatives(span: HTMLElement) {
  span.style.setProperty('text-decoration', 'underline dotted 1px', 'important')
  span.style.setProperty('text-underline-offset', '0.17em', 'important')
}

function convert(index: Index, mask: number, range: Range, wholePage = false) {
  const root = range.commonAncestorContainer
  const document = root.ownerDocument
  if (!document?.body?.contains(root)) return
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
        span.textContent = inlineReadings(original, variants)[0] ?? original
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
            'all:unset!important;display:inline!important;background:#a8d9ff!important;color:#082c55!important;border-radius:.22em!important'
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
            !document.getSelection()?.isCollapsed
          )
            return
          tip?.enter(span)
          tip?.hearWord(original)
        }
      }
      span.onpointerenter = (event) => {
        if (!event.buttons && document.getSelection()?.isCollapsed)
          tip?.enter(span, event)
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
  tip ??= tooltip()
  tip.warm()
  document.getSelection()?.removeAllRanges()
  // Apply once per word, after walking the live range. A highlighted word
  // can have several nested marks and no longer has its English spelling.
  for (const span of upgrades) {
    const word = annotations.get(span)!
    word.rendered = inlineReadings(word.original, word.variants)[0]
    word.focused = false
    span.textContent = word.rendered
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
    const view = wrapper.ownerDocument.defaultView
    if (!wrapper.isConnected || !view) {
      wrappers.delete(wrapper)
      continue
    }
    for (const child of Array.from(wrapper.children)) {
      if (!(child instanceof view.HTMLElement) || (targets && !targets.has(child)))
        continue
      const word = annotations.get(child)
      if (!word) continue
      if (child.textContent === word.rendered) child.replaceWith(word.original)
      else child.replaceWith(...child.childNodes)
    }
    if (
      Array.from(wrapper.children).some(
        (el) => el instanceof view.HTMLElement && annotations.has(el),
      )
    )
      continue
    wrappers.delete(wrapper)
    if (!wrapper.childElementCount && node.data === wrapper.textContent)
      wrapper.replaceWith(node)
    else wrapper.replaceWith(...wrapper.childNodes)
  }
  range?.commonAncestorContainer.ownerDocument?.getSelection()?.removeAllRanges()
  resetIfEmpty()
}

function resetIfEmpty() {
  if (wrappers.size) return
  pageApplied = false
  tip?.hide()
  tip?.dispose()
  tip = undefined
}

// A reading site may put the entire article in an iframe. contentDocument
// only exposes documents the containing page can already access.
function frameDocument(frame: HTMLIFrameElement) {
  const doc = frame.contentDocument
  if (
    !doc?.defaultView || !doc.body || frame.isContentEditable ||
    frame.closest('[hidden],[inert],[aria-hidden="true"],[role="button"],[role="textbox"]') ||
    !frame.checkVisibility({ visibilityProperty: true, opacityProperty: true }) ||
    !frame.clientWidth || !frame.clientHeight
  ) return null
  return doc
}

function* pageDocuments(doc: Document): Generator<Document> {
  yield doc
  for (const frame of doc.querySelectorAll('iframe')) {
    const child = frameDocument(frame)
    if (child) yield* pageDocuments(child)
  }
}

function focusedDocument() {
  let doc: Document | null = document
  while (doc?.defaultView && doc.activeElement instanceof doc.defaultView.HTMLIFrameElement)
    doc = frameDocument(doc.activeElement)
  return doc
}

function shouldRestore(doc = focusedDocument()) {
  if (!doc || !wrappers.size) return false
  const sel = doc.getSelection()
  return (
    !sel?.rangeCount || sel.isCollapsed || selectionKinds(sel.getRangeAt(0)).ipa
  )
}

let busy = false
async function toggle(doc: Document, action?: 'add' | 'remove', mask?: number) {
  if (busy) return
  busy = true
  try {
    watch(doc).dismiss()
    const selection = doc.getSelection()
    const range =
      selection?.rangeCount && !selection.isCollapsed
        ? selection.getRangeAt(0)
        : undefined
    // A stale popup must never turn a selection-only removal into restore-all.
    if (action && !range) return
    if (action === 'remove' || (!action && shouldRestore(doc))) {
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
const menus = new WeakMap<Node, ReturnType<typeof selectionMenu>>()
const state = globalThis as typeof globalThis & { phonetikReady?: boolean }
if (!state.phonetikReady) {
  state.phonetikReady = true
  install()
}

function watch(doc: Document) {
  // document.open() can reuse a blank frame's Document while replacing its
  // root and clearing its event listeners. Attach again to the new article.
  const key = doc === document ? doc : doc.documentElement
  const current = menus.get(key)
  if (current) return current
  const menu = selectionMenu(
    doc,
    () => pageApplied,
    () => tip?.hide(),
    async (action, mask) => {
      await toggle(doc, action, mask)
      refreshMenu()
    },
  )
  menus.set(key, menu)
  if (doc !== document) {
    // The top page can outlive the article. Release its saved text nodes
    // when the frame navigates or is removed.
    doc.defaultView!.addEventListener('pagehide', event => {
      if (event.persisted) return
      menu.dismiss()
      for (const wrapper of wrappers.keys())
        if (wrapper.ownerDocument === doc) wrappers.delete(wrapper)
      resetIfEmpty()
    })
  }
  let menuTimer = 0
  doc.addEventListener('selectionchange', () => {
    clearTimeout(menuTimer)
    if (wrappers.size) menuTimer = window.setTimeout(refreshMenu, 80)
  })
  // An embedded reader can finish loading after toolbar activation.
  doc.addEventListener('load', event => {
    if (!doc.defaultView || !(event.target instanceof doc.defaultView.HTMLIFrameElement)) return
    const child = frameDocument(event.target)
    if (child) for (const nested of pageDocuments(child)) watch(nested)
  }, true)
  return menu
}

function install() {
  for (const doc of pageDocuments(document)) watch(doc)
  chrome.runtime.onMessage.addListener((command, _, reply) => {
    if (command?.action === 'page-add' || command?.action === 'page-remove') {
      changePage(command.action === 'page-add', command.mask).then(reply, () =>
        reply('Could not update this page. Try refreshing the tab.'),
      )
      return true
    }
    if (command === 'status') reply(shouldRestore())
    if (command !== 'toggle' && command !== 'toggle-frame') return
    const doc = focusedDocument()
    if (!doc || (command === 'toggle-frame' && doc === document)) {
      reply(false)
      return
    }
    toggle(doc).finally(() => reply(shouldRestore()))
    return true
  })
}

// Keep the visible block in each viewport in place across both restoration
// and conversion, even if earlier paragraphs wrap differently.
function rememberPosition(doc: Document) {
  const view = doc.defaultView!
  const { scrollX, scrollY, innerWidth, innerHeight } = view
  const anchor = doc
    .elementFromPoint(innerWidth / 2, innerHeight / 3)
    ?.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,article,section,div')
  const top = anchor?.getBoundingClientRect().top ?? 0
  return () => {
    if (!doc.defaultView) return
    const target =
      scrollY && anchor?.isConnected
        ? view.scrollY + (anchor.getBoundingClientRect().top - top)
        : scrollY
    view.scrollTo({ left: scrollX, top: target, behavior: 'instant' })
  }
}

async function changePage(add: boolean, mask: number) {
  if (busy || !document.body) return 'Page is busy. Try again.'
  busy = true
  try {
    if (add)
      index ??= JSON.parse(await chrome.runtime.sendMessage('dictionary'))
    const docs = Array.from(pageDocuments(document))
    const positions = docs.map(rememberPosition)
    for (const doc of docs) {
      watch(doc).dismiss()
      doc.getSelection()?.removeAllRanges()
    }
    const hadWords = wrappers.size > 0
    restore()
    if (add && index) {
      for (const doc of docs) {
        const range = doc.createRange()
        range.selectNodeContents(doc.body)
        convert(index, mask, range, true)
      }
      pageApplied = wrappers.size > 0
    }
    for (const reposition of positions) reposition()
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
