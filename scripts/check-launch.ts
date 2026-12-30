// Fails until the site may go public: the owner has recorded a rights decision
// and every logo in the quiz is ready. Run with: npm run check:launch
import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import { publish } from "../catalog/rules/publish.ts"
import type { Need } from "../catalog/rules/types.ts"
import { isRealDate } from "../catalog/rules/validate.ts"
import { createCatalog } from "../catalog/server/service.ts"

// Tests set CATALOG_ROOT to a temporary copy.
const root = process.env.CATALOG_ROOT ?? fileURLToPath(new URL("..", import.meta.url))
const readJson = async (name: string) => JSON.parse(await readFile(join(root, name), "utf8"))

const NEEDS: Record<Exclude<Need, "ready">, string> = {
  image: "needs an image",
  confirmation: "needs confirmation",
  "look-alike": "is waiting on a look-alike decision",
}

const problems: string[] = []

const RIGHTS = "content/rights-decision.json"
const rights = await readJson(RIGHTS)
if (rights.decision !== "approved" || !isRealDate(rights.date ?? "") || !rights.notes?.trim()) {
  problems.push(
    `The rights decision is not recorded. In ${RIGHTS}, the project owner sets "decision" to "approved", the date, and what it is based on in "notes".`,
  )
}

const { logos, teams } = await createCatalog({ root }).snapshot()
for (const logo of logos) {
  if (!logo.need || logo.need === "ready") continue
  const team = teams.find((team) => team.id === logo.teamId)
  problems.push(`${team?.name ?? "Unknown team"} ${logo.letter} (${logo.id}) ${NEEDS[logo.need]}.`)
}

const quizLogos = await readJson("src/data/logos.json")
if (quizLogos.length === 0) problems.push("The quiz has no logos.")
if (JSON.stringify(quizLogos) !== JSON.stringify(publish(logos))) {
  problems.push(
    "src/data/logos.json does not match the catalog. Save any change on the review page to write it again.",
  )
}

if (problems.length > 0) {
  console.error(`Not ready to launch:\n${problems.map((problem) => `- ${problem}`).join("\n")}`)
  process.exitCode = 1
} else {
  console.log(`Ready to launch. All ${quizLogos.length} logos are ready, and the rights decision is recorded.`)
}
