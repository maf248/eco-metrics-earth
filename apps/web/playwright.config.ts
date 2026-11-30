import { workspaceRoot } from '@nx/devkit';
import { nxE2EPreset } from '@nx/playwright/preset';
import { defineConfig, devices } from '@playwright/test';

// For CI, you may want to set BASE_URL to the deployed application.
const baseURL = process.env['BASE_URL'] || 'http://localhost:3000';

/*
 * Workers compete with `next dev` compiling pages on demand: locally 2 (Playwright's default of half
 * the cores makes `page.goto` time out), in CI Playwright's default. `E2E_WORKERS` overrides both.
 */
function resolveWorkers(): number | string | undefined {
  const override = process.env['E2E_WORKERS'];
  if (override) return /^\d+$/.test(override) ? Number(override) : override;
  return process.env['CI'] ? undefined : 2;
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  ...nxE2EPreset(__filename, { testDir: './e2e' }),
  workers: resolveWorkers(),
  /* Renders every live page once before the first test (see the file). */
  globalSetup: './e2e/global-setup.ts',
  /* Show each test name in console output */
  reporter: 'list',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL,
    /* Tracing every test costs ~28% of the run and CI never uploads traces: trace only retries there. */
    trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure',
  },
  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'node apps/web/e2e/run-dev-servers.ts',
    /*
     * A category page, not `/`: polling it makes `next dev` compile the `[category]` route before
     * the first test, so a shard's first client navigation to a category does not wait for it.
     */
    url: 'http://localhost:3000/reforestation/',
    reuseExistingServer: !process.env.CI,
    cwd: workspaceRoot,
    timeout: 180_000,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 15_000 },
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      name: 'firefox-desktop',
      use: {
        ...devices['Desktop Firefox'],
        viewport: { width: 1280, height: 720 },
      },
      grep: /@smoke/,
    },
    {
      name: 'webkit-desktop',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1280, height: 720 },
      },
      grep: /@smoke/,
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
      grep: /@smoke/,
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 12'] },
      grep: /@smoke/,
    },
  ],
});
