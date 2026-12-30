import { createHash } from "node:crypto"

import type { Team } from "../../src/game/types.ts"
import type { LogoRecord } from "./types.ts"

/**
 * Identifies exactly what the owner sees when confirming. It changes with the
 * image, team, letter or description, which makes an old confirmation void.
 */
export function confirmationKey(logo: LogoRecord, team: Team | undefined): string {
  const seen = [
    logo.image?.fingerprint ?? null,
    logo.teamId,
    team ? [team.name, team.location, team.nickname] : null,
    logo.letter,
    logo.description,
  ]
  return createHash("sha256").update(JSON.stringify(seen)).digest("hex")
}
