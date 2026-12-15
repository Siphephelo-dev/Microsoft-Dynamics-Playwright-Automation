/**
 * waits.js
 *
 * Low-level wait helpers used by BasePage.
 * Keeping these here (rather than inline) means they can be unit-tested
 * independently and reused outside the page-object hierarchy.
 */

/**
 * Wait for all D365 loading spinners to disappear.
 * Non-fatal: if no spinner exists the function returns immediately.
 *
 * @param {import('@playwright/test').Page} page
 */
async function waitForSpinner(page) {
    const spinner = page.locator("//*[contains(@class,'loading')]");
    if (await spinner.count() > 0) {
        await spinner.first().waitFor({ state: 'hidden', timeout: 30000 });
    }
}

/**
 * Convenience: pause for 1 second.
 * Prefer waitForSpinner or page.waitForLoadState over this where possible.
 *
 * @param {import('@playwright/test').Page} page
 */
async function shortWait(page) {
    await page.waitForTimeout(1000);
}

module.exports = { waitForSpinner, shortWait };
