import { render, screen, within } from "@testing-library/react"
import { expect, test, vi } from "vitest"

import { ReviewScreen } from "@/components/ReviewScreen"
import {
  buyHint,
  continueRound,
  endRound,
  guess,
  pass,
  skipBrokenLogo,
  startRound,
} from "@/game/round"
import { RULES } from "@/game/rules"
import type { Logo, Round } from "@/game/types"

import { logos, teams } from "../unit/helpers"

const league = RULES.hints[0]!
const [bears, cubs, packers] = logos as [Logo, Logo, Logo]

function show(round: Round, catalog = logos) {
  render(
    <ReviewScreen round={round} logos={catalog} teams={teams} rules={RULES} onPlayAgain={vi.fn()} />,
  )
  return screen.queryAllByRole("listitem")
}

test("lists correct, wrong and passed logos with their hints and net points", () => {
  let round = guess(buyHint(startRound(logos), league), bears, "bears", RULES)
  round = guess(continueRound(round), cubs, "jets", RULES)
  round = continueRound(pass(buyHint(continueRound(round), league), RULES))
  const items = show(round)

  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Final score: -4")
  expect(screen.getByText("1 correct, 1 wrong, 1 passed")).toBeVisible()
  const expected = [
    ["Chicago Bears", "NFL", "Correct", "+2 points", "League hint"],
    ["Chicago Cubs", "MLB", "Wrong", "-3 points"],
    ["Green Bay Packers", "NFL", "Passed", "-3 points", "League hint"],
  ]
  expect(items).toHaveLength(expected.length)
  expected.forEach((texts, index) => {
    for (const text of texts) expect(within(items[index]!).getByText(text)).toBeVisible()
  })
  expect(within(items[1]!).queryByText("League hint")).not.toBeInTheDocument()
})

test("leaves out a logo whose image did not load", () => {
  const round = continueRound(pass(skipBrokenLogo(startRound(logos), "a1"), RULES))
  const items = show(endRound(round))
  expect(items).toHaveLength(1)
  expect(items[0]).toHaveTextContent("Chicago Cubs")
})

test("keeps the result of a logo that has left the catalog", () => {
  const round = endRound(guess(startRound(logos), bears, "bears", RULES))
  const items = show(round, [cubs, packers])
  expect(items[0]).toHaveTextContent("Logo no longer available")
  expect(items[0]).toHaveTextContent("Correct")
  expect(items[0]).toHaveTextContent("+5 points")
  expect(items[0]).not.toHaveTextContent("Bears")
})

test("ending early explains a hint bought for the unanswered logo", () => {
  const round = guess(startRound(logos), bears, "bears", RULES)
  const items = show(endRound(buyHint(continueRound(round), league)))
  expect(items).toHaveLength(1)
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Final score: 2")
  expect(screen.getByText("Hint bought for the logo you did not answer: -3 points")).toBeVisible()
})

test("ending before any answer still shows a score", () => {
  expect(show(endRound(startRound(logos)))).toHaveLength(0)
  expect(screen.getByText("You did not answer any logos.")).toBeVisible()
})
