// @vitest-environment node
import { createHash } from "node:crypto"
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, sep } from "node:path"
import { build } from "vite"
import { afterAll, beforeAll, expect, test } from "vitest"

import type { LogoRecord } from "../../../catalog/rules/types"

const records: LogoRecord[] = JSON.parse(readFileSync("catalog/logos.json", "utf8"))
const out = mkdtempSync(join(tmpdir(), "public-build-"))
let files: string[]

beforeAll(async () => {
  await build({
    configFile: "vite.config.ts",
    mode: "production",
    logLevel: "error",
    build: { outDir: out, emptyOutDir: true },
  })
  files = readdirSync(out, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(out.length + 1).split(sep).join("/"))
}, 60_000)
afterAll(() => rmSync(out, { recursive: true, force: true }))

test("the public site has only the quiz page and the approved logos", () => {
  const logos = files.filter((name) => name.startsWith("logos/")).sort()
  const approved = records.filter((logo) => logo.status === "approved")
  expect(logos).toEqual(approved.map((logo) => `logos/${logo.id}.webp`).sort())
  for (const name of files.filter((name) => !name.startsWith("logos/"))) {
    expect(name).toMatch(/^(index\.html|assets\/index-[\w-]+\.(js|css))$/)
  }
})

test("no original image is on the public site", () => {
  const hash = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex")
  const originals = readdirSync("catalog/originals").map((name) => hash(`catalog/originals/${name}`))
  expect(originals.length).toBeGreaterThan(0)
  const published = new Set(files.map((name) => hash(join(out, name))))
  expect(originals.filter((original) => published.has(original))).toEqual([])
})

test("no review page or private record is in the code players download", () => {
  const code = files
    .filter((name) => !name.startsWith("logos/"))
    .map((name) => readFileSync(join(out, name), "utf8"))
    .join("\n")
  expect(code).toContain("Letter Logo Quiz")
  for (const text of ["Logo Catalog", "/api/", "Confirm logo", "confirmationKey", "fingerprint"]) {
    expect(code, text).not.toContain(text)
  }
  const secrets = records.flatMap(({ image, confirmation, decisions }) => [
    image?.from,
    image?.fingerprint,
    confirmation?.of,
    ...decisions.map((decision) => decision.reason),
  ])
  expect(secrets.filter((secret) => secret && code.includes(secret))).toEqual([])
})
