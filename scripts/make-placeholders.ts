// Creates a marked placeholder for each logo that has no image yet.
// Run with: node scripts/make-placeholders.ts
import { existsSync, mkdirSync, writeFileSync } from "node:fs"

import { makePlaceholder } from "../catalog/server/placeholder.ts"
import logos from "../src/data/logos.json" with { type: "json" }

const folder = new URL("../public/logos/", import.meta.url)
mkdirSync(folder, { recursive: true })

let created = 0
for (const logo of logos) {
  const file = new URL(logo.image, folder)
  if (existsSync(file)) continue
  // "wx" refuses to replace a file, so a real logo can never be lost.
  writeFileSync(file, await makePlaceholder(logo.letter), { flag: "wx" })
  created++
}

console.log(`Created ${created} placeholders. ${logos.length - created} images already existed.`)
