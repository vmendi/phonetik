import {
  ALL,
  VOWELS,
  SZ,
  SZ_EXCEPTIONS,
  VF,
  TH,
  ED,
  SCHWAS,
  normalize,
} from './focus'

export async function savedFocus() {
  const { soundFocus } = await chrome.storage.local.get('soundFocus')
  return normalize(soundFocus as number)
}

export function focusMenu(apply: (mask: number) => void, position: () => void) {
  const arrow = document.createElement('button')
  arrow.className = 'arrow'
  arrow.setAttribute('aria-label', 'Sound Focus')
  arrow.title = 'Sound Focus'
  arrow.setAttribute('aria-expanded', 'false')
  const panel = document.createElement('div')
  panel.className = 'focus'
  panel.hidden = true
  const heading = document.createElement('strong')
  heading.textContent = 'Sound Focus'
  panel.append(heading)
  const choices = new Map<number, HTMLInputElement>()
  const submit = document.createElement('button')
  submit.textContent = 'Apply'
  let mask = ALL
  function render() {
    for (const [flag, input] of choices) {
      if (flag === SZ_EXCEPTIONS) {
        input.parentElement!.style.display = mask & SZ ? 'flex' : 'none'
        input.checked = Boolean(mask & SZ_EXCEPTIONS)
        continue
      }
      const included =
        (flag !== ALL && mask === ALL) ||
        (flag === SCHWAS && Boolean(mask & VOWELS))
      input.disabled = included
      input.checked = included || Boolean(mask & flag)
    }
    submit.disabled = !mask
  }
  for (const [flag, name, sample] of [
    [ALL, 'All words', 'Full IPA'],
    [VOWELS, 'Vowels', 'ɪ · æ · aɪ'],
    [SZ, 'S and Z', 's · z'],
    [SZ_EXCEPTIONS, 'Exceptions only', 's ↔ z'],
    [VF, 'V and F', 'v · f'],
    [TH, 'Voiced and unvoiced TH', 'ð · θ'],
    [ED, '-ed endings', 't · d · ɪd / əd'],
    [SCHWAS, 'Schwas', 'ə · ʌ · ɚ'],
  ] as const) {
    const label = document.createElement('label')
    if (flag === SZ_EXCEPTIONS) label.style.marginLeft = '20px'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute('aria-label', name)
    const note = document.createElement('small')
    note.textContent = sample
    label.append(input, name, note)
    panel.append(label)
    choices.set(flag, input)
    input.onchange = (e) => {
      if (!e.isTrusted) return
      mask = input.checked ? normalize(mask | flag) : mask & ~flag
      if (!(mask & SZ)) mask &= ~SZ_EXCEPTIONS
      render()
    }
  }
  panel.append(submit)
  function close() {
    panel.hidden = true
    arrow.setAttribute('aria-expanded', 'false')
  }
  arrow.onclick = async (e) => {
    if (!e.isTrusted) return
    if (!panel.hidden) {
      close()
      position()
      return
    }
    mask = await savedFocus()
    if (!arrow.isConnected) return
    render()
    panel.hidden = false
    arrow.setAttribute('aria-expanded', 'true')
    position()
  }
  submit.onclick = (e) => {
    if (!e.isTrusted || !mask) return
    void chrome.storage.local.set({ soundFocus: mask })
    apply(mask)
  }
  panel.onmousedown = (e) => e.preventDefault()
  return { arrow, panel, close }
}
