import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import sharp from "sharp"

/** A drawn shape. No real logos are used in tests. */
const picture = (color: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><circle cx="500" cy="500" r="380" fill="none" stroke="${color}" stroke-width="160"/></svg>`,
    ),
  )
    .png()
    .toBuffer()

async function addAndConfirm(page: Page, color: string) {
  await page.getByLabel("Image file").setInputFiles({
    name: "shape.png",
    mimeType: "image/png",
    buffer: await picture(color),
  })
  await page.getByLabel("Web address it came from").fill("https://example.com/brand")
  await page.getByRole("button", { name: "Add image" }).click()
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(page.getByText(/ confirmed\./)).toBeVisible()
}

test("mark a pair, compare it and keep one", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 })
  await page.goto("/")
  await page.getByLabel("Team").fill("Winnipeg")
  await page.getByRole("link", { name: /Winnipeg Blue Bombers W/ }).click()
  await page.getByLabel(/Another W/).selectOption({ label: "Washington Commanders: Block W with angled cuts" })
  await page.getByRole("button", { name: "Mark as look-alikes" }).click()
  await expect(page.getByRole("status")).toContainText("Marked as look-alikes")

  await page.getByRole("link", { name: "Back to the list" }).click()
  await page.getByRole("link", { name: "Look-alikes" }).click()
  await expect(title).toHaveText("Look-alikes")
  await expect(title).toBeFocused()
  const pair = page.getByRole("region", {
    name: "Winnipeg Blue Bombers W and Washington Commanders W",
  })
  await expect(pair.getByText(/add a real image for Winnipeg.* and Washington/)).toBeVisible()
  await expect(pair.getByRole("button")).toHaveCount(0)

  await pair.getByRole("link", { name: "Winnipeg Blue Bombers W" }).click()
  await addAndConfirm(page, "#0c2340")
  await page.goto("/#look-alikes")
  await pair.getByRole("link", { name: "Washington Commanders W" }).click()
  await addAndConfirm(page, "#5a1414")

  await page.goto("/#look-alikes")
  const sizes = await pair.getByRole("img").evaluateAll((images) =>
    images.map((image) => [image.clientWidth, image.clientHeight]),
  )
  expect(sizes).toEqual([
    [320, 320],
    [320, 320],
  ])

  await pair.getByRole("button", { name: "Keep both" }).click()
  await expect(pair.getByText("Give a reason.")).toBeVisible()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

  await pair.getByLabel("Reason").fill("Both are plain block letters")
  await pair.getByRole("button", { name: "Keep only Washington Commanders W" }).click()
  await expect(page.getByRole("status")).toHaveText("Decision saved.")
  await expect(pair).toBeHidden()
  await expect(title).toBeFocused()

  // The decision is still there in a new visit.
  await page.reload()
  await expect(
    page.getByText(
      /Winnipeg Blue Bombers W \(removed\) and Washington Commanders W \(approved\): Keep one on .*Both are plain block letters/,
    ),
  ).toBeVisible()
  const quiz = await page.evaluate(async () => (await fetch("/api/catalog")).json())
  const need = (teamId: string) =>
    quiz.logos.find((logo: { teamId: string }) => logo.teamId === teamId).need
  expect(need("nfl-washington-commanders")).toBe("ready")
  expect(need("cfl-winnipeg-blue-bombers")).toBeNull()
})
