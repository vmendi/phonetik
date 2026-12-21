import { ALL, addLabel, focusNames } from './focus'
import { focusMenu, savedFocus } from './focus-menu'
import { playback } from './speech'
import { selectedWords } from './words'

// Nested highlights still belong to a single clickable, removable word.
export const owner = new WeakMap<HTMLElement, HTMLElement>()
export const annotations = new WeakMap<
  HTMLElement,
  {
    original: string
    rendered: string
    variants: string[]
    focused: boolean
    ambiguous: boolean
    passage: string
  }
>()

export function* selectedText(range: Range) {
  const root = range.commonAncestorContainer
  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        if (!range.intersectsNode(node)) return NodeFilter.FILTER_REJECT
        return node instanceof Text
          ? NodeFilter.FILTER_ACCEPT
          : NodeFilter.FILTER_SKIP
      },
    },
  )
  for (
    let n: Node | null = root instanceof Text ? root : walker.nextNode();
    n;
    n = walker.nextNode()
  ) {
    if (!(n instanceof Text)) continue
    const parent = n.parentElement
    if (
      !(parent instanceof HTMLElement) ||
      parent.isContentEditable ||
      parent.closest(
        'script,style,noscript,textarea,select,button,input,[hidden],[role=textbox],svg,math',
      ) ||
      !parent.checkVisibility({ visibilityProperty: true })
    )
      continue
    const start = range.startContainer === n ? range.startOffset : 0
    const end = range.endContainer === n ? range.endOffset : n.length
    if (end > start)
      yield { node: n, parent: owner.get(parent) ?? parent, start, end }
  }
}

// Read original English even when a range crosses IPA and plain text.
export function english(range: Range) {
  const parts: string[] = []
  const seen = new Set<HTMLElement>()
  let block: Element | null = null
  for (const { node: n, parent: el, start, end } of selectedText(range)) {
    const annotation = annotations.get(el)
    if (annotation) {
      if (seen.has(el)) continue
      seen.add(el)
    }
    const text = n.data.slice(start, end)
    const parent = el.closest(
      'p,div,li,td,h1,h2,h3,h4,h5,h6,article,section,blockquote',
    )
    if (parent !== block || n.previousSibling instanceof HTMLBRElement)
      parts.push(' ')
    block = parent
    parts.push(annotation?.original ?? text)
  }
  return parts.join('').replace(/\s+/g, ' ').trim()
}

export function selectionKinds(range: Range) {
  let plain = false
  let ipa = false
  let focused = false
  for (const { node, parent, start, end } of selectedText(range)) {
    const annotation = annotations.get(parent)
    if (annotation) {
      if (annotation.variants.length) ipa = true
      if (annotation.focused) focused = true
    } else if (!plain && !selectedWords(node.data, start, end).next().done)
      plain = true
    if (plain && ipa) break
  }
  return { plain, ipa, focused }
}

export function selectionMenu(
  pageActive: () => boolean,
  hideHover: () => void,
  change: (action: 'add' | 'remove', mask?: number) => Promise<void>,
) {
  const host = document.createElement('div')
  host.popover = 'manual'
  host.style.cssText =
    'all:initial!important;position:fixed!important;inset:auto!important;pointer-events:auto!important'
  const root = host.attachShadow({ mode: 'open' })
  const style = document.createElement('style')
  style.textContent = `
    section{display:flex;align-items:center;flex-wrap:wrap;max-width:calc(100vw - 20px);gap:3px;background:#112f39;border:1px solid #38525b;border-radius:12px;padding:4px;box-shadow:0 4px 16px #00152238}
    button{display:flex;align-items:center;gap:6px;background:transparent;border:0;border-radius:8px;color:white;cursor:pointer;padding:7px 11px;font:600 13px/18px system-ui;white-space:nowrap}
    button:first-child{color:#112f39;background:#b9f7de}
    button:hover{background:#28505b}button:first-child:hover{background:#90edc7}
    .split{display:flex;gap:1px}
    .split button{background:#b9f7de;color:#112f39;border-radius:8px 0 0 8px;padding-right:8px}
    .split .arrow{border-radius:0 8px 8px 0;padding:0 10px}
    .arrow:before{content:'';width:6px;height:6px;border:solid currentColor;border-width:0 1.7px 1.7px 0;transform:translateY(-2px) rotate(45deg)}
    .arrow[aria-expanded=true]:before{transform:translateY(2px) rotate(225deg)}
    .split button:hover,.split .arrow[aria-expanded=true]{background:#90edc7}
    .focus{background:#112f39;color:white;border-radius:12px;box-shadow:0 6px 18px #00152240;padding:10px;margin-top:4px;font:500 14px/1.4 system-ui;min-width:202px;max-height:calc(100vh - 86px);overflow:auto}
    .focus strong{display:block;font-size:12px;color:#b9f7de;padding:2px 7px 6px}
    .focus label{display:flex;align-items:center;gap:9px;padding:8px 7px;cursor:pointer;border-radius:6px}
    .focus label:hover{background:#28505b}
    .focus label:has(:disabled){opacity:.58;cursor:default}
    .focus label:first-of-type{border-bottom:1px solid #39525b;border-radius:0}
    .focus input{accent-color:#90edc7;width:16px;height:16px;margin:0;cursor:inherit}
    .focus small{margin-left:auto;color:#c5d9dd;font:13px Arial}
    .focus button{width:100%;justify-content:center;background:#b9f7de;color:#112f39;margin-top:8px}
    .focus button:hover{background:#90edc7}
    .focus button:disabled{opacity:.45;cursor:default}
    button:focus-visible{outline:2px solid #fff}
    svg{width:15px;height:15px;fill:currentColor}
  `
  const row = document.createElement('section')
  row.setAttribute('aria-label', 'Phonetik')
  const add = document.createElement('button')
  const remove = document.createElement('button')
  const listen = document.createElement('button')

  const focus = focusMenu((mask) => void change('add', mask), show)
  const split = document.createElement('div')
  split.className = 'split'
  root.append(style, row, focus.panel)
  const icons = {
    Add: 'M7 1h2v6h6v2H9v6H7V9H1V7h6z',
    Remove: 'M1 7h14v2H1z',
    Hear: 'M3 1l12 7L3 15z',
    Stop: 'M2 2h12v12H2z',
    Retry: 'M7 1h2v9H7zm0 11h2v2H7z',
  }
  function label(
    button: HTMLButtonElement,
    name: keyof typeof icons,
    text: string = name,
  ) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 16 16')
    svg.setAttribute('aria-hidden', 'true')
    const path = document.createElementNS(svg.namespaceURI, 'path')
    path.setAttribute('d', icons[name])
    svg.append(path)
    button.replaceChildren(svg, text)
  }
  let playing = false
  const audio = playback((state) => {
    playing = state === 'playing' || state === 'loading'
    label(listen, playing ? 'Stop' : state === 'error' ? 'Retry' : 'Hear')
  })
  let addMask = ALL
  label(remove, 'Remove')
  label(listen, 'Hear')
  let timer = 0
  let revision = 0
  let dragging = false
  function dismiss() {
    revision++
    clearTimeout(timer)
    focus.close()
    host.remove()
    if (playing) audio.stop()
  }
  function show() {
    const sel = getSelection()
    if (
      !chrome.runtime.id ||
      !sel?.rangeCount ||
      sel.isCollapsed ||
      !document.body
    )
      return
    const range = sel.getRangeAt(0)
    if (
      !document.body.contains(range.commonAncestorContainer) ||
      !sel.toString().trim()
    )
      return
    for (const node of [range.startContainer, range.endContainer]) {
      const el = node instanceof Element ? node : node.parentElement
      if (
        !(el instanceof HTMLElement) ||
        el.isContentEditable ||
        el.closest('input,textarea,select,button,[role=textbox]')
      )
        return
    }
    const rect = range.getBoundingClientRect()
    if (!rect.height || rect.bottom < 0 || rect.top > innerHeight) return
    hideHover()
    const { plain, ipa, focused } = selectionKinds(range)
    row.replaceChildren()
    if (plain || (pageActive() && focused)) {
      label(add, 'Add', addLabel(addMask))
      add.title = focusNames(addMask).join(' + ')
      if (pageActive()) row.append(add)
      else {
        split.replaceChildren(add, focus.arrow)
        row.append(split)
      }
    }
    if (ipa) row.append(remove)
    row.append(listen)
    if (!host.isConnected) {
      document.documentElement.append(host)
      host.showPopover()
    }
    const x = rect.left + (rect.width - host.offsetWidth) / 2
    const above = rect.top - host.offsetHeight - 8
    host.style.setProperty(
      'left',
      Math.max(5, Math.min(x, innerWidth - host.offsetWidth - 5)) + 'px',
      'important',
    )
    host.style.setProperty(
      'top',
      Math.max(
        5,
        above >= 5
          ? above
          : Math.min(rect.bottom + 8, innerHeight - host.offsetHeight - 5),
      ) + 'px',
      'important',
    )
  }
  function queue() {
    clearTimeout(timer)
    const current = ++revision
    if (!dragging && getSelection()?.isCollapsed === false)
      timer = window.setTimeout(async () => {
        if (!chrome.runtime.id) return
        const mask = pageActive() ? ALL : await savedFocus()
        if (current !== revision) return
        addMask = mask
        show()
      }, 80)
  }
  row.onmousedown = (e) => e.preventDefault()
  add.onclick = (e) => {
    if (e.isTrusted) void change('add', addMask)
  }
  remove.onclick = (e) => {
    if (e.isTrusted) void change('remove')
  }
  listen.onclick = (e) => {
    if (!e.isTrusted) return
    if (playing) return audio.stop()
    const selection = getSelection()
    if (!selection?.rangeCount) return
    const text = english(selection.getRangeAt(0))
    if (text) void audio.play(text, 'selection')
  }
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.target === host) return
      dragging = true
      dismiss()
    },
    true,
  )
  document.addEventListener(
    'pointerup',
    () => {
      if (!dragging) return
      dragging = false
      queue()
    },
    true,
  )
  document.addEventListener(
    'pointercancel',
    () => {
      dragging = false
    },
    true,
  )
  document.addEventListener('selectionchange', () => {
    dismiss()
    queue()
  })
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') dismiss()
    },
    true,
  )
  document.addEventListener(
    'scroll',
    () => {
      if (host.isConnected) queue()
    },
    true,
  )
  window.addEventListener('resize', () => {
    if (host.isConnected) queue()
  })
  return { dismiss }
}
