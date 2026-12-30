import { describe, expect, test } from "vitest"

import teamsJson from "@/data/teams.json"
import { canSearch, findTeams } from "@/game/search"
import type { Team } from "@/game/types"

const teams = teamsJson as Team[]
const names = (query: string) => findTeams(query, teams).map((team) => team.name)

test.each(teams)("$name is found by every name", (team) => {
  for (const name of [team.name, team.nickname, ...team.shortNames].filter(Boolean)) {
    expect(findTeams(name, teams), name).toContain(team)
    expect(findTeams(`  ${name.toUpperCase()} `, teams), name).toContain(team)
  }
})

describe("matching", () => {
  test.each([
    ["pack", "Green Bay Packers"],
    ["bay pack", "Green Bay Packers"],
    ["montreal can", "Montréal Canadiens"],
    ["st louis", "St. Louis Blues"],
    ["st.  louis", "St. Louis Blues"],
    ["tigercats", "Hamilton Tiger-Cats"],
  ])("%j finds the %s", (query, name) => {
    expect(names(query).map((each) => each.normalize("NFD").replace(/\p{M}/gu, ""))).toContain(
      name.normalize("NFD").replace(/\p{M}/gu, ""),
    )
  })

  test("a shared nickname finds every team that has it", () => {
    expect(names("giants")).toEqual(["New York Giants", "San Francisco Giants"])
  })

  test("a city finds all its teams, in alphabetical order", () => {
    const chicago = teams.filter((team) => team.name.startsWith("Chicago")).map((team) => team.name)
    expect(names("chicago")).toEqual(chicago.sort((a, b) => a.localeCompare(b, "en")))
    expect(chicago.length).toBeGreaterThan(5)
  })

  test("the middle of a word does not match", () => {
    expect(names("ackers")).toEqual([])
  })

  test("nothing matches nonsense", () => {
    expect(names("zzzz")).toEqual([])
  })

  test("at least 2 letters or digits are needed", () => {
    for (const query of ["", "p", " p ", "p.", "--"]) {
      expect(canSearch(query), query).toBe(false)
      expect(names(query), query).toEqual([])
    }
    expect(canSearch("pa")).toBe(true)
  })
})
