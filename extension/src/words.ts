export type Index = Record<string, string[]>

// Match whole tokens before checking selection bounds. A partial "design"
// must never turn into the quite different word "sign".
export function* selectedWords(text: string, start: number, end: number) {
  for (const match of text.matchAll(
    /[\p{L}\p{M}\p{N}_]+(?:['’][\p{L}\p{M}\p{N}_]+)*/gu,
  )) {
    const original = match[0]
    const offset = match.index!
    if (
      offset < start ||
      offset + original.length > end ||
      !/^[a-z'’]+$/i.test(original)
    )
      continue
    yield { original, offset }
  }
}

export function words(text: string, start: number, end: number, index: Index) {
  const result = []
  for (const { original, offset } of selectedWords(text, start, end)) {
    const key = original.toLowerCase().replaceAll('’', "'")
    const variants = Object.hasOwn(index, key) ? index[key] : []
    result.push({ original, offset, variants })
  }
  return result
}
