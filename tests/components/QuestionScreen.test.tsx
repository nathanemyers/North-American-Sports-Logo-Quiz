import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import App from "@/App"
import { STORAGE_KEY } from "@/game/storage"

import { logos, teams } from "../unit/helpers"
import { button, startQuiz } from "./setup-quiz"

beforeEach(() => localStorage.clear())
afterEach(() => vi.unstubAllGlobals())

test("a round starts with the first logo, its position and a score of 0", async () => {
  const { team } = await startQuiz()
  expect(screen.getByRole("img")).toHaveAttribute("src", "/logos/a1.webp")
  expect(screen.getByRole("img")).toHaveAccessibleName("Plain B")
  expect(screen.getByText("1 of 3")).toBeVisible()
  expect(screen.getByText("Score 0")).toBeVisible()
  expect(team()).toHaveFocus()
})

test("a correct guess shows the points, team and league", async () => {
  const { guess } = await startQuiz()
  await guess("chicago bears")
  expect(screen.getByText("Correct")).toBeVisible()
  expect(screen.getByText("+5 points")).toBeVisible()
  expect(screen.getByText("Chicago Bears")).toBeVisible()
  expect(screen.getByText("NFL")).toBeVisible()
  expect(screen.getByText("Score 5")).toBeVisible()
  expect(screen.getByRole("status")).toHaveTextContent(
    "Correct. +5 points. Chicago Bears, NFL. Score 5.",
  )
})

test("a wrong guess shows the correct team and the guess", async () => {
  const { guess } = await startQuiz()
  await guess("jets")
  expect(screen.getByText("Wrong")).toBeVisible()
  expect(screen.getByText("-3 points")).toBeVisible()
  expect(screen.getByText("Chicago Bears")).toBeVisible()
  expect(screen.getByText("Your guess: Winnipeg Jets")).toBeVisible()
  expect(screen.getByText("Score -3")).toBeVisible()
})

test("a pass shows the team without changing the score", async () => {
  const { user } = await startQuiz()
  await user.click(button("Pass"))
  expect(screen.getByText("Passed")).toBeVisible()
  expect(screen.getByText("Chicago Bears")).toBeVisible()
  expect(screen.getByText("Score 0")).toBeVisible()
})

test("guessing without a picked team asks for one and does not count", async () => {
  const { user, team } = await startQuiz()
  await user.type(team(), "bears{Escape}")
  await user.click(button("Guess"))
  expect(team()).toHaveAccessibleDescription("Pick a team from the suggestions first.")
  expect(team()).toHaveFocus()
  expect(screen.getByText("Score 0")).toBeVisible()
  await user.type(team(), "{Backspace}")
  expect(team()).not.toHaveAccessibleDescription()
})

test("focus moves to Continue, then to an empty team box", async () => {
  const { user, guess, team } = await startQuiz()
  await guess("bears")
  expect(button("Continue")).toHaveFocus()
  await user.keyboard("{Enter}")
  expect(team()).toHaveFocus()
  expect(team()).toHaveValue("")
  expect(screen.getByText("2 of 3")).toBeVisible()
})

test("holding Enter does not go past the result", async () => {
  const { pick, user } = await startQuiz()
  await pick("bears")
  await user.keyboard("{Enter}")
  expect(button("Continue")).toHaveFocus()
  expect(fireEvent.keyDown(button("Continue"), { key: "Enter", repeat: true })).toBe(false)
  expect(screen.getByText("Correct")).toBeVisible()
})

test("the last logo leads to the final score, and nothing stays saved", async () => {
  const { user } = await startQuiz()
  for (const _ of logos) {
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull()
    await user.click(button("Pass"))
    await user.click(button("Continue"))
  }
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Final score: 0")
  expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  await user.click(button("Play again"))
  expect(screen.getByText("1 of 3")).toBeVisible()
})

describe("ending early", () => {
  test("can be cancelled", async () => {
    const { user } = await startQuiz()
    await user.click(button("End round"))
    await user.click(button("Keep playing"))
    expect(await screen.findByText("1 of 3")).toBeVisible()
  })

  test("shows the review and deletes the round", async () => {
    const { user, guess, endRound } = await startQuiz()
    await guess("bears")
    await user.click(button("Continue"))
    await endRound()
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Final score: 5")
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus())
    expect(screen.getAllByRole("listitem")).toHaveLength(1)
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})

describe("an image that does not load", () => {
  test("is skipped when the site still responds", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response()))
    await startQuiz()
    fireEvent.error(screen.getByRole("img"))
    expect(await screen.findByText("2 of 3")).toBeVisible()
    expect(screen.getAllByText(/The last logo could not be shown/)[0]).toBeVisible()
  })

  test("waits when the connection is lost, so the round is not used up", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))))
    const { user } = await startQuiz()
    fireEvent.error(screen.getByRole("img"))
    expect(await screen.findByRole("alert")).toHaveTextContent("Check your connection")
    expect(screen.getByText("1 of 3")).toBeVisible()
    await user.click(button("Try again"))
    expect(screen.getByRole("img")).toHaveAccessibleName("Plain B")
  })
})

describe("an unfinished round", () => {
  test("can be resumed", async () => {
    const { guess, unmount } = await startQuiz()
    await guess("bears")
    unmount()
    render(<App logos={logos} teams={teams} />)
    expect(screen.getByText("Logo 1 of 3, score 5")).toBeVisible()
    fireEvent.click(button("Resume"))
    expect(screen.getByText("Correct")).toBeVisible()
    expect(button("Continue")).toHaveFocus()
  })

  test("is replaced only after a warning", async () => {
    const { user, guess, unmount } = await startQuiz()
    await guess("bears")
    unmount()
    render(<App logos={logos} teams={teams} />)
    await user.click(button("Start new round"))
    expect(screen.getByRole("alertdialog")).toHaveTextContent("will be lost")
    await user.click(screen.getAllByRole("button", { name: "Start new round" }).at(-1)!)
    expect(screen.getByText("Score 0")).toBeVisible()
    await waitFor(() => expect(screen.getByRole("combobox")).toHaveFocus())
  })
})
