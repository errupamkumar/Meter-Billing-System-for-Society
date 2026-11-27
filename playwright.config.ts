import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end QA against the real stack (Next.js → Spring Boot → SQL Server) with the demo seed.
 * Start the backend (demo profile) and the frontend, run `npm run seed:demo` once, then `npm run test:e2e`.
 * Tests share one database, so they run in a single worker.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'qa/test-results',
  fullyParallel: false,
  workers: 1,
  // One retry: an intermittent pass is reported as "flaky" (never hidden) and listed in docs/QA-REPORT.md.
  retries: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'qa/playwright-report', open: 'never' }],
    ['json', { outputFile: 'qa/e2e-results.json' }],
    ['junit', { outputFile: 'qa/e2e-results.xml' }],
  ],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:9002',
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    acceptDownloads: true,
  },
  projects: [
    { name: 'qa', testIgnore: /demo\.spec\.ts/, use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'demo',
      testMatch: /demo\.spec\.ts/,
      timeout: 600_000,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, video: { mode: 'on', size: { width: 1440, height: 900 } } },
    },
  ],
});
