// @vitest-environment node
import { describe, expect, test } from "vitest"

import type { LogoDetails } from "../../../catalog/rules/types"
import { checkDetails, checkImageAddress } from "../../../catalog/rules/validate"
import { packers, record, TODAY } from "./helpers"

const other = record({ id: "l-0002", source: "https://example.com/listing/2", status: "rejected" })
const context = { teams: [packers], logos: [record(), other], today: TODAY, id: "l-0001" }

const fieldsWrong = (changes: Partial<LogoDetails>) =>
  checkDetails({ ...record(), ...changes }, context).map((problem) => problem.field)

describe("details", () => {
  test("a complete record has no problems", () => {
    expect(fieldsWrong({})).toEqual([])
  })

  test.each<[string, Partial<LogoDetails>, string]>([
    ["unknown team", { teamId: "nfl-nobody" }, "teamId"],
    ["missing letter", { letter: "" }, "letter"],
    ["lowercase letter", { letter: "g" }, "letter"],
    ["two letters", { letter: "GB" }, "letter"],
    ["unknown type", { type: "poster" as LogoDetails["type"] }, "type"],
    ["missing description", { description: "  " }, "description"],
    ["nickname", { description: "The Packers G" }, "description"],
    ["singular nickname", { description: "A packer holding a G" }, "description"],
    ["location", { description: "G for green bay" }, "description"],
    ["short name", { description: "G beside a small GB" }, "description"],
    ["missing source", { source: "" }, "source"],
    ["source that is not a web address", { source: "javascript:alert(1)" }, "source"],
    ["repeated source, even of a rejected logo", { source: other.source }, "source"],
    ["impossible date", { checkedOn: "2026-02-30" }, "checkedOn"],
    ["future date", { checkedOn: "2027-01-16" }, "checkedOn"],
  ])("refuses: %s", (_, changes, field) => {
    expect(fieldsWrong(changes)).toEqual([field])
  })

  test("lists every problem at once", () => {
    expect(fieldsWrong({ letter: "", source: "", description: "" })).toEqual([
      "letter",
      "description",
      "source",
    ])
  })
})

test("an image needs a web address, from any site", () => {
  expect(checkImageAddress("https://www.packers.com/media")).toEqual([])
  expect(checkImageAddress("https://www.sportslogos.net/logos/view/1")).toEqual([])
  for (const from of ["", "packers.com", "file:///logo.png"]) {
    expect(checkImageAddress(from), from).toHaveLength(1)
  }
})
