import { ROUND_VERSION } from "./round"
import type { BoughtHint, Logo, Result, Round } from "./types"

export const STORAGE_KEY = "letter-logo-quiz:round"

/** Null when the browser blocks storage. The quiz still works, but cannot be resumed. */
function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function saveRound(round: Round, storage = browserStorage()): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(round))
  } catch {
    // Storage is full or blocked.
  }
}

export function deleteRound(storage = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Storage is blocked, so there is nothing to delete.
  }
}

/** The unfinished round, or null when there is none that can be used. */
export function loadRound(logos: Logo[], storage = browserStorage()): Round | null {
  try {
    const saved: unknown = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null")
    return isRound(saved) ? withoutMissingLogos(saved, logos) : null
  } catch {
    return null
  }
}

/**
 * Drops unplayed logos that have left the catalog, with any hint bought for
 * them. Results stay, but a result whose logo is gone cannot be shown on its
 * own, so the round moves past it.
 */
function withoutMissingLogos(round: Round, logos: Logo[]): Round {
  const available = new Set(logos.map((logo) => logo.id))
  const played = new Set(round.results.map((result) => result.logoId))
  const keep = (id: string) => available.has(id) || played.has(id)
  return {
    ...round,
    order: round.order.filter(keep),
    position: available.has(round.order[round.position]!) ? round.position : round.results.length,
    hints: round.hints.filter((hint) => keep(hint.logoId)),
  }
}

const OUTCOMES: unknown[] = ["correct", "wrong", "passed", "unavailable"] satisfies Result["outcome"][]

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null

function isResult(value: unknown): value is Result {
  return (
    isObject(value) &&
    typeof value.logoId === "string" &&
    OUTCOMES.includes(value.outcome) &&
    (value.guessTeamId === undefined || typeof value.guessTeamId === "string") &&
    Number.isFinite(value.points)
  )
}

function isHint(value: unknown): value is BoughtHint {
  return (
    isObject(value) &&
    typeof value.logoId === "string" &&
    typeof value.hintId === "string" &&
    Number.isFinite(value.cost)
  )
}

function isRound(value: unknown): value is Round {
  if (!isObject(value) || value.version !== ROUND_VERSION) return false
  const { order, position, results, hints } = value
  if (!Array.isArray(order) || !Array.isArray(results) || !Array.isArray(hints)) return false
  if (!order.every((id) => typeof id === "string") || new Set(order).size !== order.length) {
    return false
  }
  if (!results.every(isResult) || !hints.every(isHint)) return false
  // Logos are answered in order, and only the current one may be unanswered.
  return (
    typeof position === "number" &&
    position >= 0 &&
    position < order.length &&
    (results.length === position || results.length === position + 1) &&
    results.every((result, index) => result.logoId === order[index]) &&
    hints.every((hint) => order.slice(0, position + 1).includes(hint.logoId))
  )
}
