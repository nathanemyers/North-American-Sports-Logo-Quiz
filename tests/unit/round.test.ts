import { describe, expect, test } from "vitest"

import {
  continueRound,
  currentLogoId,
  endRound,
  guess,
  pass,
  phaseOf,
  scoreOf,
  skipBrokenLogo,
  startRound,
} from "@/game/round"
import { RULES } from "@/game/rules"

import { logos } from "./helpers"

const [first, second, third] = logos as [(typeof logos)[0], (typeof logos)[0], (typeof logos)[0]]
const fresh = () => startRound(logos)

test("the point values match FR-022", () => {
  expect(RULES).toMatchObject({ correct: 5, wrong: -3, pass: 0 })
})

test("a round starts at the first logo with a score of 0", () => {
  const round = fresh()
  expect(round.order).toEqual(["a1", "b2", "c3"])
  expect([round.position, scoreOf(round), phaseOf(round)]).toEqual([0, 0, "asking"])
})

test("a correct guess gains 5", () => {
  const round = guess(fresh(), first, "bears", RULES)
  expect(round.results).toEqual([
    { logoId: "a1", outcome: "correct", guessTeamId: "bears", points: 5 },
  ])
  expect([scoreOf(round), phaseOf(round)]).toEqual([5, "answered"])
})

test("a wrong guess loses 3, below 0 if needed", () => {
  let round = guess(fresh(), first, "cubs", RULES)
  expect(round.results[0]).toMatchObject({ outcome: "wrong", guessTeamId: "cubs" })
  expect(scoreOf(round)).toBe(-3)
  round = guess(continueRound(round), second, "bears", RULES)
  expect(scoreOf(round)).toBe(-6)
})

test("a pass changes nothing", () => {
  const round = pass(fresh(), RULES)
  expect([round.results[0]?.outcome, scoreOf(round), phaseOf(round)]).toEqual([
    "passed",
    0,
    "answered",
  ])
})

test("a logo can be answered only once", () => {
  const round = guess(fresh(), first, "bears", RULES)
  expect(guess(round, first, "bears", RULES)).toBe(round)
  expect(pass(round, RULES)).toBe(round)
  expect(skipBrokenLogo(round, "a1")).toBe(round)
})

test("a late move for an earlier logo does nothing", () => {
  const round = continueRound(pass(fresh(), RULES))
  expect(guess(round, first, "bears", RULES)).toBe(round)
  expect(skipBrokenLogo(round, "a1")).toBe(round)
})

describe("continue", () => {
  test("waits for an answer", () => {
    const round = fresh()
    expect(continueRound(round)).toBe(round)
  })

  test("finishes after the last logo", () => {
    let round = fresh()
    for (const logo of logos) {
      expect(currentLogoId(round)).toBe(logo.id)
      round = continueRound(guess(round, logo, logo.teamId, RULES))
    }
    expect([phaseOf(round), scoreOf(round)]).toEqual(["finished", 15])
    expect(pass(round, RULES)).toBe(round)
  })
})

describe("an image that fails to load", () => {
  test("moves on without points", () => {
    const round = skipBrokenLogo(fresh(), "a1")
    expect(round.results[0]).toMatchObject({ outcome: "unavailable", points: 0 })
    expect([currentLogoId(round), scoreOf(round)]).toEqual(["b2", 0])
  })

  test("finishes the round when it was the last", () => {
    const round = ["a1", "b2", "c3"].reduce(skipBrokenLogo, fresh())
    expect(phaseOf(round)).toBe("finished")
  })
})

describe("ending early", () => {
  test("keeps the logos already answered", () => {
    const answered = continueRound(guess(fresh(), first, "bears", RULES))
    const round = endRound(answered)
    expect([phaseOf(round), scoreOf(round), round.order]).toEqual(["finished", 5, ["a1"]])
  })

  test("keeps the answer still showing", () => {
    const round = endRound(guess(fresh(), first, "cubs", RULES))
    expect([phaseOf(round), scoreOf(round), round.results.length]).toEqual(["finished", -3, 1])
  })

  test("works before any answer", () => {
    expect(phaseOf(endRound(fresh()))).toBe("finished")
  })
})

test("moves never change the round they are given", () => {
  const round = Object.freeze(fresh())
  Object.freeze(round.results)
  Object.freeze(round.hints)
  expect(() => endRound(skipBrokenLogo(guess(round, third, "x", RULES), "a1"))).not.toThrow()
  expect(round.results).toEqual([])
})
