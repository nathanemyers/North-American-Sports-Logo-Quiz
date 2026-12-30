import type { Team } from "../../src/game/types.ts"
import { confirmationKey } from "./confirmation.ts"
import { refuse, type Action, type LogoRecord, type Status } from "./types.ts"

const CHANGES: Record<Action, { from: Status[]; to: Status }> = {
  approved: { from: ["candidate"], to: "approved" },
  rejected: { from: ["candidate"], to: "rejected" },
  removed: { from: ["approved"], to: "removed" },
  restored: { from: ["rejected", "removed"], to: "candidate" },
}

/** Applies a decision and adds it to the logo's history. */
export function decide(
  logo: LogoRecord,
  action: Action,
  date: string,
  reason = "",
): LogoRecord {
  const change = CHANGES[action]
  if (!change?.from.includes(logo.status)) {
    refuse("action", `A logo that is ${logo.status} cannot be ${action}.`)
  }
  const why = reason.trim()
  if (!why && (action === "rejected" || action === "removed")) {
    refuse("reason", "Give a reason.")
  }
  return {
    ...logo,
    status: change.to,
    decisions: [...logo.decisions, { action, date, ...(why && { reason: why }) }],
    // A restored logo has to be looked at again.
    confirmation: action === "restored" ? null : logo.confirmation,
  }
}

/** Records that the owner checked what the page was showing. */
export function confirm(
  logo: LogoRecord,
  team: Team | undefined,
  shownKey: string,
  date: string,
): LogoRecord {
  if (logo.status !== "approved") refuse("", "Only an approved logo can be confirmed.")
  if (!logo.image) refuse("", "Add an image before confirming.")
  const key = confirmationKey(logo, team)
  if (key !== shownKey) {
    refuse("", "This logo has changed since the page showed it. Check it again.")
  }
  return { ...logo, confirmation: { date, of: key } }
}
