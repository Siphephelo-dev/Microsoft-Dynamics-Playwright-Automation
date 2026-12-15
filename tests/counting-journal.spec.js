/**
 * Counting Journal — Create, populate lines, and submit via workflow.
 *
 * All selectors verified live against D365 sandbox via Playwright MCP (2026-06-29).
 * Auth is handled by global-setup.js + storageState — credentials are read from .env;
 * no manual login is required.
 *
 * Flow:
 *   1.  Navigate to Counting Journals via direct URL.
 *   2.  New → fill creation dialog (Name, Site, Warehouse) → OK.
 *   3.  Verify journal header shows Status = "Draft".
 *   4.  Create lines → Items → set Max lines / Physical transactions → OK.
 *   5.  Wait for batch to complete; verify expected number of rows in grid.
 *   6.  Populate Quantity for each row from countedQuantities array.
 *   7.  Save.
 *   8.  More → Workflow → Submit → enter comment → Submit.
 *   9.  Verify status = "Submitted".
 */

'use strict';

const { test, expect } = require('../fixtures/frameworkFixtures');
const data = require('../test-data/counting_journal_data.json');

// BASE_URL is set in .env and loaded by playwright.config.js
const BASE_URL = process.env.BASE_URL ?? '';

// ─────────────────────────────────────────────────────────────────────────────

test.describe('Counting Journal', () => {

    test('Create journal, generate lines, enter counts, submit via workflow', async ({ page }) => {

        // ══════════════════════════════════════════════════════════════════
        //  1. Navigate to Counting Journals
        // ══════════════════════════════════════════════════════════════════

        await page.goto(`${BASE_URL}?cmp=${process.env.DEFAULT_COMPANY}&mi=InventJournalTableCount`);
        await page.waitForLoadState('networkidle');

        // ══════════════════════════════════════════════════════════════════
        //  2. Create new journal
        // ══════════════════════════════════════════════════════════════════

        await page.locator('button[name="SystemDefinedNewButton"]').click();

        // Dialog: "Create inventory journal"
        const creationDialog = page.getByRole('dialog', { name: 'Create inventory journal' });
        await creationDialog.waitFor({ state: 'visible', timeout: 30_000 });

        // Name — "Name <value> Click to follow link"; use fill(), not click() (click triggers navigation)
        await creationDialog.getByRole('combobox', { name: /Name.*Click to/ }).fill(data.journalName);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(500);

        // Site and Warehouse — accessible name is just "Site" / "Warehouse" (no "Click to follow link")
        await creationDialog.getByRole('combobox', { name: 'Site', exact: true }).fill(data.site);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(500);

        await creationDialog.getByRole('combobox', { name: 'Warehouse', exact: true }).fill(data.warehouse);
        await page.keyboard.press('Tab');
        await page.waitForTimeout(500);

        // Wait for any blocking overlay before clicking OK
        await page.waitForSelector('#ShellBlockingDiv', { state: 'hidden', timeout: 15_000 }).catch(() => {});
        await creationDialog.getByRole('button', { name: 'OK' }).click();
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(1000);

        // ══════════════════════════════════════════════════════════════════
        //  3. Verify journal header shows Draft
        // ══════════════════════════════════════════════════════════════════

        const statusField = page.getByRole('combobox', { name: 'Workflow approval status' });
        await expect(statusField).toHaveValue('Draft', { timeout: 15_000 });

        // ══════════════════════════════════════════════════════════════════
        //  4. Create lines > Items
        // ══════════════════════════════════════════════════════════════════

        // Helper: wait for the shell overlay to clear and a toolbar button to be
        // enabled before clicking it. The ribbon stays disabled while #ShellBlockingDiv
        // is up (same guard already used for the creation dialog's OK button below);
        // after a page.reload() this can take noticeably longer than the default
        // 30s actionability timeout, which is what was timing out in submitCreateLines.
        const clickWhenEnabled = async (locator, { timeout = 45_000 } = {}) => {
            await page.waitForSelector('#ShellBlockingDiv', { state: 'hidden', timeout }).catch(() => {});
            await expect(locator).toBeEnabled({ timeout });
            await locator.click();
        };

        const createLinesButton = page.getByRole('button', { name: 'Create lines' });
        await clickWhenEnabled(createLinesButton);
        await page.waitForTimeout(400);
        await page.getByRole('menuitem', { name: 'Items' }).click();

        const createLinesDialog = page.getByRole('dialog', { name: 'Create item counting journal' });
        await expect(createLinesDialog).toBeVisible({ timeout: 15_000 });

        // Max. number of lines
        await createLinesDialog.getByRole('textbox', { name: 'Max. number of lines' }).fill(String(data.maxLines));

        // Ensure Physical transactions = Yes
        const physicalSwitch = createLinesDialog.getByRole('switch', { name: 'Physical transactions' });
        if ((await physicalSwitch.getAttribute('aria-checked')) !== 'true') {
            await physicalSwitch.click();
        }

        // OK — triggers an async batch job that creates the lines
        await createLinesDialog.getByRole('button', { name: 'OK' }).click();
        await page.waitForLoadState('networkidle');

        // Helper: dismiss any open notification bars (e.g. SRVRPABOT1 cancellation message)
        const dismissNotifications = async () => {
            for (let n = 0; n < 3; n++) {
                const closeBtn = page.getByRole('button', { name: 'Close' }).first();
                if (await closeBtn.isVisible().catch(() => false)) {
                    await closeBtn.click();
                    await page.waitForTimeout(400);
                } else {
                    break;
                }
            }
        };

        // Helper: open Create lines dialog, fill options, click OK
        const submitCreateLines = async () => {
            await clickWhenEnabled(createLinesButton);
            await page.waitForTimeout(500);
            await page.getByRole('menuitem', { name: 'Items' }).click();
            await expect(createLinesDialog).toBeVisible({ timeout: 15_000 });
            await createLinesDialog.getByRole('textbox', { name: 'Max. number of lines' }).fill(String(data.maxLines));
            const sw = createLinesDialog.getByRole('switch', { name: 'Physical transactions' });
            if ((await sw.getAttribute('aria-checked')) !== 'true') await sw.click();
            await createLinesDialog.getByRole('button', { name: 'OK' }).click();
            await page.waitForLoadState('networkidle');
        };

        // The Create-lines batch job runs asynchronously on the D365 server; the browser DOM
        // does not update until a reload. Poll by reloading every 10 s; if rows never appear
        // after one polling cycle the batch was likely cancelled (SRVRPABOT1 or server error)
        // so dismiss any notifications and resubmit — up to 3 outer attempts total.
        const linesGrid = page.getByRole('grid', { name: 'Inventory journal lines' });
        const dataRows = linesGrid.getByRole('row').filter({
            has: page.getByRole('checkbox', { name: 'Select or unselect row' }),
        });

        let rowCount = 0;
        for (let outer = 0; outer < 3; outer++) {
            // Poll for up to 60 s (6 × 10 s reloads)
            for (let attempt = 0; attempt < 6; attempt++) {
                await page.waitForTimeout(10_000);
                await page.reload();
                await page.waitForLoadState('networkidle');
                await page.waitForTimeout(2_000);
                rowCount = await dataRows.count();
                if (rowCount >= data.maxLines) break;
            }
            if (rowCount >= data.maxLines) break;

            // Create lines generates additional rows on top of whatever already exists
            // in the grid — it doesn't "top up" to maxLines. So resubmitting against a
            // partially-populated grid (0 < rowCount < maxLines) risks overshooting
            // maxLines with duplicate/incorrect lines rather than fixing the shortfall.
            // Only the rowCount === 0 case (batch fully cancelled, nothing created) is
            // safe to retry from scratch.
            if (rowCount > 0) {
                throw new Error(
                    `Create lines produced a partial result (${rowCount}/${data.maxLines} rows) ` +
                    `after polling — refusing to resubmit, since that could create duplicate lines. ` +
                    `Investigate the batch job manually (System administration > Inquiries > Batch jobs) ` +
                    `before rerunning this test.`
                );
            }

            // Rows still absent — batch was cancelled. Dismiss notifications and retry.
            await dismissNotifications();
            await page.waitForTimeout(5_000);
            await submitCreateLines();
        }

        // ══════════════════════════════════════════════════════════════════
        //  5. Verify expected number of rows in the grid
        // ══════════════════════════════════════════════════════════════════
        await expect(dataRows).toHaveCount(data.maxLines, { timeout: 10_000 });

        // ══════════════════════════════════════════════════════════════════
        //  6. Enter counted quantities — one per row
        // ══════════════════════════════════════════════════════════════════

        // Wait for rows to leave the spinning/pending state before typing.
        await dataRows.first().getByRole('textbox', { name: 'Item number' }).waitFor({ state: 'visible', timeout: 30_000 });

        for (let i = 0; i < data.countedQuantities.length; i++) {
            const qtyField = dataRows.nth(i).getByLabel('Quantity');
            await qtyField.click();
            await qtyField.fill(String(data.countedQuantities[i]));
        }

        // ══════════════════════════════════════════════════════════════════
        //  7. Save
        // ══════════════════════════════════════════════════════════════════

        await page.locator('button[name="SystemDefinedSaveButton"]').click();
        await page.waitForLoadState('networkidle');

        // ══════════════════════════════════════════════════════════════════
        //  8. Submit via Workflow
        // ══════════════════════════════════════════════════════════════════

        // Workflow is under the More overflow button in the main toolbar
        await page.getByRole('button', { name: 'More' }).click();
        await page.waitForTimeout(400);
        await page.getByRole('button', { name: 'Workflow' }).click();
        await page.waitForTimeout(500);

        // Review and approve dialog → Submit
        const reviewDialog = page.getByRole('dialog', { name: 'Inventory Counting Journal' });
        await expect(reviewDialog).toBeVisible({ timeout: 10_000 });
        await reviewDialog.getByRole('button', { name: 'Submit' }).click();

        // Submit dialog → fill comment → Submit
        const submitDialog = page.getByRole('dialog', { name: 'Inventory Counting Journal - Submit' });
        await expect(submitDialog).toBeVisible({ timeout: 10_000 });
        await submitDialog.getByRole('textbox', { name: 'Comment' }).fill(data.workflowMessage);
        await submitDialog.getByRole('button', { name: 'Submit' }).click();

        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(2_000);

        // ══════════════════════════════════════════════════════════════════
        //  9. Verify status = Submitted
        // ══════════════════════════════════════════════════════════════════

        await expect(statusField).toHaveValue('Submitted', { timeout: 15_000 });
    });
});
