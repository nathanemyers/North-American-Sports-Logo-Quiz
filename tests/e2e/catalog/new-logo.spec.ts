import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

async function fillIn(page: Page, description: string, source: string) {
  await page.getByLabel("Team").selectOption({ label: "Utah Jazz (NBA)" })
  await page.getByLabel("Letter").fill("j")
  await page.getByLabel("Type").selectOption("Alternate")
  await page.getByLabel("Description").fill(description)
  await page.getByLabel("Listing source").fill(source)
  await page.getByRole("button", { name: "Record candidate" }).click()
}
const quizLogos = (page: Page) =>
  page.evaluate(async () => {
    const { logos } = await (await fetch("/api/catalog")).json()
    return logos
      .filter((logo: { status: string }) => logo.status === "approved")
      .map((logo: { source: string }) => logo.source)
  })
const noProblems = async (page: Page) =>
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])

test("record two logos, approve one, reject the other, then try it again", async ({ page }) => {
  const title = page.getByRole("heading", { level: 1 })
  const good = "https://example.com/listing/good"
  const bad = "https://example.com/listing/bad"

  await page.goto("/")
  await page.getByRole("link", { name: "Add a new logo" }).click()
  await expect(title).toHaveText("New Logo")
  await expect(title).toBeFocused()
  await page.getByRole("button", { name: "Record candidate" }).click()
  await expect(page.getByText("Choose a team from the list.")).toBeVisible()
  await expect(page.getByText("Describe what the logo looks like.")).toBeVisible()
  await noProblems(page)

  await fillIn(page, "A jazz note", good)
  await expect(page.getByText(/gives away the team/)).toBeVisible()
  await fillIn(page, "Music note", good)
  await expect(title).toHaveText("Utah Jazz J")
  await expect(title).toBeFocused()
  await expect(page.getByText("Recorded as a candidate. Approve or reject it.")).toBeVisible()
  await noProblems(page)
  await page.getByRole("button", { name: "Approve" }).click()
  await expect(page.getByText("Approved. Add its image next.")).toBeVisible()
  await expect(page.getByLabel("Image file")).toBeVisible()
  await expect(title).toBeFocused()

  await page.goto("/#new")
  await fillIn(page, "Two music notes", bad)
  await page.getByRole("button", { name: "Reject" }).click()
  await expect(page.getByText("Give a reason.")).toBeVisible()
  await page.getByLabel(/^Reason/).fill("Not a letter")
  await page.getByRole("button", { name: "Reject" }).click()
  await expect(page.getByText(/^Rejected on .*: Not a letter$/)).toBeVisible()
  expect(await quizLogos(page)).toContain(good)
  expect(await quizLogos(page)).not.toContain(bad)

  // Trying the rejected logo again leads back to its record.
  await page.goto("/#new")
  await fillIn(page, "Two music notes", bad)
  await expect(page.getByText(/^Rejected on .*: Not a letter$/)).toBeVisible()
  await noProblems(page)
  await page.getByRole("link", { name: "Open it to restore it" }).click()
  await page.getByRole("button", { name: "Restore" }).click()
  await expect(page.getByText("Restored as a candidate. Approve or reject it.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Approve" })).toBeVisible()

  // An approved logo can be removed.
  await page.goto("/")
  await page.getByLabel("Team").fill("jazz")
  await page.getByRole("link", { name: /· Music note.*Needs an image/ }).click()
  await page.getByLabel(/^Reason/).fill("No longer used")
  await page.getByRole("button", { name: "Remove", exact: true }).click()
  await expect(page.getByText(/^Removed on .*: No longer used$/)).toBeVisible()
  expect(await quizLogos(page)).not.toContain(good)
})
