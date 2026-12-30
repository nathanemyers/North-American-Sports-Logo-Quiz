import { defineConfig, devices } from "@playwright/test"

const url = "http://localhost:4319"

// Tests run against the built site, so run `npm run build` first.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: url },
  projects: [
    { name: "chromium", use: devices["Desktop Chrome"] },
    { name: "firefox", use: devices["Desktop Firefox"] },
    { name: "webkit", use: devices["Desktop Safari"] },
    { name: "phone", use: devices["Pixel 7"] },
  ],
  webServer: {
    command: "npm run preview -- --port 4319 --strictPort",
    url,
  },
})
