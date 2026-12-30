import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { button, endRound, guess, keepPlaying, next, start, teamBox } from "./quiz"

async function check(page: Page, screen: string, except: string[] = []) {
  // Text that is still fading in would fail the contrast check.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((each) => each.finished)))
  const { violations } = await new AxeBuilder({ page })
    // Invisible markers at the edges of a dialog. They pass focus on and never keep it.
    .exclude("[data-base-ui-focus-guard]")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .disableRules(except)
    .analyze()
  expect(violations, screen).toEqual([])
}

/** Every visible control must be at least 44 by 44 pixels. */
async function checkSizes(page: Page, screen: string) {
  const small = await page
    .locator("button:visible, input:visible, [role=option]:visible")
    .evaluateAll((controls) =>
      controls
        // The outlined box around the input is the target, not the bare input.
        .map((control) => control.closest("[data-slot=input-group]") ?? control)
        .map((control) => ({ text: control.textContent, box: control.getBoundingClientRect() }))
        .filter(({ box }) => box.width < 43.9 || box.height < 43.9)
        .map(({ text, box }) => `${text} ${box.width}x${box.height}`),
    )
  expect(small, screen).toEqual([])
}

test.use({ contextOptions: { reducedMotion: "reduce" } })

// While the list is open, the combobox hides everything else from screen readers.
// The buttons can still be reached with Tab, which closes the list and shows them
// again before they get focus, as the second test proves.
const LIST_OPEN = ["aria-hidden-focus"]

test("no screen, dialog or list has a detectable accessibility problem", async ({ page }) => {
  test.setTimeout(60_000)
  const both = async (screen: string) => {
    await check(page, screen)
    await checkSizes(page, screen)
  }
  await page.goto("/")
  await expect(button(page, "Start round")).toBeVisible()
  await both("start")

  await start(page)
  await both("question")

  await teamBox(page).pressSequentially("chicago")
  await expect(page.getByRole("option").first()).toBeVisible()
  await check(page, "suggestions", LIST_OPEN)
  await checkSizes(page, "suggestions")
  await teamBox(page).fill("zzzz")
  await expect(page.getByText(/^No teams match/)).toBeVisible()
  await check(page, "no matches", LIST_OPEN)
  await teamBox(page).press("Escape")

  await button(page, "Guess").click()
  await expect(page.getByText("Pick a team from the suggestions first.")).toBeVisible()
  await both("no team picked")
  await button(page, /Show league/).click()
  await both("hint")
  await guess(page, "Utah Jazz")
  await both("wrong")
  await next(page, 2)
  await button(page, "Pass").click()
  await both("passed")

  await button(page, "End round").click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await both("end round dialog")
  await keepPlaying(page)

  await page.reload()
  await expect(button(page, "Resume")).toBeVisible()
  await both("unfinished round")
  await button(page, "Start new round").click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await both("new round dialog")
  await button(page, "Keep my round").click()

  await button(page, "Resume").click()
  await endRound(page)
  await both("review")
})

test("leaving the open list never puts focus on something hidden", async ({ page, browserName }) => {
  await start(page)
  await teamBox(page).pressSequentially("chicago")
  await expect(page.getByRole("option").first()).toBeVisible()
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  await expect(button(page, "Guess")).toBeFocused()
  await expect(page.getByRole("option")).toHaveCount(0)
  await expect(page.locator("main :focus")).toHaveCount(1)
  expect(await page.evaluate(() => document.activeElement!.closest("[aria-hidden=true]"))).toBeNull()
})
