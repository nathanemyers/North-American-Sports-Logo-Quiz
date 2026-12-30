// @vitest-environment node
import { rm } from "node:fs/promises"
import { afterEach, beforeEach, expect, test } from "vitest"

import { Refused, type LogoRecord, type TeamNames } from "../../../catalog/rules/types"
import { checkTeamNames } from "../../../catalog/rules/validate"
import { createCatalog } from "../../../catalog/server/service"
import type { Team } from "../../../src/game/types"
import { copyCatalog, packers, readJsonFile, TODAY } from "./helpers"

let root: string
beforeEach(async () => {
  root = await copyCatalog()
})
afterEach(() => rm(root, { recursive: true, force: true }))

const logosOf = async (teamId: string): Promise<LogoRecord[]> =>
  (await readJsonFile(root, "catalog/logos.json")).filter((logo: LogoRecord) => logo.teamId === teamId)

test("each problem with a team's names is found", () => {
  const other: Team = { ...packers, id: "nfl-other", name: "Other Team" }
  const fieldsFor = (changes: Partial<TeamNames>) =>
    checkTeamNames({ ...packers, ...changes }, packers.id, [packers, other]).map(({ field }) => field)
  expect(fieldsFor({})).toEqual([])
  expect(fieldsFor({ location: "", nickname: "", shortNames: [] })).toEqual([])
  expect(fieldsFor({ name: " ", location: "", nickname: "" })).toEqual(["name"])
  expect(fieldsFor({ name: "OTHER team", location: "", nickname: "" })).toEqual(["name"])
  expect(fieldsFor({ location: "Milwaukee" })).toEqual(["location"])
  expect(fieldsFor({ nickname: "Cheese" })).toEqual(["nickname"])
  expect(fieldsFor({ shortNames: ["GB", "."] })).toEqual(["shortNames"])
})

test("changing any name voids that team's confirmations and no others", async () => {
  const catalog = createCatalog({ root, today: () => TODAY })
  const shape = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle cx="4" cy="4" r="3"/></svg>',
  )
  const needs = async (id: string) =>
    (await catalog.snapshot()).logos.find((logo) => logo.id === id)!.need
  const [mine] = await logosOf(packers.id)
  const [other] = await logosOf("nhl-washington-capitals")
  const confirm = async (id: string) => {
    const { logos } = await catalog.addImage(id, shape, "https://example.com/brand")
    await catalog.confirm(id, logos.find((logo) => logo.id === id)!.confirmationKey)
    expect(await needs(id)).toBe("ready")
  }
  await confirm(mine.id)
  await confirm(other.id)

  const { teams } = await catalog.snapshot()
  const before = teams.find((team) => team.id === packers.id)!
  // Saving without a change does nothing.
  await catalog.renameTeam(packers.id, before)
  expect(await needs(mine.id)).toBe("ready")

  await catalog.renameTeam(packers.id, { shortNames: [...before.shortNames, "Pack"] })
  expect(await needs(mine.id)).toBe("confirmation")
  expect(await needs(other.id)).toBe("ready")

  const changed = (await readJsonFile(root, "src/data/teams.json")) as Team[]
  expect(changed).toEqual(
    teams.map((team) =>
      team === before ? { ...team, shortNames: [...before.shortNames, "Pack"] } : team,
    ),
  )
})

test("a description that now gives the team away cannot be confirmed", async () => {
  const catalog = createCatalog({ root, today: () => TODAY })
  const [logo] = await logosOf("nhl-washington-capitals")
  await catalog.renameTeam("nhl-washington-capitals", { name: "Washington Eagles", nickname: "Eagles" })
  const now = (await catalog.snapshot()).logos.find(({ id }) => id === logo.id)!
  await expect(catalog.confirm(logo.id, now.confirmationKey)).rejects.toThrow(/gives away.*Eagles/)
})

test("a refused change saves nothing", async () => {
  const catalog = createCatalog({ root, today: () => TODAY })
  const before = await readJsonFile(root, "src/data/teams.json")
  await expect(catalog.renameTeam(packers.id, { name: "" })).rejects.toThrow(Refused)
  await expect(catalog.renameTeam(packers.id, { shortNames: "GB" as never })).rejects.toThrow(Refused)
  await expect(catalog.renameTeam("nfl-nobody", {})).rejects.toThrow(/not in the list/)
  expect(await readJsonFile(root, "src/data/teams.json")).toEqual(before)
})
