import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT || 4173);

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 20 * 1000,
  forbidOnly: !!process.env.CI,
  use: { baseURL: `http://localhost:${port}` },
  webServer: { command: `npm run build && npm run preview -- --port ${port} --strictPort`, port },
});
