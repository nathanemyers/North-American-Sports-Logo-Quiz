// @vitest-environment node
import { spawnSync } from "node:child_process"
import { mkdir, rm, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { afterEach, beforeEach, expect, test } from "vitest"

import { publish } from "../../../catalog/rules/publish"
import type { LogoRecord } from "../../../catalog/rules/types"
import { createCatalog } from "../../../catalog/server/service"
import { copyCatalog, readJsonFile } from "./helpers"

const APPROVED = { decision: "approved", date: "2027-01-10", notes: "Reviewed by the owner" }
const shape = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><circle cx="4" cy="4" r="3"/></svg>',
)

let root: string
let logo: LogoRecord
const save = (name: string, data: unknown) => writeFile(join(root, name), JSON.stringify(data))
const setRights = (data: unknown) => save("content/rights-decision.json", data)
function check() {
  const { status, stdout, stderr } = spawnSync(process.execPath, ["scripts/check-launch.ts"], {
    env: { ...process.env, CATALOG_ROOT: root },
    encoding: "utf8",
  })
  return { status, output: stdout + stderr }
}

/** A catalog with one approved logo, so the check can pass. */
beforeEach(async () => {
  root = await copyCatalog()
  await mkdir(join(root, "content"))
  await setRights(APPROVED)
  const logos: LogoRecord[] = await readJsonFile(root, "catalog/logos.json")
  logo = logos.find(({ teamId }) => teamId === "nfl-green-bay-packers")!
  await save("catalog/logos.json", [logo])
  await save("catalog/pairs.json", [])
  await save("src/data/logos.json", publish([logo]))
})
afterEach(() => rm(root, { recursive: true, force: true }))

async function makeReady() {
  const catalog = createCatalog({ root })
  const { logos } = await catalog.addImage(logo.id, shape, "https://example.com/brand")
  return () => catalog.confirm(logo.id, logos[0].confirmationKey)
}

test("each logo that is not ready is named, until it is", async () => {
  let result = check()
  expect(result.status).toBe(1)
  expect(result.output).toContain(`Green Bay Packers G (${logo.id}) needs an image.`)
  expect(result.output).not.toContain("rights decision is not")

  const confirm = await makeReady()
  result = check()
  expect(result.status).toBe(1)
  expect(result.output).toContain("needs confirmation.")

  await confirm()
  result = check()
  expect(result.output).toContain("Ready to launch. All 1 logos are ready")
  expect(result.status).toBe(0)
})

test("ready logos cannot launch without a complete rights decision", async () => {
  await (await makeReady())()
  for (const rights of [
    { decision: "pending", date: null, notes: "" },
    { ...APPROVED, decision: "rejected" },
    { ...APPROVED, date: null },
    { ...APPROVED, notes: " " },
  ]) {
    await setRights(rights)
    const { status, output } = check()
    expect(status, JSON.stringify(rights)).toBe(1)
    expect(output).toContain("The rights decision is not recorded.")
  }
})

test("quiz data that differs from the catalog is caught", async () => {
  await (await makeReady())()
  await save("src/data/logos.json", [{ ...publish([logo])[0], letter: "X" }])
  const { status, output } = check()
  expect(status).toBe(1)
  expect(output).toContain("does not match the catalog")
})
