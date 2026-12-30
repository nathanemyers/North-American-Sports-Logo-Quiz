import { expect, test, type Page } from "@playwright/test"

import { button, endRound, guess, keepPlaying, logos, next, score, shown, start, teamBox } from "./quiz"

const focused = (page: Page, name: string | RegExp) => expect(button(page, name)).toBeFocused()

test("a round can be played with only the keyboard", async ({ page, browserName }) => {
  // Safari moves between buttons with Option+Tab unless the user changes a setting.
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"
  await page.goto("/")
  await page.keyboard.press(tab)
  await focused(page, "Start round")
  await page.keyboard.press("Enter")
  await expect(teamBox(page)).toBeFocused()

  // Type, pick, guess and continue without leaving the keyboard.
  const { team } = await shown(page)
  await page.keyboard.type(team.name)
  await expect(page.getByRole("option").first()).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(teamBox(page)).toHaveValue(team.name)
  await page.keyboard.press("Enter")
  await focused(page, "Continue")
  await score(page, 5)
  await page.keyboard.press("Enter")
  await expect(teamBox(page)).toBeFocused()

  // Buy a hint, then pass.
  for (let i = 0; i < 3; i++) await page.keyboard.press(tab)
  await focused(page, /Show league/)
  await page.keyboard.press("Enter")
  await score(page, 2)
  await expect(teamBox(page)).toBeFocused()
  for (let i = 0; i < 2; i++) await page.keyboard.press(tab)
  await focused(page, "Pass")
  await page.keyboard.press("Space")
  await focused(page, "Continue")

  // End the round. Escape closes the question first.
  await button(page, "End round").focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
  await focused(page, "End round")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await page.getByRole("alertdialog").getByRole("button", { name: "End round" }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Final score: 2")
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
})

test("holding Enter stops at the result", async ({ page }) => {
  await start(page)
  await teamBox(page).pressSequentially("packers")
  await expect(page.getByRole("option").first()).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(teamBox(page)).toHaveValue("Green Bay Packers")
  // Pressing a key that is already down repeats it.
  for (let i = 0; i < 6; i++) await page.keyboard.down("Enter")
  await expect(button(page, "Continue")).toBeFocused()
  await expect(page.getByText(`1 of ${logos.length}`, { exact: true })).toBeVisible()
  await page.keyboard.up("Enter")
})

test("nothing is cut off at 320 pixels wide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const fits = async (screen: string) => {
    const wide = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter((element) => !element.closest(".sr-only") && element.checkVisibility())
        .filter((element) => {
          const box = element.getBoundingClientRect()
          // Focus helpers of 1 pixel sit outside the page on purpose.
          return box.width > 1 && (box.right > 320.5 || box.left < -0.5)
        })
        .map((element) => element.outerHTML.slice(0, 120)),
    )
    expect(wide, screen).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth), screen).toBe(320)
  }
  await page.goto("/")
  await fits("start")
  await start(page)
  await fits("question")
  await teamBox(page).fill("new")
  await expect(page.getByRole("option").first()).toBeVisible()
  await fits("suggestions")
  await guess(page, "Minnesota Timberwolves")
  await fits("result")
  await next(page, 2)
  await button(page, "End round").click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await fits("dialog")
  await keepPlaying(page)
  await endRound(page)
  await fits("review")
})
