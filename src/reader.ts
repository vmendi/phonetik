import { words, type Index } from './words'

declare global {
  var phonetikIndex: Index
}

function tooltip() {
  const host = document.createElement('div')
  host.popover = 'manual'
  host.style.cssText =
    'all:initial!important;position:fixed!important;inset:auto!important;pointer-events:none!important'
  const root = host.attachShadow({ mode: 'open' })
  const box = document.createElement('div')
  box.style.cssText =
    'background:#142c34;color:#b9f7de;border:1px solid #30505b;border-radius:10px;padding:10px 14px;box-shadow:0 5px 18px #00152233;font:17px/1.45 Arial,sans-serif;max-width:min(310px,80vw);overflow-wrap:anywhere;text-align:left'
  root.append(box)
  const hide = () => host.remove()
  function show(word: HTMLElement, original: string, variants: string[]) {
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
    document.documentElement.append(host)
    host.showPopover()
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
  return { show, hide }
}

function convert() {
  const selection = getSelection()
  if (!selection?.rangeCount || selection.isCollapsed || !document.body) return
  const range = selection.getRangeAt(0)
  const root = range.commonAncestorContainer
  if (!document.body.contains(root)) return
  const tip = tooltip()
  const originals = new Map<HTMLElement, string>()
  const changes: { node: Text; wrapper: HTMLElement; rendered: string }[] = []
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
    const tokens = words(n.data, start, end, globalThis.phonetikIndex)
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
      span.onpointerenter = () => tip.show(span, original, variants)
      span.onpointerleave = tip.hide
      wrapper.append(n.data.slice(pos, offset), span)
      pos = offset + original.length
    }
    wrapper.append(n.data.slice(pos))
    changes.push({ node: n, wrapper, rendered: wrapper.textContent! })
  }
  if (!changes.length) return
  selection.removeAllRanges()
  for (const { node, wrapper } of changes) node.replaceWith(wrapper)
  document.addEventListener('scroll', tip.hide, true)
  return () => {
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
          const forms =
            globalThis.phonetikIndex[source.toLowerCase().replaceAll('’', "'")]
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
chrome.runtime.onMessage.addListener((command, _, reply) => {
  if (command === 'toggle') {
    if (restore) {
      restore()
      restore = undefined
    } else restore = convert()
  }
  reply(!!restore)
})
