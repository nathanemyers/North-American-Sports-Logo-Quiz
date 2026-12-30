import { decide } from "./status.ts"
import {
  refuse,
  type LogoRecord,
  type LookAlikePair,
  type PairDecision,
} from "./types.ts"

export const pairId = (pair: LookAlikePair) => pair.logoIds.join("_")

/**
 * Whether a pair still has to be decided. It does while both logos are in the
 * quiz and the owner has not chosen to keep both. So a pair opens again if a
 * logo that was not kept comes back.
 */
export function isOpen(pair: LookAlikePair, logos: LogoRecord[]): boolean {
  const inQuiz = logos.filter(
    (logo) => logo.status === "approved" && pair.logoIds.includes(logo.id),
  )
  return inQuiz.length === 2 && pair.decision !== "keep both"
}

/** Marks two logos as possible look-alikes. */
export function markPair(
  pairs: LookAlikePair[],
  logos: LogoRecord[],
  firstId: string,
  secondId: string,
): LookAlikePair[] {
  const first = logos.find((logo) => logo.id === firstId)
  const second = logos.find((logo) => logo.id === secondId)
  if (!first || !second || first === second) refuse("other", "Choose another logo.")
  if (first.status !== "approved" || second.status !== "approved") {
    refuse("other", "Only approved logos can be compared.")
  }
  if (first.letter !== second.letter) {
    refuse("other", "Only logos with the same letter can be look-alikes.")
  }
  if (pairs.some(({ logoIds }) => logoIds.includes(firstId) && logoIds.includes(secondId))) {
    refuse("other", "These two are already marked as look-alikes.")
  }
  return [...pairs, { logoIds: [firstId, secondId], decision: null }]
}

/** Records a decision, and removes the logos that are not kept. */
export function decidePair(
  pair: LookAlikePair,
  logos: LogoRecord[],
  decision: PairDecision,
  /** The logo to keep, only for "keep one". */
  keepId: string,
  reason: string,
  date: string,
): { pair: LookAlikePair; logos: LogoRecord[] } {
  if (!["keep both", "keep one", "keep neither"].includes(decision)) {
    refuse("", "Choose what to keep.")
  }
  if (!isOpen(pair, logos)) refuse("", "This pair does not need a decision.")
  if (decision === "keep one" && !pair.logoIds.includes(keepId)) {
    refuse("", "Choose which logo to keep.")
  }
  const why = reason.trim()
  if (!why) refuse("reason", "Give a reason.")

  const removed = pair.logoIds.filter(
    (id) => decision === "keep neither" || (decision === "keep one" && id !== keepId),
  )
  return {
    pair: { ...pair, decision, date, reason: why },
    logos: logos.map((logo) =>
      removed.includes(logo.id) ? decide(logo, "removed", date, `Look-alike: ${why}`) : logo,
    ),
  }
}
