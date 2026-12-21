import readings from './readings.json' with { type: 'json' }
import explanations from './explanations.json' with { type: 'json' }

type Row = { role: string; ipa: string[]; example: string }
type Card = { rows: Row[]; note?: string } | { example: string; note: string }

// Only the original cards supplement CMUdict. Explanation-only entries
// never add or reorder pronunciations.
const cards: Record<string, Card> = { ...explanations, ...readings }

export function readingFor(original: string): Card | undefined {
  const key = original.toLowerCase().replaceAll('’', "'")
  return Object.hasOwn(cards, key) ? cards[key] : undefined
}
