import { beforeEach, describe, expect, test, vi } from "vitest"

import {
  buyHint,
  continueRound,
  currentLogoId,
  guess,
  pass,
  phaseOf,
  scoreOf,
  skipBrokenLogo,
  startRound,
} from "@/game/round"
import { RULES } from "@/game/rules"
import { deleteRound, loadRound, saveRound, STORAGE_KEY } from "@/game/storage"
import type { Round } from "@/game/types"

import { logos } from "./helpers"

const league = RULES.hints[0]!
const [first, second] = logos as [(typeof logos)[0], (typeof logos)[0]]
const without = (...ids: string[]) => logos.filter((logo) => !ids.includes(logo.id))

beforeEach(() => localStorage.clear())

const start = startRound(logos)
const hinted = buyHint(start, league)
const stages: [string, Round][] = [
  ["before a hint", start],
  ["after a hint", hinted],
  ["after a correct guess", guess(hinted, first, "bears", RULES)],
  ["after a wrong guess", guess(start, first, "cubs", RULES)],
  ["after a pass", pass(start, RULES)],
  ["on the next logo", continueRound(pass(hinted, RULES))],
  ["after a broken image", skipBrokenLogo(hinted, "a1")],
]

test.each(stages)("a round comes back the same %s", (_name, round) => {
  saveRound(round)
  expect(loadRound(logos)).toEqual(round)
})

test("nothing saved means no round, and deleting removes it", () => {
  expect(loadRound(logos)).toBeNull()
  saveRound(start)
  deleteRound()
  expect(loadRound(logos)).toBeNull()
})

test.each([
  ["not JSON", "{oops"],
  ["not a round", '"hello"'],
  ["empty", "{}"],
  ["an unknown version", JSON.stringify({ ...start, version: 99 })],
  ["past the end", JSON.stringify({ ...start, position: 3 })],
  ["missing results", JSON.stringify({ ...start, position: 2 })],
  ["a repeated logo", JSON.stringify({ ...start, order: ["a1", "a1"] })],
  ["a fractional position", JSON.stringify({ ...start, position: 0.5 })],
  ["an unknown outcome", JSON.stringify({ ...start, results: [{ logoId: "a1", outcome: "won", points: 9 }] })],
  ["points that are not numbers", JSON.stringify({ ...start, results: [{ logoId: "a1", outcome: "correct", points: "5" }] })],
  ["a hint for a later logo", JSON.stringify({ ...start, hints: [{ logoId: "c3", hintId: "league", cost: 3 }] })],
])("saved data that is %s is ignored", (_name, data) => {
  localStorage.setItem(STORAGE_KEY, data)
  expect(loadRound(logos)).toBeNull()
})

describe("logos removed from the catalog", () => {
  test("an unplayed logo is left out", () => {
    saveRound(start)
    expect(loadRound(without("b2"))?.order).toEqual(["a1", "c3"])
  })

  test("the current logo is replaced by the next, and its hint is refunded", () => {
    saveRound(hinted)
    const round = loadRound(without("a1"))!
    expect([currentLogoId(round), scoreOf(round), round.hints]).toEqual(["b2", 0, []])
  })

  test("a played logo keeps its points and hint cost", () => {
    saveRound(continueRound(guess(hinted, first, "bears", RULES)))
    const round = loadRound(without("a1"))!
    expect([currentLogoId(round), scoreOf(round)]).toEqual(["b2", 2])
  })

  test("a result still showing is moved past", () => {
    saveRound(guess(hinted, first, "bears", RULES))
    const round = loadRound(without("a1"))!
    expect([currentLogoId(round), scoreOf(round), phaseOf(round)]).toEqual(["b2", 2, "asking"])
  })

  test("the round finishes when none are left", () => {
    saveRound(continueRound(guess(start, first, "bears", RULES)))
    const round = loadRound([first])!
    expect([phaseOf(round), scoreOf(round)]).toEqual(["finished", 5])
  })

  test("new logos are not added", () => {
    saveRound(start)
    expect(loadRound([...logos, { ...second, id: "new" }])?.order).toEqual(["a1", "b2", "c3"])
  })
})

test("blocked storage does not stop the game", () => {
  const blocked = vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError")
  })
  expect(() => saveRound(start)).not.toThrow()
  expect(loadRound(logos)).toBeNull()
  expect(() => deleteRound()).not.toThrow()
  blocked.mockRestore()

  const full = {
    setItem: () => {
      throw new DOMException("Full", "QuotaExceededError")
    },
  } as unknown as Storage
  expect(() => saveRound(start, full)).not.toThrow()
})
