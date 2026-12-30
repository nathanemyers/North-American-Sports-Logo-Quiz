import { defineConfig, devices } from "@playwright/test"

const url = "http://localhost:4319"
const catalogUrl = "http://127.0.0.1:4320"
const catalog = "**/catalog/*.spec.ts"

// Tests run against the built site, so run `npm run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: url },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"], testIgnore: catalog },
    { name: "firefox", use: devices["Desktop Firefox"], testIgnore: catalog },
    { name: "webkit", use: devices["Desktop Safari"], testIgnore: catalog },
    { name: "phone", use: devices["Pixel 7"], testIgnore: catalog },
    {
      // The owner's review page is for desktop browsers only.
      name: "catalog",
      testMatch: catalog,
      use: { ...devices["Desktop Chrome"], baseURL: catalogUrl },
    },
  ],
  webServer: [
    { command: "npm run preview -- --port 4319 --strictPort", url },
    { command: "node tests/e2e/catalog/serve.ts", url: catalogUrl },
  ],
})
