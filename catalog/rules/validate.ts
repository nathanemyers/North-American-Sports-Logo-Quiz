import { LOGO_TYPES, type Team } from "../../src/game/types.ts"
import type { LogoDetails, LogoRecord, Problem, TeamNames } from "./types.ts"

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’.]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()

/** Whether text contains the name as whole words, in singular or plural form. */
export function mentions(text: string, name: string): boolean {
  const target = plain(name)
  if (!target) return false
  // Very short names such as "A's" would become a bare letter without the s.
  const singular = target.length > 3 ? target.replace(/s$/, "") : target
  return new RegExp(`\\b${singular}(s|es)?\\b`).test(plain(text))
}

/** The team's own names that appear in the text. */
export function giveaways(text: string, team: Team): string[] {
  return [team.name, team.location, team.nickname, ...team.shortNames].filter(
    (name) => name && mentions(text, name),
  )
}

export function isWebAddress(text: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(text).protocol)
  } catch {
    return false
  }
}

export function isRealDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(text)
  // An impossible date such as 2026-02-30 does not survive the round trip.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text
}

type Context = {
  teams: Team[]
  logos: LogoRecord[]
  today: string
  /** The record being changed, so it is not compared with itself. */
  id?: string
}

/** Everything wrong with a new or corrected record. */
export function checkDetails(details: LogoDetails, context: Context): Problem[] {
  const problems: Problem[] = []
  const add = (field: keyof LogoDetails, message: string) =>
    problems.push({ field, message })

  const team = context.teams.find((team) => team.id === details.teamId)
  if (!team) add("teamId", "Choose a team from the list.")

  if (!/^[A-Z]$/.test(details.letter)) add("letter", "Enter one capital letter, A to Z.")

  if (!LOGO_TYPES.includes(details.type)) add("type", "Choose a logo type.")

  if (!details.description.trim()) {
    add("description", "Describe what the logo looks like.")
  } else if (team) {
    const names = giveaways(details.description, team)
    if (names.length > 0) {
      add("description", `This gives away the team: ${names.join(", ")}.`)
    }
  }

  const sameSource = context.logos.find(
    (logo) => logo.id !== context.id && logo.source === details.source,
  )
  if (!isWebAddress(details.source)) {
    add("source", "Enter a full web address, starting with https://.")
  } else if (sameSource) {
    problems.push({
      field: "source",
      message: "Another logo in the catalog already uses this source.",
      logoId: sameSource.id,
    })
  }

  if (!isRealDate(details.checkedOn)) {
    add("checkedOn", "Enter a real date.")
  } else if (details.checkedOn > context.today) {
    add("checkedOn", "The date cannot be in the future.")
  }

  return problems
}

/** Everything wrong with a team's new names. */
export function checkTeamNames(names: TeamNames, id: string, teams: Team[]): Problem[] {
  const problems: Problem[] = []
  const add = (field: keyof TeamNames, message: string) => problems.push({ field, message })

  if (!plain(names.name)) {
    add("name", "Enter the team's full name.")
  } else if (teams.some((team) => team.id !== id && plain(team.name) === plain(names.name))) {
    add("name", "Another team already has this name.")
  }
  if (!names.name.includes(names.location)) {
    add("location", "The location must be part of the full name. Leave it empty if there is none.")
  }
  if (!names.name.includes(names.nickname)) {
    add("nickname", "The nickname must be part of the full name. Leave it empty if there is none.")
  }
  if (names.shortNames.some((short) => !plain(short))) {
    add("shortNames", "Each short name needs a letter or number.")
  }
  return problems
}

/** Checks that the address an image came from is recorded. Any site is allowed. */
export function checkImageAddress(from: string): Problem[] {
  if (isWebAddress(from)) return []
  return [
    { field: "from", message: "Enter the full web address the image came from, starting with https://." },
  ]
}
