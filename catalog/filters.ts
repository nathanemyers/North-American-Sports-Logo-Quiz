import type { League, Team } from "../src/game/types"
import type { LogoView, Need, Status } from "./rules/types"

export type Filters = {
  need: Need | "due" | ""
  league: League | ""
  status: Status | ""
  search: string
}

export const NO_FILTERS: Filters = { need: "", league: "", status: "", search: "" }

const simple = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()

export function applyFilters(logos: LogoView[], teams: Map<string, Team>, filters: Filters) {
  const search = simple(filters.search)
  return logos.filter((logo) => {
    const team = teams.get(logo.teamId)
    return (
      (!filters.need || (filters.need === "due" ? logo.due : logo.need === filters.need)) &&
      (!filters.league || team?.league === filters.league) &&
      (!filters.status || logo.status === filters.status) &&
      simple([team?.name, ...(team?.shortNames ?? [])].join(" ")).includes(search)
    )
  })
}

/** The next logo in the filtered list after this one, going back to the start. */
export function nextLogo(
  /** The list as it was, which still includes the present logo. */
  before: LogoView[],
  id: string,
  /** The list as it is now, which may not. */
  now: LogoView[],
): string | null {
  const left = new Set(now.map((logo) => logo.id))
  left.delete(id)
  const at = before.findIndex((logo) => logo.id === id)
  const inOrder = [...before.slice(at + 1), ...before.slice(0, Math.max(at, 0))]
  return inOrder.find((logo) => left.has(logo.id))?.id ?? null
}
