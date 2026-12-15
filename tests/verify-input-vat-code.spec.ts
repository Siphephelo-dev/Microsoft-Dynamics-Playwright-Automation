import { test, expect, Page, Locator } from '@playwright/test';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { stepWithEvidence } = require('../utils/evidence');

// ─── Test data ────────────────────────────────────────────────────────────────
// "Input VAT Code_XX" in the test cases = Sales tax code "XX" in the grid.
// Names are exactly as stored in D365 (the Name field is cut off at 30 characters).
const INPUT_VAT_CODES: { testCase: string; code: string; name: string }[] = [
  { testCase: '01. TC_Finance_ Verify Input VAT Code_V0', code: 'V0', name: 'Input VAT - Zero Rated (0%)' },
  { testCase: '02. TC_Finance_ Verify Input VAT code_V7', code: 'V7', name: 'Input VAT - Vendor not registe' },
  { testCase: '03. TC_Finance_ Verify Input VAT code_V9', code: 'V9', name: 'Input VAT - VAT not applicable' },
  { testCase: '04. TC_Finance_ Verify Input VAT Code_W1', code: 'W1', name: 'Input VAT - Standard rated (15' },
  { testCase: '05. TC_Finance_ Verify Input VAT Code_W2', code: 'W2', name: 'Input VAT - Capital goods (15%' },
  { testCase: '07. TC_Finance_ Verify Input VAT Code_W6', code: 'W6', name: 'Input VAT - Not claimable' },
  { testCase: '08. TC_Finance_ Verify Input VAT Code_W8', code: 'W8', name: 'Input VAT - Bad debts (15%)' },
];
const NAV_SEARCH_TERM     = 'Sales tax codes';
const NAV_SEARCH_PATH     = 'Tax > Indirect taxes > Sales tax';
const PAGE_CAPTION        = 'Sales tax codes';
const PAGE_MENU_ITEM      = 'TaxTable';

// ─── Selectors (live-verified data-dyn-controlname / name / aria attributes) ──
const SEL = {
  navSearchButton:   'button[aria-label="Search"]#NavigationSearchExpandableControl',
  navSearchInput:    'input[aria-label="Search for a page"]',
  navSearchResult:   'li[role="option"].searchBox-listItem',
  // Two nested nodes share controlname "Grid"; the ReactList wrapper is the outer one
  grid:              '[data-dyn-controlname="Grid"][data-dyn-role="ReactList"]',
  taxCodeHeader:     '[role="columnheader"]:has([data-dyn-controlname="TaxTable_TaxCode"])',
  taxNameHeader:     '[role="columnheader"]:has([data-dyn-controlname="TaxTable_TaxName"])',
  taxCodeFilter:     'input[name="FilterField_TaxTable_TaxCode_TaxCode_Input_0"]',
  taxCodeApply:      'button[name="TaxTable_TaxCode_ApplyFilters"]',
  taxCodeCell:       '[data-dyn-controlname="TaxTable_TaxCode"] input',
  taxNameCell:       '[data-dyn-controlname="TaxTable_TaxName"] input',
};

/** D365 shows a busy indicator while the AOS processes a request. */
async function waitForD365Idle(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded');
  await page.waitForLoadState('networkidle').catch(() => { /* D365 keeps long-polling; not fatal */ });
  await page.locator('#ShellBlockingDiv, .blockingDiv').first()
    .waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
}

/** Grid row whose Sales tax code cell holds exactly the given value. */
function taxCodeRow(grid: Locator, code: string): Locator {
  return grid.locator('[role="row"]').filter({
    has: grid.page().locator(`${SEL.taxCodeCell}[value="${code}"]`),
  });
}

for (const { testCase, code: EXPECTED_TAX_CODE, name: EXPECTED_TAX_NAME } of INPUT_VAT_CODES) {
  test(testCase, async ({ page }) => {
    // ─── LOGIN ──────────────────────────────────────────────────────────────────
    await stepWithEvidence(page, 'Login: open NAXT and confirm landing page', async () => {
      // Authentication comes from the saved session (.auth/session.json, global-setup.js)
      await page.goto('/');
      await waitForD365Idle(page);
      await expect(page).toHaveTitle(/Finance and Operations/i, { timeout: 60000 });
      await expect(page.locator(SEL.navSearchButton)).toBeVisible();
    });

    // ─── NAVIGATE TO SALES TAX CODES ────────────────────────────────────────────
    await stepWithEvidence(page, 'Navigate to Tax > Indirect taxes > Sales tax > Sales tax codes', async () => {
      await page.locator(SEL.navSearchButton).click();
      const searchInput = page.locator(SEL.navSearchInput);
      await expect(searchInput).toBeVisible();
      // The search box can drop the first keystrokes while it expands — retype until it sticks
      await expect(async () => {
        await searchInput.click();
        await searchInput.fill('');
        await searchInput.pressSequentially(NAV_SEARCH_TERM, { delay: 50 });
        await expect(searchInput).toHaveValue(NAV_SEARCH_TERM, { timeout: 2000 });
      }).toPass({ timeout: 30000 });

      // Two "Sales tax codes" results exist; pick the one under Indirect taxes
      const result = page.locator(SEL.navSearchResult)
        .filter({ hasText: NAV_SEARCH_TERM })
        .filter({ hasText: NAV_SEARCH_PATH })
        .first();
      await expect(result).toBeVisible();
      await result.click();

      await page.waitForURL(new RegExp(`mi=${PAGE_MENU_ITEM}`), { timeout: 60000 });
      await waitForD365Idle(page);
    });

    await stepWithEvidence(page, 'Verify Sales tax codes page and tax code list are displayed', async () => {
      await expect(page).toHaveTitle(new RegExp(PAGE_CAPTION, 'i'));
      await expect(page.locator('span.formCaption', { hasText: PAGE_CAPTION })).toBeVisible();

      const grid = page.locator(SEL.grid);
      await expect(grid).toBeVisible();
      await expect(grid.locator(SEL.taxCodeHeader)).toContainText('Sales tax code');
      await expect(grid.locator(SEL.taxNameHeader)).toContainText('Name');
      await expect(grid.locator(SEL.taxCodeCell).first()).toBeVisible();
    });

    // ─── VERIFY INPUT VAT CODE ──────────────────────────────────────────────────
    await stepWithEvidence(page, `Filter Sales tax code column for "${EXPECTED_TAX_CODE}"`, async () => {
      const grid = page.locator(SEL.grid);
      await grid.locator(SEL.taxCodeHeader).click();

      const filterInput = page.locator(SEL.taxCodeFilter);
      await expect(filterInput).toBeVisible();
      await filterInput.fill(EXPECTED_TAX_CODE);
      await page.locator(SEL.taxCodeApply).click();
      await waitForD365Idle(page);
    });

    await stepWithEvidence(page, `Assert row "${EXPECTED_TAX_CODE}" (${EXPECTED_TAX_NAME}) is visible`, async () => {
      const grid = page.locator(SEL.grid);
      const row  = taxCodeRow(grid, EXPECTED_TAX_CODE);

      await expect(row).toHaveCount(1);
      await expect(row).toBeVisible();
      await expect(row.locator(SEL.taxCodeCell)).toHaveValue(EXPECTED_TAX_CODE);
      await expect(row.locator(SEL.taxNameCell)).toHaveValue(EXPECTED_TAX_NAME);
    });
  });
}
