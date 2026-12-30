import { expect, test } from "vitest"

import logosJson from "@/data/logos.json"
import { orderLogos } from "@/game/order"
import type { Logo } from "@/game/types"

import { logo } from "./helpers"

/** Random numbers that repeat for the same seed. */
function fixedRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 2 ** 32
    return state / 2 ** 32
  }
}

const all = logosJson as Logo[]
const ids = (logos: Logo[]) => logos.map((each) => each.id)

test("every logo appears once, in letter order", () => {
  const ordered = orderLogos(all, fixedRandom(1))
  expect(ids(ordered).sort()).toEqual(ids(all).sort())
  const letters = ordered.map((each) => each.letter)
  expect(letters).toEqual([...letters].sort())
})

test("logos with the same letter are in random order", () => {
  const same = ["1", "2", "3"].map((id) => logo(id, "C", "x"))
  const orders = new Map<string, number>()
  const random = fixedRandom(7)
  for (let i = 0; i < 6000; i++) {
    const key = ids(orderLogos(same, random)).join("")
    orders.set(key, (orders.get(key) ?? 0) + 1)
  }
  expect([...orders.keys()].sort()).toEqual(["123", "132", "213", "231", "312", "321"])
  // Each order is about as likely as the others.
  for (const count of orders.values()) expect(Math.abs(count - 1000)).toBeLessThan(150)
})

test("the catalog itself is not reordered", () => {
  const before = ids(all)
  orderLogos(all, fixedRandom(3))
  expect(ids(all)).toEqual(before)
})
