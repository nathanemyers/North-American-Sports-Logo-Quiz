import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import type { LogoRecord, LookAlikePair } from "../../../catalog/rules/types.ts"
import type { Team } from "../../../src/game/types.ts"

export const TODAY = "2027-01-15"

export const packers: Team = {
  id: "nfl-green-bay-packers",
  league: "NFL",
  name: "Green Bay Packers",
  location: "Green Bay",
  nickname: "Packers",
  shortNames: ["GB"],
}

export const record = (changes: Partial<LogoRecord> = {}): LogoRecord => ({
  id: "l-0001",
  teamId: packers.id,
  letter: "G",
  type: "primary",
  description: "White G in an oval",
  source: "https://example.com/listing/1",
  checkedOn: "2026-12-29",
  status: "approved",
  decisions: [{ action: "approved", date: "2026-12-29" }],
  image: null,
  confirmation: null,
  ...changes,
})

export const image = {
  original: "l-0001.png",
  from: "https://example.com/brand",
  fingerprint: "abc",
  small: false,
}

/**
 * Copies the catalog to a temporary folder, so tests never touch the real one.
 * The copy starts without images and with undecided pairs, however far the
 * real catalog has got.
 */
export async function copyCatalog(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "catalog-"))
  for (const file of ["catalog/logos.json", "catalog/pairs.json"]) {
    await cp(file, join(root, file))
  }
  await cp("src/data", join(root, "src/data"), { recursive: true })
  await cp("public/logos", join(root, "public/logos"), { recursive: true })
  await mkdir(join(root, "catalog/originals"), { recursive: true })

  const logos: LogoRecord[] = await readJsonFile(root, "catalog/logos.json")
  const pairs: LookAlikePair[] = (await readJsonFile(root, "catalog/pairs.json")).slice(0, 2)
  const paired = pairs.flatMap((pair) => pair.logoIds)
  const blank = logos.map((logo) => ({
    ...logo,
    ...(paired.includes(logo.id) && { status: "approved", decisions: logo.decisions.slice(0, 1) }),
    image: null,
    confirmation: null,
  }))
  await writeFile(
    join(root, "catalog/pairs.json"),
    JSON.stringify(pairs.map(({ logoIds }) => ({ logoIds, decision: null }))),
  )
  await writeFile(join(root, "catalog/logos.json"), JSON.stringify(blank))
  return root
}

export const readJsonFile = async (root: string, name: string) =>
  JSON.parse(await readFile(join(root, name), "utf8"))
