import { orderLogos } from "./order"
import type { BoughtHint, HintType, Logo, Result, Round, Rules } from "./types"

export const ROUND_VERSION = 1

export type Phase = "asking" | "answered" | "finished"

export function startRound(logos: Logo[], random?: () => number): Round {
  return {
    version: ROUND_VERSION,
    order: orderLogos(logos, random).map((logo) => logo.id),
    position: 0,
    results: [],
    hints: [],
  }
}

export function currentLogoId(round: Round): string | undefined {
  return round.order[round.position]
}

export function resultFor(round: Round, logoId: string | undefined): Result | undefined {
  return round.results.find((result) => result.logoId === logoId)
}

export function hintsFor(round: Round, logoId: string | undefined): BoughtHint[] {
  return round.hints.filter((hint) => hint.logoId === logoId)
}

export function phaseOf(round: Round): Phase {
  const logoId = currentLogoId(round)
  if (logoId === undefined) return "finished"
  return resultFor(round, logoId) ? "answered" : "asking"
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** Always worked out from the history, so the two cannot disagree. */
export function scoreOf(round: Round): number {
  return (
    sum(round.results.map((result) => result.points)) - sum(round.hints.map((hint) => hint.cost))
  )
}

/** Points for one logo after paying for its hints. */
export function netPoints(round: Round, result: Result): number {
  return result.points - sum(hintsFor(round, result.logoId).map((hint) => hint.cost))
}

// Each move returns the same round, unchanged, when it is not allowed. A double
// click or a late event can therefore never score a logo twice.

function answer(round: Round, result: Omit<Result, "logoId">): Round {
  if (phaseOf(round) !== "asking") return round
  return {
    ...round,
    results: [...round.results, { logoId: currentLogoId(round)!, ...result }],
  }
}

export function guess(round: Round, logo: Logo, teamId: string, rules: Rules): Round {
  if (logo.id !== currentLogoId(round)) return round
  const correct = teamId === logo.teamId
  return answer(round, {
    outcome: correct ? "correct" : "wrong",
    guessTeamId: teamId,
    points: correct ? rules.correct : rules.wrong,
  })
}

export function pass(round: Round, rules: Rules): Round {
  return answer(round, { outcome: "passed", points: rules.pass })
}

export function buyHint(round: Round, hint: HintType): Round {
  const logoId = currentLogoId(round)
  if (logoId === undefined || phaseOf(round) !== "asking") return round
  if (hintsFor(round, logoId).some((bought) => bought.hintId === hint.id)) return round
  return { ...round, hints: [...round.hints, { logoId, hintId: hint.id, cost: hint.cost }] }
}

/** Skips a logo that cannot be shown and refunds its hints. An answer already given stands. */
export function skipBrokenLogo(round: Round, logoId: string): Round {
  if (logoId !== currentLogoId(round)) return round
  const skipped = answer(round, { outcome: "unavailable", points: 0 })
  if (skipped === round) return round
  return {
    ...skipped,
    position: round.position + 1,
    hints: round.hints.filter((hint) => hint.logoId !== logoId),
  }
}

export function continueRound(round: Round): Round {
  return phaseOf(round) === "answered" ? { ...round, position: round.position + 1 } : round
}

/** Finishes now, leaving out every logo that has no result. */
export function endRound(round: Round): Round {
  const order = round.order.slice(0, round.results.length)
  return { ...round, order, position: order.length }
}
