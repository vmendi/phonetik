const sounds = {
  AA: 'ɑ',
  AE: 'æ',
  AH: 'ʌ',
  AO: 'ɔ',
  AW: 'aʊ',
  AY: 'aɪ',
  EH: 'ɛ',
  ER: 'ɝ',
  EY: 'eɪ',
  IH: 'ɪ',
  IY: 'iː',
  OW: 'oʊ',
  OY: 'ɔɪ',
  UH: 'ʊ',
  UW: 'uː',
  B: 'b',
  CH: 'tʃ',
  D: 'd',
  DH: 'ð',
  F: 'f',
  G: 'ɡ',
  HH: 'h',
  JH: 'dʒ',
  K: 'k',
  L: 'l',
  M: 'm',
  N: 'n',
  NG: 'ŋ',
  P: 'p',
  R: 'r',
  S: 's',
  SH: 'ʃ',
  T: 't',
  TH: 'θ',
  V: 'v',
  W: 'w',
  Y: 'j',
  Z: 'z',
  ZH: 'ʒ',
  AH0: 'ə',
  ER0: 'ɚ',
  IY0: 'i',
}
const clusters = new Set([
  'B L',
  'B R',
  'D R',
  'F L',
  'F R',
  'G L',
  'G R',
  'K L',
  'K R',
  'K W',
  'P L',
  'P R',
  'T R',
  'T W',
  'D W',
  'TH R',
  'TH W',
  'SH R',
  'S K',
  'S L',
  'S M',
  'S N',
  'S P',
  'S T',
  'S W',
  'S K R',
  'S K W',
  'S P L',
  'S P R',
  'S T R',
  'S K L',
  'S T Y',
  'S P Y',
  'S K Y',
  'B Y',
  'F Y',
  'G Y',
  'HH Y',
  'K Y',
  'M Y',
  'P Y',
  'V Y',
])
export function transcribe(input) {
  const phones = input.split(' ')
  const out = phones.map((p) => {
    const ipa = sounds[p] ?? sounds[p.replace(/\d$/, '')]
    if (!ipa) throw Error('Unknown phone ' + p)
    return ipa
  })
  const nuclei = phones.flatMap((p, i) => (/\d$/.test(p) ? [i] : []))
  if (nuclei.length > 1)
    nuclei.forEach((v, i) => {
      if (phones[v].endsWith('0')) return
      let start = i ? nuclei[i - 1] + 1 : 0
      if (i) {
        while (v - start > 1 && !clusters.has(phones.slice(start, v).join(' ')))
          start++
        if (phones[start] === 'NG') start++
      }
      out[start] = (phones[v].endsWith('1') ? 'ˈ' : 'ˌ') + out[start]
    })
  return out.join('')
}
