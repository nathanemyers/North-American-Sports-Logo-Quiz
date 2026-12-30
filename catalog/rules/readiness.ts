import { LEAGUES, type League, type Team } from "../../src/game/types.ts"
import { confirmationKey } from "./confirmation.ts"
import type { LogoRecord, LogoView, LookAlikePair, Need, Totals } from "./types.ts"

/** Whether the logo was last checked more than 12 months ago. */
export function isDue(checkedOn: string, today: string): boolean {
  const nextYear = `${Number(checkedOn.slice(0, 4)) + 1}${checkedOn.slice(4)}`
  return nextYear < today
}

/** The first thing an approved logo still needs. */
export function whatItNeeds(
  logo: LogoRecord,
  team: Team | undefined,
  /** Look-alike pairs that still have to be decided. */
  openPairs: LookAlikePair[],
  /** Fingerprint of the image file as it is now, or null if it is missing. */
  fileFingerprint: string | null,
): Need | null {
  if (logo.status !== "approved") return null
  if (!logo.image || logo.image.fingerprint !== fileFingerprint) return "image"
  if (logo.confirmation?.of !== confirmationKey(logo, team)) return "confirmation"
  if (openPairs.some((pair) => pair.logoIds.includes(logo.id))) {
    return "look-alike"
  }
  return "ready"
}

const none = (): Totals => ({
  image: 0,
  confirmation: 0,
  "look-alike": 0,
  ready: 0,
  due: 0,
})

export function countTotals(logos: LogoView[], teams: Team[]) {
  const leagueOf = new Map(teams.map((team) => [team.id, team.league]))
  const all = none()
  const byLeague = Object.fromEntries(
    LEAGUES.map((league) => [league, none()]),
  ) as Record<League, Totals>

  for (const logo of logos) {
    if (!logo.need) continue
    const league = leagueOf.get(logo.teamId)
    for (const totals of [all, league && byLeague[league]]) {
      if (!totals) continue
      totals[logo.need]++
      if (logo.due) totals.due++
    }
  }
  return { all, byLeague }
}
