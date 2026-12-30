import { expect, test } from "@playwright/test"

import { button, endRound, guess, next, shown, start } from "./quiz"

test("the review matches the round that was played", async ({ page }) => {
  await start(page)
  const expected: string[][] = []

  // Correct with a hint, wrong, passed, then a hint on a logo left unanswered.
  let { team } = await shown(page)
  await button(page, /Show league/).click()
  await guess(page, team.name)
  expected.push([team.name, team.league, "Correct", "+2 points", "League hint"])
  await next(page, 2)

  team = (await shown(page)).team
  await guess(page, "Utah Jazz")
  expected.push([team.name, team.league, "Wrong", "-3 points"])
  await next(page, 3)

  team = (await shown(page)).team
  await button(page, "Pass").click()
  expected.push([team.name, team.league, "Passed", "0 points"])
  await next(page, 4)

  await button(page, /Show league/).click()
  await endRound(page)

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Final score: -4")
  const items = page.getByRole("listitem")
  await expect(items).toHaveCount(expected.length)
  for (const [index, texts] of expected.entries()) {
    for (const text of texts) {
      await expect(items.nth(index).getByText(text, { exact: true })).toBeVisible()
    }
  }
  await expect(page.getByText(/did not answer: -3 points/)).toBeVisible()
})
