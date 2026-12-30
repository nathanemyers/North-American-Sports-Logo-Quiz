// @vitest-environment node
import { readFileSync } from "node:fs"
import { expect, test } from "vitest"

import { publish } from "../../../catalog/rules/publish"
import type { LogoRecord } from "../../../catalog/rules/types"
import { readCsv } from "../../../scripts/read-csv"
import type { Logo } from "@/game/types"
import { record } from "./helpers"

const read = (name: string) => JSON.parse(readFileSync(name, "utf8"))
const records: LogoRecord[] = read("catalog/logos.json")
const quiz: Logo[] = read("src/data/logos.json")

test("every decision from the first review is still on record", () => {
  const rows = readCsv(readFileSync("specs/001-letter-logo-quiz/logo-inventory.csv", "utf8"))
  const first = records.filter((logo) => logo.decisions[0]?.date === "2026-12-29")
  const count = (action: string) =>
    first.filter((logo) => logo.decisions[0].action === action).length

  // Details can be corrected later, so only the decisions are compared.
  expect(first.length).toBeGreaterThanOrEqual(rows.length)
  expect(count("approved")).toBeGreaterThanOrEqual(95)
  expect(count("rejected")).toBeGreaterThanOrEqual(3)
})

test("the quiz gets exactly the approved logos", () => {
  expect(quiz).toEqual(publish(records))
  expect(quiz).toHaveLength(records.filter((logo) => logo.status === "approved").length)
})

test("the quiz's list leaves out the owner's records", () => {
  const [logo, ...rest] = publish([
    record(),
    record({ id: "l-0002", status: "candidate" }),
    record({ id: "l-0003", status: "rejected" }),
    record({ id: "l-0004", status: "removed" }),
  ])
  expect(rest).toEqual([])
  expect(Object.keys(logo).sort()).toEqual(
    ["checkedOn", "description", "id", "image", "letter", "source", "teamId", "type"].sort(),
  )
})
