import {
  ALL,
  VOWELS,
  SZ,
  SZ_EXCEPTIONS,
  VF,
  VF_EXCEPTIONS,
  TH,
  ED,
  SCHWAS,
  U_SOUNDS,
  CUT_CUTE,
  PULL_POOL,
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
  const parents = new Map([
    [SZ_EXCEPTIONS, SZ],
    [VF_EXCEPTIONS, VF],
  ])
  let mask = ALL
  function render() {
    for (const [flag, input] of choices) {
      const parent = parents.get(flag)
      if (parent) {
        input.parentElement!.style.display = mask & parent ? 'flex' : 'none'
        input.checked = Boolean(mask & flag)
        continue
      }
      const included =
        (flag !== ALL && mask === ALL) ||
        (Boolean(flag & (SCHWAS | U_SOUNDS)) && Boolean(mask & VOWELS))
      input.disabled = included
      input.checked = included || (mask & flag) === flag
      input.indeterminate = !input.checked && Boolean(mask & flag)
    }
    submit.disabled = !mask
  }
  for (const [flag, name, sample] of [
    [ALL, 'Full IPA', 'dɪˈzaɪn'],
    [VOWELS, 'Vowels', 'ɪ · æ · aɪ'],
    [SZ, 'S and Z', 's · z'],
    [SZ_EXCEPTIONS, 'Exceptions only', 's ↔ z'],
    [VF, 'V and F', 'v · f'],
    [VF_EXCEPTIONS, 'Exceptions only', 'v ↔ f'],
    [TH, 'Voiced and unvoiced TH', 'ð · θ'],
    [ED, '-ed endings', 't · d · ɪd / əd'],
    [SCHWAS, 'Schwas', 'ə · ʌ · ɚ'],
    [U_SOUNDS, 'U sounds', 'ʌ · juː · ʊ · uː'],
    [CUT_CUTE, 'Cut / Cute', 'ʌ · juː'],
    [PULL_POOL, 'Pull / Pool', 'ʊ · uː'],
  ] as const) {
    const label = document.createElement('label')
    const parent = parents.get(flag)
    if (parent || flag === CUT_CUTE || flag === PULL_POOL)
      label.style.marginLeft = '20px'
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.setAttribute(
      'aria-label',
      parent
        ? name + ' for ' + choices.get(parent)!.getAttribute('aria-label')
        : name,
    )
    const note = document.createElement('small')
    note.textContent = sample
    label.append(input, name, note)
    panel.append(label)
    choices.set(flag, input)
    input.onchange = (e) => {
      if (!e.isTrusted) return
      mask = input.checked ? normalize(mask | flag) : mask & ~flag
      for (const [option, group] of parents)
        if (!(mask & group)) mask &= ~option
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
