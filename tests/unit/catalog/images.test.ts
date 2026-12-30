// @vitest-environment node
import { existsSync, readdirSync } from "node:fs"
import { readFile, rm } from "node:fs/promises"
import { join } from "node:path"
import sharp from "sharp"
import { afterEach, beforeEach, expect, test } from "vitest"

import type { LogoView, Snapshot } from "../../../catalog/rules/types"
import { makePlaceholder } from "../../../catalog/server/placeholder"
import { createCatalog, type Catalog } from "../../../catalog/server/service"
import { copyCatalog, readJsonFile, TODAY } from "./helpers"

const FROM = "https://example.com/brand"
const shape = (color: string, format: "png" | "jpeg" = "png") =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000"><rect width="100%" height="100%" fill="#fff"/><circle cx="500" cy="500" r="460" fill="${color}"/></svg>`,
    ),
  )
    .toFormat(format)
    .toBuffer()

let root: string
let catalog: Catalog
let id: string
const get = (snapshot: Snapshot): LogoView => snapshot.logos.find((logo) => logo.id === id)!

beforeEach(async () => {
  root = await copyCatalog()
  catalog = createCatalog({ root, today: () => TODAY })
  const { logos, pairs } = await catalog.snapshot()
  const paired = pairs.flatMap((pair) => pair.logoIds)
  id = logos.find((logo) => logo.need === "image" && !paired.includes(logo.id))!.id
})
afterEach(() => rm(root, { recursive: true, force: true }))

async function addAndConfirm() {
  const added = get(await catalog.addImage(id, await shape("#00573f"), FROM))
  return get(await catalog.confirm(id, added.confirmationKey))
}

test("an added image needs confirming, and is ready once confirmed", async () => {
  const original = await shape("#00573f", "jpeg")
  const added = get(await catalog.addImage(id, original, FROM))
  expect(added).toMatchObject({
    need: "confirmation",
    image: { original: `${id}.jpg`, from: FROM, small: false },
  })
  expect(await readFile(join(root, `catalog/originals/${id}.jpg`))).toEqual(original)

  const ready = get(await catalog.confirm(id, added.confirmationKey))
  expect(ready).toMatchObject({ need: "ready", confirmation: { date: TODAY } })

  const quiz = await readJsonFile(root, "src/data/logos.json")
  expect(quiz.find((logo: { id: string }) => logo.id === id).image).toBe(`${id}.webp`)
  expect(await sharp((await catalog.readImage(id))!).metadata()).toMatchObject({
    format: "webp",
    width: 1024,
    hasAlpha: true,
  })
})

test("changing the image, team, letter or description needs confirming again", async () => {
  for (const change of [
    async () => catalog.addImage(id, await shape("#0c2340"), FROM),
    async () => catalog.correct(id, { teamId: "pwhl-boston-fleet" }),
    async () => catalog.correct(id, { letter: "Q" }),
    async () => catalog.correct(id, { description: "A plain shape" }),
  ]) {
    expect((await addAndConfirm()).need).toBe("ready")
    expect(get(await change()).need).toBe("confirmation")
  }
})

test("a page that is out of date cannot confirm", async () => {
  const shown = get(await catalog.addImage(id, await shape("#00573f"), FROM))
  await catalog.correct(id, { description: "A plain shape" })
  await expect(catalog.confirm(id, shown.confirmationKey)).rejects.toThrow(/has changed/)
})

test("an image file changed outside the page cannot be confirmed", async () => {
  const added = get(await catalog.addImage(id, await shape("#00573f"), FROM))
  await rm(join(root, `public/logos/${id}.webp`))
  expect(get(await catalog.snapshot()).need).toBe("image")
  await expect(catalog.confirm(id, added.confirmationKey)).rejects.toThrow(/missing or was changed/)
})

test("a refused image leaves the present one alone", async () => {
  await addAndConfirm()
  await expect(catalog.addImage(id, Buffer.from("no"), FROM)).rejects.toThrow(/SVG, PNG/)
  await expect(catalog.addImage(id, await shape("#000"), "")).rejects.toThrow(/web address/)
  expect(get(await catalog.snapshot()).need).toBe("ready")
})

test("replacing an image removes the old original", async () => {
  await catalog.addImage(id, await shape("#00573f"), FROM)
  await catalog.addImage(id, await shape("#00573f", "jpeg"), FROM)
  expect(readdirSync(join(root, "catalog/originals"))).toEqual([`${id}.jpg`])
})

test("discarding an image brings the placeholder back", async () => {
  const { letter } = await addAndConfirm()
  const discarded = get(await catalog.discardImage(id))
  expect(discarded).toMatchObject({ need: "image", image: null, confirmation: null })
  expect(await catalog.readImage(id)).toEqual(await makePlaceholder(letter))
  expect(existsSync(join(root, `catalog/originals/${id}.png`))).toBe(false)
})

test("only approved logos can have an image", async () => {
  const rejected = (await catalog.snapshot()).logos.find((logo) => logo.status === "rejected")!
  await expect(catalog.addImage(rejected.id, await shape("#000"), FROM)).rejects.toThrow(/approved/)
  expect(await catalog.readImage(rejected.id)).toBeNull()
})

test("the original is shown as a PNG, whatever it was", async () => {
  await catalog.addImage(
    id,
    Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18"/></svg>'),
    FROM,
  )
  expect((await sharp((await catalog.readOriginal(id))!).metadata()).format).toBe("png")
})
