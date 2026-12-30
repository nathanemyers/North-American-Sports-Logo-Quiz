import type { Logo } from "../../src/game/types.ts"
import type { LogoRecord } from "./types.ts"

export const imageName = (id: string) => `${id}.webp`

/** The quiz's logo list: approved logos only, without the owner's records. */
export function publish(logos: LogoRecord[]): Logo[] {
  return logos
    .filter((logo) => logo.status === "approved")
    .map((logo) => ({
      id: logo.id,
      teamId: logo.teamId,
      letter: logo.letter,
      image: imageName(logo.id),
      description: logo.description,
      type: logo.type,
      source: logo.source,
      checkedOn: logo.checkedOn,
    }))
}
