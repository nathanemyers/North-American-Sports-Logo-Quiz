import { expect, test, type Page } from "@playwright/test"
import sharp from "sharp"

/** A drawn shape on white. No real logos are used in tests. */
const picture = () =>
  sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200"><rect width="100%" height="100%" fill="#fff"/><circle cx="600" cy="600" r="400" fill="none" stroke="#c8102e" stroke-width="180"/></svg>',
    ),
  )
    .jpeg()
    .toBuffer()

async function addImage(page: Page, from = "https://example.com/brand") {
  await page.getByLabel("Image file").setInputFiles({
    name: "shape.jpg",
    mimeType: "image/jpeg",
    buffer: await picture(),
  })
  await page.getByLabel("Web address it came from").fill(from)
  await page.getByRole("button", { name: "Add image" }).click()
}

test("add, correct and confirm an image, then come back later", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByText(/^\d+ of \d+ approved logos are ready/)).toBeVisible()
  await page.getByLabel("League").selectOption("PWHL")
  await page.getByLabel("Needs").selectOption("Needs an image")
  await expect(page.getByText("3 logos")).toBeVisible()
  await page.getByRole("link", { name: /Boston Fleet B/ }).click()

  const title = page.getByRole("heading", { level: 1 })
  await expect(title).toHaveText("Boston Fleet B")
  await expect(title).toBeFocused()

  // An incomplete address is refused, and nothing is saved.
  await addImage(page, "example.com/brand")
  await expect(page.getByText(/Enter the full web address/)).toBeVisible()
  await expect(page.getByText("Needs an image")).toBeVisible()

  await page.getByLabel("Web address it came from").fill("https://example.com/brand")
  await page.getByRole("button", { name: "Add image" }).click()
  await expect(page.getByText("Needs confirmation")).toBeVisible()

  // Real pixels: the corner is transparent and the shape is there.
  const pixels = await page.getByRole("img", { name: /after its background/ }).evaluate(
    async (img: HTMLImageElement) => {
      await img.decode()
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const context = canvas.getContext("2d")!
      context.drawImage(img, 0, 0)
      const alpha = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[3]
      return [canvas.width, canvas.height, alpha(5, 5), alpha(100, 512)]
    },
  )
  expect(pixels).toEqual([1024, 1024, 0, 255])

  await page.getByRole("button", { name: "Edit details" }).click()
  await page.getByLabel("Description").fill("The Fleet B")
  await page.getByRole("button", { name: "Save details" }).click()
  await expect(page.getByText(/gives away the team: Fleet/)).toBeVisible()
  await page.getByLabel("Description").fill("A thick ring")
  await page.getByRole("button", { name: "Save details" }).click()
  await expect(page.getByRole("status")).toHaveText("Details saved.")

  // Confirming moves on to the next logo.
  await page.getByRole("button", { name: "Confirm logo" }).click()
  await expect(title).toHaveText("Minnesota Frost F")
  await expect(title).toBeFocused()
  await expect(page.getByRole("status")).toHaveText("Boston Fleet B confirmed.")
  await page.getByRole("link", { name: "Back to the list" }).click()
  await expect(page.getByText("Boston Fleet B confirmed.")).toBeHidden()

  // Finished work is still there in a new visit.
  await page.goto("about:blank")
  await page.goto("/")
  await page.getByLabel("Team").fill("fleet")
  await page.getByRole("link", { name: /Boston Fleet B.*A thick ring.*Ready/ }).click()
  await expect(page.getByText(/^Confirmed on /)).toBeVisible()

  // The image can still be rejected.
  await page.getByRole("button", { name: "Reject image" }).click()
  await expect(page.getByText("Needs an image")).toBeVisible()
})
