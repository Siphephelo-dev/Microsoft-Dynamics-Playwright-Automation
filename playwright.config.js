
// @ts-check
const { defineConfig, devices } = require('@playwright/test');
require('dotenv').config();

const reportingLabs = (() => {
  try {
    return require('reporting-labs');
  } catch {
    return undefined;
  }
})();

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  testDir: './tests',
  /* Login once before the suite; reuse the saved session in every test */
  globalSetup: './global-setup.js',
  /* D365 E2E tests: login + navigation + form fills take 3-10 minutes each */
  timeout: 600000,          // 10 minutes per test
  expect: { timeout: 30000 }, // 30 s for individual expect() assertions
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on failure — always 2 retries; D365 UI can be flaky */
  retries: process.env.CI ? 3 : 2,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: [['list'], ['reporting-labs', reportingLabs]],
  
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    baseURL: process.env.BASE_URL,
    /* Inject the saved AAD session into every browser context */
    storageState: '.auth/session.json',
    actionTimeout: 30000,   // 30 s for individual page actions (click, fill, etc.)
    navigationTimeout: 60000, // 60 s for page navigations
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'Google Chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    },
  ],
});
