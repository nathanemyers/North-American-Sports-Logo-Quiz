import { expect, test } from "@playwright/test"

import { giveaways } from "../../catalog/rules/validate"
import { button, logos, next, shown, start, teamBox } from "./quiz"

test("nothing names the team before an answer, for any logo", async ({ page, browserName, isMobile }) => {
  test.skip(browserName !== "chromium" || isMobile, "The page content is the same in every browser.")
  test.setTimeout(120_000)
  await start(page)
  const title = await page.title()
  const address = page.url()
  // The same words on every question, such as "Type a city or team name".
  let fixed: string | undefined
  for (let position = 1; position <= logos.length; position++) {
    const { logo, team } = await shown(page)
    const { html, preloaded } = await page.evaluate(() => ({
      html: document.querySelector("main")!.outerHTML,
      preloaded: performance.getEntriesByType("resource").map((entry) => entry.name),
    }))
    expect(html).toContain(logo.description)

    // Without this logo's own details, every question is exactly the same.
    const rest = html
      .replaceAll(logo.description, "")
      .replaceAll(logo.image, "")
      .replaceAll(`${position} of `, "")
      .replaceAll(/_r_\w+_/g, "")
    fixed ??= rest
    expect(rest, team.name).toBe(fixed)

    // And those details do not name the team.
    expect(giveaways(`${logo.description} / ${logo.image}`, team)).toEqual([])
    expect(giveaways(preloaded.at(-1) ?? "", team)).toEqual([])
    expect(await page.title()).toBe(title)
    expect(page.url()).toBe(address)

    await button(page, "Pass").click()
    await expect(page.getByText(team.name, { exact: true })).toBeVisible()
    if (position < logos.length) await next(page, position + 1)
  }
})

test("the suggestions are the same for every logo, with or without a hint", async ({ page }) => {
  await start(page)
  const suggestions = async () => {
    await teamBox(page).fill("chicago")
    await expect(page.getByRole("option").first()).toBeVisible()
    const names = await page.getByRole("option").allTextContents()
    await teamBox(page).fill("")
    await expect(page.getByRole("option")).toHaveCount(0)
    return names
  }
  const first = await suggestions()
  expect(first.length).toBeGreaterThan(5)
  await button(page, /Show league/).click()
  expect(await suggestions()).toEqual(first)
  await button(page, "Pass").click()
  await next(page, 2)
  expect(await suggestions()).toEqual(first)
})
