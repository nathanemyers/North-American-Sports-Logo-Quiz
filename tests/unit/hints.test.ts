import { describe, expect, test } from "vitest"

import {
  buyHint,
  continueRound,
  endRound,
  guess,
  hintsFor,
  netPoints,
  pass,
  phaseOf,
  scoreOf,
  skipBrokenLogo,
  startRound,
} from "@/game/round"
import { RULES } from "@/game/rules"
import type { HintType, Round, Rules } from "@/game/types"

import { logos, teams } from "./helpers"

const league = RULES.hints[0]!
const first = logos[0]!
const start = () => startRound(logos)

test("the only hint is the league, for 3 points", () => {
  expect(RULES.hints).toHaveLength(1)
  expect(league).toMatchObject({ id: "league", cost: 3 })
  expect(league.reveal(first, teams[0]!)).toBe("NFL")
})

const moves: [string, (round: Round) => Round, number][] = [
  ["correct", (round) => guess(round, first, "bears", RULES), 5],
  ["wrong", (round) => guess(round, first, "cubs", RULES), -3],
  ["pass", (round) => pass(round, RULES), 0],
  ["end early", endRound, 0],
]

describe.each(moves)("%s", (_name, move, points) => {
  test(`scores ${points} without a hint`, () => {
    expect(scoreOf(move(start()))).toBe(points)
  })

  test(`scores ${points - 3} with a hint`, () => {
    const round = move(buyHint(start(), league))
    expect(scoreOf(round)).toBe(points - 3)
    if (round.results[0]) expect(netPoints(round, round.results[0])).toBe(points - 3)
  })
})

test("a hint is charged straight away, below 0 if needed", () => {
  const round = buyHint(start(), league)
  expect([scoreOf(round), phaseOf(round)]).toEqual([-3, "asking"])
  expect(hintsFor(round, "a1")).toEqual([{ logoId: "a1", hintId: "league", cost: 3 }])
})

test("a hint is charged once per logo, and again on the next one", () => {
  const once = buyHint(start(), league)
  expect(buyHint(once, league)).toBe(once)
  const next = buyHint(continueRound(pass(once, RULES)), league)
  expect(scoreOf(next)).toBe(-6)
})

test("a hint cannot be bought after answering", () => {
  const answered = pass(start(), RULES)
  expect(buyHint(answered, league)).toBe(answered)
})

test("a hint is refunded only for the logo that cannot be shown", () => {
  const second = buyHint(continueRound(pass(buyHint(start(), league), RULES)), league)
  const round = skipBrokenLogo(second, "b2")
  expect(scoreOf(round)).toBe(-3)
  expect(round.hints.map((hint) => hint.logoId)).toEqual(["a1"])
})

test("a second hint type only needs an entry in the rules", () => {
  const city: HintType = {
    id: "city",
    label: "City",
    cost: 4,
    reveal: (_logo, team) => team.location,
  }
  const rules: Rules = { ...RULES, hints: [...RULES.hints, city] }
  const both = rules.hints.reduce(buyHint, start())
  expect(scoreOf(both)).toBe(-7)
  expect(scoreOf(guess(both, first, "bears", rules))).toBe(-2)
})

test("a later price change does not alter a hint already bought", () => {
  const round = buyHint(start(), league)
  expect(scoreOf(buyHint(round, { ...league, cost: 10 }))).toBe(-3)
})
