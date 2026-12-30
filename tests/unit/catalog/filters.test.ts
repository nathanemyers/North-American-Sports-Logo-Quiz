import { expect, test } from "vitest"

import { applyFilters, NO_FILTERS, nextLogo } from "../../../catalog/filters"
import type { LogoView } from "../../../catalog/rules/types"
import { packers, record } from "./helpers"

const view = (id: string, changes: Partial<LogoView> = {}): LogoView => ({
  ...record({ id }),
  need: "image",
  due: false,
  confirmationKey: "",
  ...changes,
})
const teams = new Map([[packers.id, packers]])
const [a, b, c] = [view("a"), view("b", { need: "ready", due: true }), view("c", { need: null, status: "rejected" })]
const ids = (filters: object) =>
  applyFilters([a, b, c], teams, { ...NO_FILTERS, ...filters }).map((logo) => logo.id)

test("filters by need, league, status and team", () => {
  expect(ids({})).toEqual(["a", "b", "c"])
  expect(ids({ need: "ready" })).toEqual(["b"])
  expect(ids({ need: "due" })).toEqual(["b"])
  expect(ids({ status: "rejected" })).toEqual(["c"])
  expect(ids({ league: "NBA" })).toEqual([])
  expect(ids({ search: " PACK", need: "image" })).toEqual(["a"])
})

test("next follows the list, even after the present logo has left it", () => {
  expect(nextLogo([a, b, c], "a", [a, b, c])).toBe("b")
  expect(nextLogo([a, b, c], "b", [a, c])).toBe("c")
  expect(nextLogo([a, b, c], "c", [a, b, c])).toBe("a")
  expect(nextLogo([a], "a", [])).toBeNull()
  expect(nextLogo([a], "a", [a])).toBeNull()
})
