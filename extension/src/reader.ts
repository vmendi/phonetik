import { selectionMenu, selectedText } from './selection'
import { playback } from './speech'
import { words, type Index } from './words'

let index: Index | undefined
const originals = new WeakMap<HTMLElement, string>()
let hideHover: (() => void) | undefined

function tooltip(sections: string[]) {
  let passage: string | undefined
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
    'background:#142c34;color:#b9f7de;border:1px solid #30505b;border-radius:10px;padding:10px 14px;box-shadow:0 5px 18px #00152233;font:17px/1.45 Arial,sans-serif;max-width:min(310px,80vw);overflow-wrap:anywhere;text-align:left'
  root.append(box)
  let activeWord: HTMLElement | undefined
  function highlight(word?: HTMLElement) {
    if (activeWord) {
      for (const property of ['background-color', 'color', 'border-radius'])
        activeWord.style.removeProperty(property)
    }
    activeWord = word
    if (!word) return
    word.style.setProperty('background-color', '#b9f7de', 'important')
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
  function show(word: HTMLElement, original: string, variants: string[]) {
    keep()
    const title = document.createElement('strong')
    title.style.cssText =
      'display:block;color:white;font:600 14px/1.6 system-ui'
    title.textContent = original
    box.replaceChildren(
      title,
      variants.length
        ? variants.map((v) => '/' + v + '/').join('  ·  ')
        : 'No dictionary entry',
    )
    if (variants.length) audio.warm()
    if (variants.length)
      audio.controls(
        box,
        original,
        (passage ??= sections.join('').replace(/\s+/g, ' ').trim()),
      )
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
      (y < 6 ? r.bottom + 8 : y) + 'px',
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
  }
}

function convert(index: Index) {
  const selection = getSelection()
  if (!selection?.rangeCount || selection.isCollapsed || !document.body) return
  const range = selection.getRangeAt(0)
  const root = range.commonAncestorContainer
  if (!document.body.contains(root)) return
  const sections: string[] = []
  let block: Element | null = null
  const tip = tooltip(sections)
  const changes: { node: Text; wrapper: HTMLElement; rendered: string }[] = []
  for (const { node: n, parent, start, end } of selectedText(range)) {
    const container = parent.closest(
      'p,div,li,td,h1,h2,h3,h4,h5,h6,article,section,blockquote',
    )
    if (
      sections.length &&
      (block !== container || n.previousSibling instanceof HTMLBRElement)
    )
      sections.push(' ')
    block = container
    sections.push(n.data.slice(start, end))
    const tokens = words(n.data, start, end, index)
    if (!tokens.length) continue
    const wrapper = document.createElement('span')
    wrapper.style.cssText = 'all:unset!important;display:inline!important'
    let pos = 0
    for (const { original, offset, variants } of tokens) {
      const span = document.createElement('span')
      span.textContent = variants[0] ?? original
      originals.set(span, original)
      span.style.cssText =
        'all:unset!important;display:inline!important;text-transform:none!important'
      if (variants.length)
        span.style.setProperty(
          'font-family',
          'Arial,Helvetica,sans-serif',
          'important',
        )
      if (variants.length !== 1) {
        span.style.setProperty(
          'text-decoration',
          variants.length ? 'underline dotted' : 'underline dashed #a97a46',
          'important',
        )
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
          tip.hearWord(original)
        }
      }
      span.onpointerenter = (event) => {
        if (!event.buttons && getSelection()?.isCollapsed)
          tip.show(span, original, variants)
      }
      span.onpointerleave = tip.leave
      wrapper.append(n.data.slice(pos, offset), span)
      pos = offset + original.length
    }
    wrapper.append(n.data.slice(pos))
    changes.push({ node: n, wrapper, rendered: wrapper.textContent! })
  }
  if (!changes.length) return
  hideHover = tip.hide
  tip.warm()
  selection.removeAllRanges()
  for (const { node, wrapper } of changes) node.replaceWith(wrapper)
  document.addEventListener('scroll', tip.hide, true)
  return () => {
    hideHover = undefined
    tip.dispose()
    tip.hide()
    document.removeEventListener('scroll', tip.hide, true)
    for (const { node, wrapper, rendered } of changes) {
      if (wrapper.textContent === rendered) wrapper.replaceWith(node)
      else {
        // The page edited the passage while it was converted. Undo only
        // untouched words, and leave the site's replacement text alone.
        for (const child of Array.from(wrapper.children)) {
          if (!(child instanceof HTMLElement)) continue
          const source = originals.get(child)
          if (!source) continue
          const forms = index[source.toLowerCase().replaceAll('’', "'")]
          if (child.textContent === (forms?.[0] ?? source))
            child.replaceWith(source)
          else child.replaceWith(...child.childNodes)
        }
        wrapper.replaceWith(...wrapper.childNodes)
      }
    }
  }
}

let restore: (() => void) | undefined
let busy = false
async function toggle() {
  if (busy) return
  busy = true
  try {
    menu.dismiss()
    if (restore) {
      restore()
      restore = undefined
      getSelection()?.removeAllRanges()
    } else {
      const selection = getSelection()
      if (!selection?.rangeCount || selection.isCollapsed) return
      const range = selection.getRangeAt(0)
      index ??= JSON.parse(await chrome.runtime.sendMessage('dictionary'))
      if (index && selection.rangeCount && selection.getRangeAt(0) === range)
        restore = convert(index)
    }
  } finally {
    busy = false
  }
}

const menu = selectionMenu(
  originals,
  () => !!restore,
  () => hideHover?.(),
  async () => {
    await toggle()
    void chrome.runtime.sendMessage('passage-changed')
  },
)

chrome.runtime.onMessage.addListener((command, _, reply) => {
  if (command === 'status') reply(!!restore)
  if (command !== 'toggle') return
  toggle().finally(() => reply(!!restore))
  return true
})
