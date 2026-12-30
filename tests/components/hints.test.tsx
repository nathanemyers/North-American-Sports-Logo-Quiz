import { screen } from "@testing-library/react"
import { beforeEach, expect, test } from "vitest"

import { button, startQuiz } from "./setup-quiz"

beforeEach(() => localStorage.clear())

const options = () => screen.getAllByRole("option").map((option) => option.textContent)

test("the hint shows its cost, then the league, and cannot be bought twice", async () => {
  const { user, team } = await startQuiz()
  await user.click(button("Show league (-3 points)"))
  expect(screen.getByText("League: NFL")).toBeVisible()
  expect(screen.getByText("Score -3")).toBeVisible()
  expect(screen.queryByRole("button", { name: /Show league/ })).not.toBeInTheDocument()
  expect(team()).toHaveFocus()
  const announced = screen.getAllByRole("status").map((each) => each.textContent).join(" ")
  expect(announced).toContain("League: NFL. Score -3.")
})

test("a hint does not change the suggestions", async () => {
  const { user, team } = await startQuiz()
  await user.type(team(), "chicago")
  const before = options()
  expect(before).toEqual(["Chicago Bears", "Chicago Cubs"])
  await user.clear(team())
  await user.click(button(/Show league/))
  await user.type(team(), "chicago")
  expect(options()).toEqual(before)
})

test("buying a hint keeps the team already picked", async () => {
  const { user, team, pick } = await startQuiz()
  await pick("bears")
  await user.click(button(/Show league/))
  expect(team()).toHaveValue("Chicago Bears")
  await user.click(button("Guess"))
  expect(screen.getByText("Correct")).toBeVisible()
  expect(screen.getByText("League hint: -3 points")).toBeVisible()
  expect(screen.getByText("Score 2")).toBeVisible()
})

test("each logo offers its own hint", async () => {
  const { user } = await startQuiz()
  await user.click(button(/Show league/))
  await user.click(button("Pass"))
  await user.click(button("Continue"))
  expect(screen.queryByText(/^League:/)).not.toBeInTheDocument()
  await user.click(button(/Show league/))
  expect(screen.getByText("League: MLB")).toBeVisible()
  expect(screen.getByText("Score -6")).toBeVisible()
})
