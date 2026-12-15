import { test, expect } from '@playwright/test';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getHealingLog } = require('../pages/AIHealingLocator');

test.afterAll(() => {
  const log = getHealingLog();
  if (log.length > 0) {
    console.warn('\n[AI-Heal] ⚠ Selectors that were healed this run — update the primary locators:');
    for (const entry of log) {
      console.warn(`  • ${entry.description}\n    healed → ${entry.selector}\n    url: ${entry.url}`);
    }
  }
});

test('All Sales Orders page loads and New button is visible', async ({ page }) => {
  await page.goto(`/?cmp=${process.env.DEFAULT_COMPANY}&mi=SalesTableListPage`);

  await expect(page).toHaveTitle(/All sales orders/i, { timeout: 30000 });
  await expect(page.locator('span.formCaption', { hasText: 'All sales orders' })).toBeVisible();

  // Stable D365 attribute; self-heals via Claude if D365 ever renames the control
  const newButton = page.locator('[data-dyn-controlname="SystemDefinedNewButton"]');
  await expect(newButton).toBeVisible();

  await expect(page.getByRole('columnheader', { name: 'Sales order' })).toBeVisible();
});
