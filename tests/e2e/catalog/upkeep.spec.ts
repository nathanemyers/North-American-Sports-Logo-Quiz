import { expect, test, type Page } from "@playwright/test"
import sharp from "sharp"

/** A drawn shape. No real logos are used in tests. */
const picture = (color: string) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect x="100" y="100" width="800" height="800" fill="${color}"/></svg>`,
    ),
  )
    .png()
    .toBuffer()

async function addImage(page: Page, color: string) {
  await page.getByLabel("Image file").setInputFiles({
    name: "shape.png",
    mimeType: "image/png",
    buffer: await picture(color),
  })
  await page.getByLabel("Web address it came from").fill("https://example.com/brand")
  await page.getByRole("button", { name: /^(Add|Replace) image$/ }).click()
}

const recordOf = (page: Page, teamId: string) =>
  page.evaluate(async (teamId) => {
    const { logos } = await (await fetch("/api/catalog")).json()
    return logos.find((logo: { teamId: string }) => logo.teamId === teamId)
  }, teamId)

test("recheck, replace, remove and restore a logo", async ({ page }) => {
  const teamId = "nhl-calgary-flames"
  const status = page.getByRole("status")
  await page.goto("/")
  const { id } = await recordOf(page, teamId)
  await page.evaluate(
    (id) =>
      fetch(`/api/logos/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkedOn: "2025-01-01" }),
      }),
    id,
  )
  await page.reload()

  // A logo that is due is found with the filter, and marking it changes only the date.
  await page.getByLabel("Needs").selectOption("Due for a check")
  await expect(page.getByText("1 logo", { exact: true })).toBeVisible()
  await page.getByRole("link", { name: /Calgary Flames C/ }).click()
  await expect(page.getByText("2025-01-01 (due for a check)")).toBeVisible()
  const before = await recordOf(page, teamId)
  await page.getByRole("button", { name: "Still current" }).click()
  await expect(status).toHaveText("Still current. The date checked is now today.")
  await expect(page.getByText(/due for a check/)).toBeHidden()
  const after = await recordOf(page, teamId)
  expect(after.checkedOn).not.toBe(before.checkedOn)
  expect({ ...after, checkedOn: "", due: true }).toEqual({ ...before, checkedOn: "" })

  // A replaced image has to be confirmed again.
  await addImage(page, "#c8102e")
  await expect(status).toContainText("Image added")
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(page.getByText("Calgary Flames C confirmed.")).toBeVisible()
  await page.goto(`/#${id}`)
  await expect(page.getByText(/^Confirmed on /)).toBeVisible()
  const first = (await recordOf(page, teamId)).image.fingerprint
  await addImage(page, "#111111")
  await expect(page.getByRole("button", { name: "Confirm logo" })).toBeVisible()
  expect((await recordOf(page, teamId)).image.fingerprint).not.toBe(first)

  // Removing and restoring keeps the history.
  await page.getByLabel(/^Reason/).fill("Retired")
  await page.getByRole("button", { name: "Remove", exact: true }).click()
  await expect(page.getByText(/^Removed on .*: Retired$/)).toBeVisible()
  await expect(page.getByRole("button", { name: "Still current" })).toBeHidden()
  await page.getByRole("button", { name: "Restore" }).click()
  await expect(page.getByText(/^Removed on .*: Retired$/)).toBeVisible()
  await page.getByRole("button", { name: "Approve" }).click()
  await expect(status).toHaveText("Approved. Check the image, then confirm the logo.")
})

test("rename a team and correct a description that now gives it away", async ({ page }) => {
  const status = page.getByRole("status")
  const title = page.getByRole("heading", { level: 1 })
  await page.goto("/")
  const { id } = await recordOf(page, "nhl-washington-capitals")
  await page.goto(`/#${id}`)
  await addImage(page, "#0c2340")
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(page.getByText("Washington Capitals W confirmed.")).toBeVisible()

  await page.goto("/#")
  await page.getByRole("link", { name: "Teams" }).click()
  await expect(title).toHaveText("Teams")
  await expect(title).toBeFocused()
  await page.getByLabel("Team to change").selectOption({ label: "Washington Capitals (NHL)" })
  await page.getByLabel("Full name").fill("Washington Eagles")
  await page.getByRole("button", { name: "Save team" }).click()
  await expect(page.getByText(/nickname must be part of the full name/)).toBeVisible()
  await page.getByLabel("Nickname").fill("Eagles")
  await page.getByRole("button", { name: "Save team" }).click()
  await expect(status).toHaveText("Team saved. 1 logo needs confirming.")

  const toCorrect = page.getByRole("region", { name: "Descriptions to correct" })
  await expect(toCorrect.getByText(/gives away Eagles/)).toBeVisible()
  await toCorrect.getByRole("link", { name: "Washington Eagles W" }).click()
  await expect(title).toHaveText("Washington Eagles W")
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(page.getByText(/gives away the team: Eagles/)).toBeVisible()
  await page.getByRole("button", { name: "Edit details" }).click()
  await page.getByLabel("Description").fill("Bird shaped as a W")
  await page.getByRole("button", { name: "Save details" }).click()
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(page.getByText("Washington Eagles W confirmed.")).toBeVisible()

  await page.goto("/#teams")
  await expect(title).toHaveText("Teams")
  await expect(toCorrect).toBeHidden()
})
