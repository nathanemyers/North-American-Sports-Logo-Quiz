import { expect, test } from "@playwright/test"

import { button, endRound, guess, keepPlaying, logos, next, score, shown, start, teamBox } from "./quiz"

test("a full round shows every logo once, from A to Z, mixing leagues", async ({ page }) => {
  test.setTimeout(120_000)
  await start(page)
  const played: { id: string; letter: string; league: string }[] = []
  let points = 0
  for (let position = 1; position <= logos.length; position++) {
    const { logo, team } = await shown(page)
    played.push({ id: logo.id, letter: logo.letter, league: team.league })
    // Guess a few, so the round has every kind of answer.
    if (position % 20 === 1) {
      await guess(page, team.name)
      points += 5
    } else if (position % 20 === 2) {
      await guess(page, team.name === "Utah Jazz" ? "Utah Mammoth" : "Utah Jazz")
      points -= 3
    } else {
      await button(page, "Pass").click()
    }
    if (position < logos.length) await next(page, position + 1)
  }
  await score(page, points)
  await button(page, "Continue").click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Final score: ${points}`)
  await expect(page.getByRole("listitem")).toHaveCount(logos.length)

  expect(played.map((each) => each.id).sort()).toEqual(logos.map((logo) => logo.id).sort())
  const letters = played.map((each) => each.letter)
  expect(letters).toEqual([...letters].sort())
  // Not grouped by league: the league changes far more often than once per league and letter.
  const changes = played.filter((each, i) => i > 0 && each.league !== played[i - 1]!.league).length
  expect(changes).toBeGreaterThan(30)

  await button(page, "Play again").click()
  await expect(page.getByText(`1 of ${logos.length}`, { exact: true })).toBeVisible()
  await score(page, 0)
})

test("a reload keeps the logo, score and result", async ({ page }) => {
  await start(page)
  const first = await shown(page)
  await guess(page, first.team.name)
  await score(page, 5)

  // After an answer, the result still stands.
  await page.reload()
  await expect(page.getByText(`Logo 1 of ${logos.length}, score 5`)).toBeVisible()
  await button(page, "Resume").click()
  expect((await shown(page)).logo.id).toBe(first.logo.id)
  await expect(page.getByText("Correct", { exact: true })).toBeVisible()
  await expect(teamBox(page)).toHaveCount(0)
  await next(page, 2)

  // Before an answer, the same logo is still waiting.
  const second = await shown(page)
  await page.reload()
  await button(page, "Resume").click()
  expect((await shown(page)).logo.id).toBe(second.logo.id)
  await score(page, 5)
  await expect(teamBox(page)).toBeFocused()
})

test("ending early shows the logos played, and nothing is left to resume", async ({ page }) => {
  await start(page)
  const { team } = await shown(page)
  await guess(page, team.name)
  await next(page, 2)
  await button(page, "End round").click()
  await keepPlaying(page)
  await expect(teamBox(page)).toBeVisible()
  await endRound(page)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Final score: 5")
  await expect(page.getByRole("listitem")).toHaveCount(1)
  await page.reload()
  await expect(button(page, "Start round")).toBeVisible()
  await expect(button(page, "Resume")).toHaveCount(0)
  await expect(page.getByText("Final score")).toHaveCount(0)
})

test("the first question and each result appear within a second", async ({ page }) => {
  await page.goto("/")
  await button(page, "Start round").click()
  await expect(page.locator("main img")).toBeVisible({ timeout: 1000 })
  await teamBox(page).fill("packers")
  await page.getByRole("option", { name: "Green Bay Packers" }).click()
  await button(page, "Guess").click()
  await expect(button(page, "Continue")).toBeVisible({ timeout: 1000 })
})

test("a broken image is skipped", async ({ page }) => {
  await page.goto("/")
  let blocked = ""
  await page.route("**/logos/*", async (route) => {
    blocked ||= route.request().url()
    if (route.request().url() === blocked) await route.fulfill({ status: 404 })
    else await route.continue()
  })
  await button(page, "Start round").click()
  await expect(page.getByText(`2 of ${logos.length}`, { exact: true })).toBeVisible()
  await expect(page.getByText(/could not be shown, so it was skipped/).first()).toBeVisible()
  await score(page, 0)
})

test("losing the connection does not use up the round", async ({ page, context }) => {
  await start(page)
  await page.waitForLoadState("networkidle")
  await button(page, "Pass").click()
  await next(page, 2)
  await button(page, "Pass").click()
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  await next(page, 3)
  await button(page, "Pass").click()
  await button(page, "Continue").click()
  await expect(page.getByRole("alert")).toContainText("Check your connection")
  await expect(page.getByText(`4 of ${logos.length}`, { exact: true })).toBeVisible()
  await context.setOffline(false)
  await button(page, "Try again").click()
  await expect
    .poll(() => page.locator("main img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0)
  await expect(page.getByText(`4 of ${logos.length}`, { exact: true })).toBeVisible()
})
