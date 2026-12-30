// @vitest-environment node
import { existsSync } from "node:fs"
import { rm } from "node:fs/promises"
import { join } from "node:path"
import sharp from "sharp"
import { afterEach, beforeEach, describe, expect, test } from "vitest"

import { decidePair, isOpen, markPair } from "../../../catalog/rules/pairs"
import type { LookAlikePair, PairDecision, Snapshot } from "../../../catalog/rules/types"
import { createCatalog, type Catalog } from "../../../catalog/server/service"
import { copyCatalog, readJsonFile, record, TODAY } from "./helpers"

describe("rules", () => {
  const a = record({ id: "l-000a" })
  const b = record({ id: "l-000b" })
  const pair: LookAlikePair = { logoIds: [a.id, b.id], decision: null }

  test("two approved logos with the same letter can be marked once", () => {
    expect(markPair([], [a, b], a.id, b.id)).toEqual([pair])
    expect(() => markPair([pair], [a, b], b.id, a.id)).toThrow(/already marked/)
    expect(() => markPair([], [a, b], a.id, a.id)).toThrow(/another logo/)
    expect(() => markPair([], [a, b], a.id, "l-ffff")).toThrow(/another logo/)
    expect(() => markPair([], [a, { ...b, letter: "B" }], a.id, b.id)).toThrow(/same letter/)
    expect(() => markPair([], [a, { ...b, status: "removed" }], a.id, b.id)).toThrow(/approved/)
  })

  test.each<[PairDecision, string, string[]]>([
    ["keep both", "", []],
    ["keep one", a.id, [b.id]],
    ["keep one", b.id, [a.id]],
    ["keep neither", "", [a.id, b.id]],
  ])("%s (%s)", (decision, keepId, removed) => {
    const result = decidePair(pair, [a, b], decision, keepId, " Too close ", TODAY)
    expect(result.pair).toEqual({ ...pair, decision, date: TODAY, reason: "Too close" })
    for (const logo of result.logos) {
      const isRemoved = removed.includes(logo.id)
      expect(logo.status).toBe(isRemoved ? "removed" : "approved")
      expect(logo.decisions).toHaveLength(isRemoved ? 2 : 1)
      if (isRemoved) expect(logo.decisions[1].reason).toBe("Look-alike: Too close")
    }
    expect(isOpen(result.pair, result.logos)).toBe(false)
  })

  test("a decision needs a reason, a choice and an open pair", () => {
    expect(() => decidePair(pair, [a, b], "keep both", "", " ", TODAY)).toThrow(/reason/)
    expect(() => decidePair(pair, [a, b], "keep one", "l-ffff", "Why", TODAY)).toThrow(/which logo/)
    expect(() => decidePair(pair, [a, b], "" as PairDecision, "", "Why", TODAY)).toThrow(/what to keep/)
    const settled = { ...pair, decision: "keep both" as const }
    expect(() => decidePair(settled, [a, b], "keep both", "", "Why", TODAY)).toThrow(/does not need/)
  })

  test("a pair is open only while both logos are in the quiz", () => {
    expect(isOpen(pair, [a, b])).toBe(true)
    expect(isOpen(pair, [a, { ...b, status: "removed" }])).toBe(false)
    // A logo that was not kept has come back, so the question is open again.
    expect(isOpen({ ...pair, decision: "keep one" }, [a, b])).toBe(true)
  })
})

describe("in the catalog", () => {
  let root: string
  let catalog: Catalog
  beforeEach(async () => {
    root = await copyCatalog()
    catalog = createCatalog({ root, today: () => TODAY })
  })
  afterEach(() => rm(root, { recursive: true, force: true }))

  const find = (snapshot: Snapshot, id: string) => snapshot.logos.find((logo) => logo.id === id)!
  const shape = () =>
    sharp({ create: { width: 900, height: 900, channels: 3, background: "#c8102e" } })
      .extend({ top: 50, bottom: 50, left: 50, right: 50, background: "#fff" })
      .png()
      .toBuffer()

  async function addImages(ids: string[]) {
    for (const id of ids) {
      const added = find(await catalog.addImage(id, await shape(), "https://example.com/brand"), id)
      await catalog.confirm(id, added.confirmationKey)
    }
    return catalog.snapshot()
  }
  const keysOf = (snapshot: Snapshot, ids: string[]) =>
    ids.map((id) => find(snapshot, id).confirmationKey)

  test("an undecided pair is never ready, and a decision is followed everywhere", async () => {
    const [{ id: pairId, logoIds }] = (await catalog.snapshot()).pairs
    const [kept, dropped] = logoIds
    const before = await addImages(logoIds)
    expect(logoIds.map((id) => find(before, id).need)).toEqual(["look-alike", "look-alike"])

    const after = await catalog.decidePair(pairId, {
      decision: "keep one",
      keepId: kept,
      reason: "Same shape",
      keys: keysOf(before, logoIds),
    })
    expect(find(after, kept).need).toBe("ready")
    expect(find(after, dropped)).toMatchObject({ status: "removed", need: null })
    expect(after.pairs[0]).toMatchObject({ open: false, decision: "keep one", date: TODAY })

    const quiz = (await readJsonFile(root, "src/data/logos.json")).map((logo: { id: string }) => logo.id)
    expect(quiz).toContain(kept)
    expect(quiz).not.toContain(dropped)
    expect(existsSync(join(root, `public/logos/${dropped}.webp`))).toBe(false)
    expect(existsSync(join(root, `catalog/originals/${dropped}.png`))).toBe(true)
  })

  test("both logos need real images first, and the page must be up to date", async () => {
    const start = await catalog.snapshot()
    const [{ id, logoIds }] = start.pairs
    const choice = { decision: "keep both" as const, keepId: "", reason: "Different colors" }
    await expect(
      catalog.decidePair(id, { ...choice, keys: keysOf(start, logoIds) }),
    ).rejects.toThrow(/real image/)

    const shown = await addImages(logoIds)
    await catalog.correct(logoIds[0], { description: "A plain shape" })
    await expect(
      catalog.decidePair(id, { ...choice, keys: keysOf(shown, logoIds) }),
    ).rejects.toThrow(/has changed/)
    expect((await catalog.snapshot()).pairs[0].open).toBe(true)
  })

  test("marking a pair stops both logos from being ready", async () => {
    const { logos, pairs } = await catalog.snapshot()
    const paired = pairs.flatMap((pair) => pair.logoIds)
    const free = logos.filter((logo) => logo.status === "approved" && !paired.includes(logo.id))
    const first = free.find((logo) => free.some((o) => o !== logo && o.letter === logo.letter))!
    const second = free.find((logo) => logo !== first && logo.letter === first.letter)!
    const ids = [first.id, second.id]

    const ready = await addImages(ids)
    expect(ids.map((id) => find(ready, id).need)).toEqual(["ready", "ready"])
    const marked = await catalog.markPair(first.id, second.id)
    expect(ids.map((id) => find(marked, id).need)).toEqual(["look-alike", "look-alike"])
  })
})
