// Used once, to create the catalog records from the first review.
// Run with: node scripts/import-inventory.ts
import { randomBytes } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"

import { publish } from "../catalog/rules/publish.ts"
import type { LogoRecord, LookAlikePair } from "../catalog/rules/types.ts"
import { CatalogFiles } from "../catalog/server/files.ts"
import type { Logo, LogoType, Team } from "../src/game/types.ts"
import { readCsv } from "./read-csv.ts"

const root = new URL("..", import.meta.url).pathname
const files = new CatalogFiles(decodeURIComponent(root))
for (const name of ["catalog/logos.json", "catalog/pairs.json"]) {
  if (existsSync(files.path(name))) throw new Error(`${name} already exists`)
}

const teams = await files.readJson<Team[]>("src/data/teams.json")
const present = await files.readJson<Logo[]>("src/data/logos.json")
const rows = readCsv(
  readFileSync(
    new URL("../specs/001-letter-logo-quiz/logo-inventory.csv", import.meta.url),
    "utf8",
  ),
)

const used = new Set(present.map((logo) => logo.id))
function newId() {
  let id
  do id = `l-${randomBytes(2).toString("hex")}`
  while (used.has(id))
  used.add(id)
  return id
}

const DATE = "2026-12-29"
const logos = rows.map((row): LogoRecord => {
  const team = teams.find((t) => t.league === row.league && t.name === row.team)
  if (!team) throw new Error(`Unknown team: ${row.league} ${row.team}`)
  const approved = row.status.startsWith("qualifies")
  const id = present.find((logo) => logo.source === row.source)?.id
  if (approved && !id) throw new Error(`No id for ${row.team}: ${row.source}`)
  return {
    id: id ?? newId(),
    teamId: team.id,
    letter: row.letter,
    type: row.logo_type.toLowerCase() as LogoType,
    description: row.description,
    source: row.source,
    checkedOn: row.date_checked,
    status: approved ? "approved" : "rejected",
    decisions: [
      approved
        ? { action: "approved", date: DATE }
        : {
            action: "rejected",
            date: DATE,
            reason: "Excluded by the project owner in the first review",
          },
    ],
    image: null,
    confirmation: null,
  }
})

function find(teamId: string, description: string) {
  const logo = logos.find((l) => l.teamId === teamId && l.description === description)
  if (!logo) throw new Error(`Not found: ${teamId} ${description}`)
  return logo.id
}
const pairs: LookAlikePair[] = [
  {
    logoIds: [
      find("nfl-chicago-bears", "Orange wishbone C"),
      find("mlb-cincinnati-reds", "White wishbone C"),
    ],
    decision: null,
  },
  {
    logoIds: [
      find("mlb-chicago-cubs", "Light C around a red star"),
      find("mls-chicago-fire", "Red C around a star"),
    ],
    decision: null,
  },
]

await files.saveJson("catalog/logos.json", logos)
await files.saveJson("catalog/pairs.json", pairs)
await files.saveJson("src/data/logos.json", publish(logos))
console.log(`Imported ${logos.length} logos and ${pairs.length} look-alike pairs.`)
