import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"
import sharp from "sharp"

/** A drawn shape. No real logos are used in tests. */
const picture = () =>
  sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><circle cx="500" cy="500" r="400" fill="#203731"/></svg>',
    ),
  )
    .png()
    .toBuffer()

const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const noProblems = async (page: Page) => {
  // A button that is still fading in would fail the contrast check.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((each) => each.finished)))
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
}

/** Presses Tab until the control has focus, as someone without a mouse would. */
async function tabTo(page: Page, control: Locator) {
  await expect(control).toBeVisible()
  for (let presses = 0; presses < 60; presses++) {
    if (await control.evaluate((element) => element === document.activeElement)) return
    await page.keyboard.press("Tab")
  }
  throw new Error(`Tab never reached ${control}`)
}

for (const { name, address, title } of [
  { name: "list", address: "/", title: "Logo Catalog" },
  { name: "new logo", address: "/#new", title: "New Logo" },
  { name: "look-alikes", address: "/#look-alikes", title: "Look-alikes" },
  { name: "teams", address: "/#teams", title: "Teams" },
]) {
  test(`the ${name} view has no detectable accessibility problems`, async ({ page }) => {
    await page.goto(address)
    await expect(heading(page)).toHaveText(title)
    if (name === "teams") {
      await page.getByLabel("Team to change").selectOption({ label: "Green Bay Packers (NFL)" })
      await expect(page.getByLabel("Full name")).toHaveValue("Green Bay Packers")
    }
    await noProblems(page)
  })
}

test("review a logo from start to finish with only the keyboard", async ({ page }) => {
  await page.goto("/")
  await tabTo(page, page.getByLabel("Team", { exact: true }))
  await page.keyboard.type("packers")
  await tabTo(page, page.getByRole("link", { name: /Green Bay Packers G/ }))
  await page.keyboard.press("Enter")
  await expect(heading(page)).toHaveText("Green Bay Packers G")
  await expect(heading(page)).toBeFocused()
  await noProblems(page)

  await tabTo(page, page.getByRole("button", { name: "Edit details" }))
  await page.keyboard.press("Enter")
  await noProblems(page)
  await tabTo(page, page.getByLabel("Description"))
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.type("G in an oval")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("status")).toHaveText("Details saved.")
  await expect(page.getByRole("button", { name: "Edit details" })).toBeFocused()

  // The rest is reached from the top again, as after opening the page.
  await page.reload()
  await tabTo(page, page.getByLabel("Image file"))
  const chooser = page.waitForEvent("filechooser")
  await page.keyboard.press("Enter")
  await (await chooser).setFiles({
    name: "shape.png",
    mimeType: "image/png",
    buffer: await picture(),
  })
  await tabTo(page, page.getByLabel("Web address it came from"))
  await page.keyboard.type("https://example.com/brand")
  await page.keyboard.press("Enter")
  const confirm = page.getByRole("button", { name: "Confirm logo" })
  await expect(confirm).toBeVisible()
  await noProblems(page)
  await tabTo(page, confirm)
  await page.keyboard.press("Enter")
  await expect(page.getByRole("status")).toContainText("Green Bay Packers G confirmed.")
})
