import { expect, test } from "@playwright/test"

import { button, guess, score, shown, start } from "./quiz"

test("a hint stays bought after a reload and is charged once", async ({ page }) => {
  await start(page)
  const { logo, team } = await shown(page)
  await button(page, "Show league (-3 points)").click()
  await expect(page.getByText(`League: ${team.league}`, { exact: true })).toBeVisible()
  await score(page, -3)

  await page.reload()
  await button(page, "Resume").click()
  expect((await shown(page)).logo.id).toBe(logo.id)
  await expect(page.getByText(`League: ${team.league}`, { exact: true })).toBeVisible()
  await expect(button(page, /Show league/)).toHaveCount(0)
  await score(page, -3)

  await guess(page, team.name)
  await expect(page.getByText("+5 points", { exact: true })).toBeVisible()
  await score(page, 2)
})
