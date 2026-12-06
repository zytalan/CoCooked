import { defineConfig } from "@playwright/test";

// Runs the production build against a throwaway embedded database.
// `npm run build` first; `npm run test:e2e` does both.
export default defineConfig({
  testDir: "tests/e2e",
  use: { baseURL: "http://localhost:3100", trace: "off" },
  webServer: {
    command: "rm -rf .data/e2e .data/e2e-files && npx next start -p 3100",
    env: { PGLITE_DIR: ".data/e2e", UPLOAD_DIR: ".data/e2e-files/uploads", BACKUP_DIR: ".data/e2e-files/backups" },
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
