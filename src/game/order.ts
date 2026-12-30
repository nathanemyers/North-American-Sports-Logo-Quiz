import type { Logo } from "./types"

/** Logos from A to Z, in random order within each letter. */
export function orderLogos(logos: Logo[], random: () => number = Math.random): Logo[] {
  const shuffled = [...logos]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!]
  }
  // Sorting keeps the shuffled order of logos with the same letter.
  return shuffled.sort((a, b) => (a.letter < b.letter ? -1 : a.letter > b.letter ? 1 : 0))
}
