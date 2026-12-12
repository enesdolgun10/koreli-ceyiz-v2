import { defineConfig } from "@playwright/test";

/**
 * Testler gerçek Supabase'e hiç bağlanmaz: bellekteki sahte sunucu ve ona göre alınmış
 * ayrı bir üretim derlemesi (.next-test) kullanılır. Kurulu Edge ile çalışır.
 */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: { baseURL: "http://127.0.0.1:3100", channel: "msedge", locale: "tr-TR", trace: "retain-on-failure" },
  webServer: [
    { command: "npm run mock", url: "http://127.0.0.1:54399/health", env: { MOCK_DATA: "fixture" }, reuseExistingServer: false },
    { command: "npm run build:mock && npm run start:mock", url: "http://127.0.0.1:3100/robots.txt", timeout: 240_000, reuseExistingServer: false },
  ],
});
