// @vitest-environment node
import { expect, test } from "vitest"

import { confirmationKey } from "../../../catalog/rules/confirmation"
import { countTotals, isDue, whatItNeeds } from "../../../catalog/rules/readiness"
import type { LogoView, LookAlikePair } from "../../../catalog/rules/types"
import { image, packers, record, TODAY } from "./helpers"

const withImage = record({ image })
const confirmed = {
  ...withImage,
  confirmation: { date: TODAY, of: confirmationKey(withImage, packers) },
}
const undecided: LookAlikePair = { logoIds: ["l-0001", "l-0002"], decision: null }

test("a logo needs one thing at a time, in order", () => {
  expect(whatItNeeds(record(), packers, [undecided], null)).toBe("image")
  expect(whatItNeeds(withImage, packers, [undecided], "abc")).toBe("confirmation")
  expect(whatItNeeds(confirmed, packers, [undecided], "abc")).toBe("look-alike")
  expect(whatItNeeds(confirmed, packers, [], "abc")).toBe("ready")
})

test("a missing or changed image file is never ready", () => {
  expect(whatItNeeds(confirmed, packers, [], null)).toBe("image")
  expect(whatItNeeds(confirmed, packers, [], "a placeholder")).toBe("image")
})

test("changing what was confirmed voids the confirmation", () => {
  for (const changes of [
    { letter: "B" },
    { description: "Something else" },
    { teamId: "nfl-other" },
    { image: { ...image, fingerprint: "new" } },
  ]) {
    const changed = { ...confirmed, ...changes }
    expect(whatItNeeds(changed, packers, [], changed.image!.fingerprint)).toBe("confirmation")
  }
  expect(whatItNeeds(confirmed, { ...packers, name: "New Name" }, [], "abc")).toBe("confirmation")
})

test("only approved logos need anything", () => {
  for (const status of ["candidate", "rejected", "removed"] as const) {
    expect(whatItNeeds({ ...confirmed, status }, packers, [], "abc")).toBeNull()
  }
})

test("a logo is due after more than 12 months", () => {
  expect(isDue("2026-01-15", "2027-01-15")).toBe(false)
  expect(isDue("2026-01-14", "2027-01-15")).toBe(true)
  expect(isDue("2024-02-29", "2025-02-28")).toBe(false)
  expect(isDue("2024-02-29", "2025-03-01")).toBe(true)
})

test("totals count approved logos, overall and by league", () => {
  const view = (changes: Partial<LogoView>): LogoView => ({
    ...record(),
    need: "ready",
    due: false,
    confirmationKey: "",
    ...changes,
  })
  const { all, byLeague } = countTotals(
    [view({}), view({ need: "image", due: true }), view({ need: null, status: "rejected" })],
    [packers],
  )
  expect(all).toEqual({ ready: 1, image: 1, confirmation: 0, "look-alike": 0, due: 1 })
  expect(byLeague.NFL).toEqual(all)
  expect(byLeague.NBA.ready).toBe(0)
})
