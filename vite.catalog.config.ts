// The owner's review page. The public build uses vite.config.ts and never this file.
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vite"

import { catalogMiddleware } from "./catalog/server/http.ts"
import { createCatalog } from "./catalog/server/service.ts"

const project = fileURLToPath(new URL(".", import.meta.url))

export default defineConfig({
  root: `${project}catalog`,
  // Images are served by the catalog itself.
  publicDir: false,
  cacheDir: `${project}node_modules/.vite-catalog`,
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "catalog",
      configureServer(server) {
        // Tests set CATALOG_ROOT to a temporary copy.
        const root = process.env.CATALOG_ROOT ?? project
        server.middlewares.use(catalogMiddleware(createCatalog({ root })))
      },
    },
  ],
  resolve: { alias: { "@": `${project}src` } },
  server: {
    // Only this computer can connect.
    host: "127.0.0.1",
    port: 5180,
    strictPort: true,
    cors: false,
    fs: { allow: [project] },
    // Saving a record must not reload the page.
    watch: { ignored: ["**/catalog/*.json", "**/catalog/originals/**", "**/src/data/**"] },
  },
})
