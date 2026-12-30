// @vitest-environment node
import { existsSync } from "node:fs"
import { rm } from "node:fs/promises"
import { join } from "node:path"
import sharp from "sharp"
import { afterEach, beforeEach, expect, test } from "vitest"

import type { LogoDetails, Snapshot } from "../../../catalog/rules/types"
import { makePlaceholder } from "../../../catalog/server/placeholder"
import { createCatalog, type Catalog } from "../../../catalog/server/service"
import { copyCatalog, packers, readJsonFile, TODAY } from "./helpers"

let root: string
let catalog: Catalog
beforeEach(async () => {
  root = await copyCatalog()
  catalog = createCatalog({ root, today: () => TODAY })
})
afterEach(() => rm(root, { recursive: true, force: true }))

const details: LogoDetails = {
  teamId: packers.id,
  letter: "G",
  type: "cap",
  description: "Round shape",
  source: "https://example.com/listing/new",
  checkedOn: TODAY,
}
const find = (snapshot: Snapshot, id: string) => snapshot.logos.find((logo) => logo.id === id)!
const quizIds = async () =>
  (await readJsonFile(root, "src/data/logos.json")).map((logo: { id: string }) => logo.id)
const imagePath = (id: string) => join(root, `public/logos/${id}.webp`)
const recordNew = async () => (await catalog.record(details)).logos.at(-1)!

test("a new logo is a candidate and stays out of the quiz until approved", async () => {
  const before = await quizIds()
  const logo = await recordNew()
  expect(logo).toMatchObject({ ...details, status: "candidate", decisions: [], need: null })
  expect(logo.id).toMatch(/^l-[0-9a-f]{4}$/)
  expect(await quizIds()).toEqual(before)
  expect(existsSync(imagePath(logo.id))).toBe(false)

  const approved = find(await catalog.decide(logo.id, "approved", ""), logo.id)
  expect(approved).toMatchObject({ status: "approved", need: "image" })
  expect(approved.decisions).toEqual([{ action: "approved", date: TODAY }])
  expect(await quizIds()).toEqual([...before, logo.id])
  expect(await catalog.readImage(logo.id)).toEqual(await makePlaceholder("G"))
})

test("every problem is listed and nothing is saved", async () => {
  const before = await readJsonFile(root, "catalog/logos.json")
  const error = await catalog.record({}).catch((error) => error)
  expect(error.problems.map(({ field }: { field: string }) => field)).toEqual([
    "teamId",
    "letter",
    "type",
    "description",
    "source",
    "checkedOn",
  ])
  expect(await readJsonFile(root, "catalog/logos.json")).toEqual(before)
})

test("a rejected logo keeps its reason, and its source leads back to it", async () => {
  const { id } = await recordNew()
  await expect(catalog.decide(id, "rejected", " ")).rejects.toThrow(/reason/)
  const rejected = find(await catalog.decide(id, "rejected", "Two letters"), id)
  expect(rejected.decisions).toEqual([{ action: "rejected", date: TODAY, reason: "Two letters" }])
  expect(await quizIds()).not.toContain(id)

  const error = await catalog.record(details).catch((error) => error)
  expect(error.problems).toEqual([expect.objectContaining({ field: "source", logoId: id })])

  const restored = find(await catalog.decide(id, "restored", ""), id)
  expect(restored.status).toBe("candidate")
  expect(restored.decisions).toHaveLength(2)
})

test("a removed logo loses its finished image and gets it back when approved again", async () => {
  const { id } = await recordNew()
  await catalog.decide(id, "approved", "")
  const file = await sharp({ create: { width: 900, height: 900, channels: 3, background: "#c8102e" } })
    .extend({ top: 50, bottom: 50, left: 50, right: 50, background: "#fff" })
    .png()
    .toBuffer()
  const added = find(await catalog.addImage(id, file, "https://example.com/brand"), id)
  await catalog.confirm(id, added.confirmationKey)
  const finished = await catalog.readImage(id)

  await expect(catalog.decide(id, "removed", "")).rejects.toThrow(/reason/)
  await catalog.decide(id, "removed", "Retired")
  expect(await quizIds()).not.toContain(id)
  expect(existsSync(imagePath(id))).toBe(false)
  expect(existsSync(join(root, `catalog/originals/${id}.png`))).toBe(true)
  await expect(catalog.discardImage(id)).rejects.toThrow(/approved/)

  await catalog.decide(id, "restored", "")
  expect(existsSync(imagePath(id))).toBe(false)
  const back = find(await catalog.decide(id, "approved", ""), id)
  expect(back.need).toBe("confirmation")
  expect(await catalog.readImage(id)).toEqual(finished)
})

test("a logo whose original is missing comes back without an image", async () => {
  const { id } = await recordNew()
  await catalog.decide(id, "approved", "")
  const file = await sharp({ create: { width: 900, height: 900, channels: 4, background: "#0000" } })
    .composite([{ input: { create: { width: 500, height: 500, channels: 3, background: "#c8102e" } } }])
    .png()
    .toBuffer()
  await catalog.addImage(id, file, "https://example.com/brand")
  await catalog.decide(id, "removed", "Retired")
  await rm(join(root, `catalog/originals/${id}.png`))
  await catalog.decide(id, "restored", "")
  expect(find(await catalog.decide(id, "approved", ""), id)).toMatchObject({ need: "image", image: null })
})

test("a decision that the status does not allow is refused", async () => {
  const { id } = await recordNew()
  await expect(catalog.decide(id, "removed", "Why")).rejects.toThrow(/candidate cannot be removed/)
  await expect(catalog.decide(id, "restored", "")).rejects.toThrow(/cannot be restored/)
})
