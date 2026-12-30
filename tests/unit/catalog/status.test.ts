// @vitest-environment node
import { describe, expect, test } from "vitest"

import { confirmationKey } from "../../../catalog/rules/confirmation"
import { confirm, decide } from "../../../catalog/rules/status"
import type { Action, Status } from "../../../catalog/rules/types"
import { image, packers, record, TODAY } from "./helpers"

const statuses: Status[] = ["candidate", "approved", "rejected", "removed"]
const actions: Action[] = ["approved", "rejected", "removed", "restored"]
const allowed: Record<string, Status> = {
  "candidate approved": "approved",
  "candidate rejected": "rejected",
  "approved removed": "removed",
  "rejected restored": "candidate",
  "removed restored": "candidate",
}

describe("decisions", () => {
  test.each(statuses.flatMap((status) => actions.map((action) => [status, action] as const)))(
    "%s logo, %s",
    (status, action) => {
      const logo = record({ status })
      const result = allowed[`${status} ${action}`]
      if (!result) {
        expect(() => decide(logo, action, TODAY, "Why")).toThrow(/cannot be/)
        return
      }
      const after = decide(logo, action, TODAY, " Why ")
      expect(after.status).toBe(result)
      expect(after.decisions).toEqual([
        ...logo.decisions,
        { action, date: TODAY, reason: "Why" },
      ])
      expect(logo.decisions).toHaveLength(1)
    },
  )

  test("rejecting and removing need a reason", () => {
    expect(() => decide(record({ status: "candidate" }), "rejected", TODAY, " ")).toThrow(/reason/)
    expect(() => decide(record(), "removed", TODAY)).toThrow(/reason/)
    expect(decide(record({ status: "candidate" }), "approved", TODAY).decisions[1]).toEqual({
      action: "approved",
      date: TODAY,
    })
  })

  test("restoring keeps the image but not the confirmation", () => {
    const removed = record({
      status: "removed",
      image,
      confirmation: { date: TODAY, of: "x" },
    })
    const restored = decide(removed, "restored", TODAY)
    expect(restored.image).toEqual(image)
    expect(restored.confirmation).toBeNull()
  })
})

describe("confirming", () => {
  const logo = record({ image })
  const key = confirmationKey(logo, packers)

  test("records the date and what was confirmed", () => {
    expect(confirm(logo, packers, key, TODAY).confirmation).toEqual({ date: TODAY, of: key })
  })

  test("is refused without an image, when not approved, or when the page is out of date", () => {
    expect(() => confirm(record(), packers, key, TODAY)).toThrow(/Add an image/)
    expect(() => confirm({ ...logo, status: "candidate" }, packers, key, TODAY)).toThrow(/approved/)
    expect(() => confirm({ ...logo, letter: "B" }, packers, key, TODAY)).toThrow(/has changed/)
  })
})
