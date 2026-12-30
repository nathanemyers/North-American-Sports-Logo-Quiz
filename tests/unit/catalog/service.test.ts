// @vitest-environment node
import { readdirSync } from "node:fs"
import { readFile, rm } from "node:fs/promises"
import { createServer, request as httpRequest, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { join } from "node:path"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { CatalogFiles } from "../../../catalog/server/files"
import { catalogMiddleware } from "../../../catalog/server/http"
import { createCatalog } from "../../../catalog/server/service"
import { copyCatalog, TODAY } from "./helpers"

let root: string
beforeEach(async () => {
  root = await copyCatalog()
})
afterEach(() => rm(root, { recursive: true, force: true }))

const stored = () =>
  Promise.all(
    ["catalog/logos.json", "src/data/logos.json"].map((name) => readFile(join(root, name), "utf8")),
  )

describe("requests", () => {
  let server: Server
  let host: string
  beforeEach(async () => {
    const handle = catalogMiddleware(createCatalog({ root, today: () => TODAY }))
    server = createServer((request, response) =>
      handle(request, response, () => response.writeHead(204).end()),
    )
    await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
    host = `127.0.0.1:${(server.address() as AddressInfo).port}`
  })
  afterEach(() => new Promise((done) => server.close(done)))

  function send(method: string, path: string, headers: Record<string, string> = {}, body?: unknown) {
    const [hostname, port] = host.split(":")
    return new Promise<{ status: number; body: any }>((done, fail) => {
      const request = httpRequest({ hostname, port, path, method, headers }, async (response) => {
        const chunks = []
        for await (const chunk of response) chunks.push(chunk)
        const text = Buffer.concat(chunks).toString()
        done({ status: response.statusCode!, body: text && JSON.parse(text) })
      })
      request.on("error", fail)
      request.end(body === undefined ? undefined : JSON.stringify(body))
    })
  }
  const json = { "Content-Type": "application/json" }

  test("the catalog has every record, and what each logo needs", async () => {
    const { status, body } = await send("GET", "/api/catalog")
    expect(status).toBe(200)
    expect(body.logos.length).toBeGreaterThanOrEqual(98)
    expect(body.teams).toHaveLength(191)
    const { image, confirmation, ready } = body.totals.all
    const approved = body.logos.filter((logo: any) => logo.status === "approved")
    expect(image + confirmation + ready + body.totals.all["look-alike"]).toBe(approved.length)
  })

  test("other sites are refused, and nothing changes", async () => {
    const before = await stored()
    const [{ id }] = JSON.parse(before[0])
    const change = { description: "A plain shape" }
    const callers: Record<string, string>[] = [
      {},
      { Origin: "https://example.com" },
      { Origin: "null" },
      { Origin: `http://${host}`, "Sec-Fetch-Site": "cross-site" },
      { Origin: "http://evil.test", Host: "evil.test" },
    ]
    for (const headers of callers) {
      const result = await send("PATCH", `/api/logos/${id}`, { ...json, ...headers }, change)
      expect(result.status, JSON.stringify(headers)).toBe(403)
    }
    expect((await send("GET", "/api/catalog", { Host: "evil.test" })).status).toBe(403)
    expect((await send("GET", "/api/catalog", { "Sec-Fetch-Site": "same-site" })).status).toBe(403)
    expect(await stored()).toEqual(before)

    const allowed = await send("PATCH", `/api/logos/${id}`, { ...json, Origin: `http://${host}` }, change)
    expect(allowed.status).toBe(200)
  })

  test("a refused change returns each problem and saves nothing", async () => {
    const before = await stored()
    const [{ id }] = JSON.parse(before[0])
    const { status, body } = await send(
      "PATCH",
      `/api/logos/${id}`,
      { ...json, Origin: `http://${host}` },
      { letter: "??", source: "nowhere", status: "removed" },
    )
    expect(status).toBe(422)
    expect(body.problems.map((problem: any) => problem.field)).toEqual(["letter", "source"])
    expect(await stored()).toEqual(before)
  })

  test("unknown addresses are not found, and pages are passed on", async () => {
    expect((await send("GET", "/api/logos/..%2f..%2fpackage.json/image")).status).toBe(404)
    expect((await send("GET", "/api/logos/l-zzzz/image")).status).toBe(404)
    expect((await send("GET", "/")).status).toBe(204)
  })
})

describe("saving", () => {
  test("a failed save leaves the old files and nothing half-written", async () => {
    const before = await stored()
    const [{ id }] = JSON.parse(before[0])
    const files = new CatalogFiles(root)
    vi.spyOn(files, "saveJson").mockImplementation(async (name) => {
      // Fails after writing the temporary file, because a folder cannot be replaced.
      await files.save(name.replace("logos.json", "originals"), "{")
    })
    await expect(
      createCatalog({ root, files }).correct(id, { description: "A plain shape" }),
    ).rejects.toThrow()
    expect(await stored()).toEqual(before)
    expect(readdirSync(join(root, "catalog")).sort()).toEqual(["logos.json", "originals", "pairs.json"])
  })

  test("changes made at the same time are all kept", async () => {
    const catalog = createCatalog({ root, today: () => TODAY })
    const ids = (await catalog.snapshot()).logos.slice(0, 5).map((logo) => logo.id)
    await Promise.all(ids.map((id) => catalog.correct(id, { description: `Shape ${id}` })))
    const { logos } = await catalog.snapshot()
    for (const id of ids) {
      expect(logos.find((logo) => logo.id === id)!.description).toBe(`Shape ${id}`)
    }
  })

  test("files outside the catalog cannot be reached", () => {
    const files = new CatalogFiles(root)
    for (const name of ["package.json", "catalog/../package.json", "/etc/hosts", "catalog-other/x", "src/data"]) {
      expect(() => files.path(name), name).toThrow(/Outside/)
    }
  })
})
