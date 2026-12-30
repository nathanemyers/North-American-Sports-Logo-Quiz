// Creates a marked placeholder for each logo that has no image yet.
// Run with: node scripts/make-placeholders.ts
import { existsSync, mkdirSync, writeFileSync } from "node:fs"

import logos from "../src/data/logos.json" with { type: "json" }

const folder = new URL("../public/logos/", import.meta.url)
mkdirSync(folder, { recursive: true })

let created = 0
for (const logo of logos) {
  const file = new URL(logo.image, folder)
  if (existsSync(file)) continue
  if (!logo.image.endsWith(".svg")) {
    throw new Error(`${logo.image} is missing, and only .svg placeholders can be made`)
  }

  // The launch check looks for data-placeholder.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" data-placeholder="true">
  <rect x="4" y="4" width="192" height="192" rx="12" fill="#fff" stroke="#6b7280" stroke-width="4" stroke-dasharray="12 8"/>
  <text x="100" y="130" font-family="sans-serif" font-size="110" font-weight="700" text-anchor="middle" fill="#374151">${logo.letter}</text>
  <text x="100" y="174" font-family="sans-serif" font-size="18" letter-spacing="2" text-anchor="middle" fill="#374151">PLACEHOLDER</text>
</svg>
`
  // "wx" refuses to replace a file, so a real logo can never be lost.
  writeFileSync(file, svg, { flag: "wx" })
  created++
}

console.log(`Created ${created} placeholders. ${logos.length - created} images already existed.`)
