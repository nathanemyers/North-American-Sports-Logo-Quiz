import { render, screen } from "@testing-library/react"
import { beforeEach, expect, test } from "vitest"

import App from "@/App"
import logosJson from "@/data/logos.json"

import { startQuiz } from "./setup-quiz"

beforeEach(() => localStorage.clear())

const notice = () => screen.getByText(/not affiliated with or endorsed by any team or league/)

test("the start page has the rules, point values, hint cost and logo count", () => {
  render(<App />)
  expect(screen.getByRole("heading", { level: 1, name: "Letter Logo Quiz" })).toBeVisible()
  expect(screen.getByText(new RegExp(`There are ${logosJson.length} logos`))).toBeVisible()
  const values = screen.getAllByRole("term").map((term) => [term.textContent, term.nextSibling?.textContent])
  expect(values).toEqual([
    ["Correct guess", "+5 points"],
    ["Wrong guess", "-3 points"],
    ["Pass", "0 points"],
    ["League hint", "-3 points"],
  ])
  expect(screen.queryByRole("button", { name: "Resume" })).not.toBeInTheDocument()
})

test("every screen has the notice", async () => {
  const { endRound } = await startQuiz()
  expect(notice()).toBeVisible()
  await endRound()
  expect(screen.getByText(/^Final score/)).toBeVisible()
  expect(notice()).toBeVisible()
})

test("the start page has the notice", () => {
  render(<App />)
  expect(notice()).toBeVisible()
})
