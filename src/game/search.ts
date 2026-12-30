import type { Team } from "./types"

export const MIN_QUERY_LENGTH = 2

/** Lowercase words without accents or punctuation. Hyphens separate words. */
function words(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[\s-]+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean)
}

/** Whether enough has been typed to look for a team. */
export function canSearch(query: string): boolean {
  return words(query).join("").length >= MIN_QUERY_LENGTH
}

/**
 * Finds teams whose full name matches from the start of any word, or whose
 * short name starts with the text. Spaces are ignored when comparing, so
 * "tigercats" and "tiger cats" both find the Tiger-Cats.
 */
export function findTeams(query: string, teams: Team[]): Team[] {
  if (!canSearch(query)) return []
  const typed = words(query).join("")

  return teams
    .filter((team) => {
      const name = words(team.name)
      return (
        name.some((_, start) => name.slice(start).join("").startsWith(typed)) ||
        team.shortNames.some((short) => words(short).join("").startsWith(typed))
      )
    })
    .sort((a, b) => a.name.localeCompare(b.name, "en"))
}
