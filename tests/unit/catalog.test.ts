// Checks the rules in specs/001-letter-logo-quiz/contracts/catalog-format.md
import { readdirSync } from "node:fs"
import { describe, expect, test } from "vitest"

import { giveaways, isRealDate, isWebAddress, mentions } from "../../catalog/rules/validate"
import logosJson from "@/data/logos.json"
import teamsJson from "@/data/teams.json"
import { findTeams } from "@/game/search"
import { LEAGUES, LOGO_TYPES, type Logo, type Team } from "@/game/types"

const teams = teamsJson as Team[]
const logos = logosJson as Logo[]
const teamById = new Map(teams.map((team) => [team.id, team]))

function duplicates(values: string[]) {
  return values.filter((value, index) => values.indexOf(value) !== index)
}

describe("teams", () => {
  test("every league has all its teams", () => {
    const counts = Object.fromEntries(
      LEAGUES.map((league) => [
        league,
        teams.filter((team) => team.league === league).length,
      ]),
    )
    expect(counts).toEqual({
      NFL: 32,
      NBA: 30,
      MLB: 30,
      NHL: 32,
      MLS: 30,
      WNBA: 16,
      CFL: 9,
      PWHL: 12,
    })
    expect(teams).toHaveLength(191)
  })

  test("ids and full names are unique", () => {
    expect(duplicates(teams.map((team) => team.id))).toEqual([])
    expect(duplicates(teams.map((team) => team.name.toLowerCase()))).toEqual([])
  })

  test.each(teams)("$name is complete", (team) => {
    expect(Object.keys(team).sort()).toEqual(
      ["id", "league", "location", "name", "nickname", "shortNames"].sort(),
    )
    expect(team.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    expect(LEAGUES).toContain(team.league)
    expect(team.name.trim()).not.toBe("")
    expect(team.name).toContain(team.location)
    expect(team.name).toContain(team.nickname)
    for (const short of team.shortNames) expect(short.trim()).not.toBe("")
  })

  test.each(teams)("$name is found by each of its names", (team) => {
    for (const name of [team.name, team.nickname, ...team.shortNames]) {
      if (name) expect(findTeams(name, teams), name).toContain(team)
    }
  })
})

describe("logos", () => {
  test("ids and images are unique", () => {
    expect(duplicates(logos.map((logo) => logo.id))).toEqual([])
    expect(duplicates(logos.map((logo) => logo.image))).toEqual([])
  })

  test.each(logos)("$id is complete", (logo) => {
    expect(Object.keys(logo).sort()).toEqual(
      [
        "checkedOn",
        "description",
        "id",
        "image",
        "letter",
        "source",
        "teamId",
        "type",
      ].sort(),
    )
    expect(logo.id.trim()).not.toBe("")
    expect(logo.image.trim()).not.toBe("")
    expect(logo.description.trim()).not.toBe("")
    expect(teamById.has(logo.teamId)).toBe(true)
    expect(logo.letter).toMatch(/^[A-Z]$/)
    expect(LOGO_TYPES).toContain(logo.type)
    expect(isWebAddress(logo.source)).toBe(true)
    expect(isRealDate(logo.checkedOn)).toBe(true)
  })

  test.each(logos)("$id does not give away its team", (logo) => {
    const team = teamById.get(logo.teamId)!
    const given = giveaways([logo.id, logo.image, logo.description].join(" / "), team)
    expect(given).toEqual([])
  })

  test("the giveaway check catches singular, plural and accented names", () => {
    expect(mentions("Falcon shaped as an F", "Falcons")).toBe(true)
    expect(mentions("Two mammoths", "Mammoth")).toBe(true)
    expect(mentions("Map of Montreal", "Montréal")).toBe(true)
    expect(mentions("A with a halo", "A's")).toBe(false)
    expect(mentions("Starry D", "Stars")).toBe(false)
  })

  test("every image is used and every logo has an image", () => {
    const files = readdirSync("public/logos").filter((name) => !name.startsWith("."))
    expect(files.sort()).toEqual(logos.map((logo) => logo.image).sort())
  })
})
