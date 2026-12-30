// Runs the review page on a temporary copy, so tests never touch the real catalog.
import { createServer } from "vite"

import { copyCatalog } from "../../unit/catalog/helpers.ts"

process.env.CATALOG_ROOT = await copyCatalog()
const server = await createServer({
  configFile: "vite.catalog.config.ts",
  server: { port: 4320 },
})
await server.listen()
server.printUrls()
