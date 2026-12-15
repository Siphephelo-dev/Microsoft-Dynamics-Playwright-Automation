/**
 * Grid
 *
 * Helpers for interacting with D365 data grids.
 * Prefers ARIA roles over XPath text-contains for reliability
 * across D365 version updates.
 */
class Grid {

    constructor(page) {
        this.page = page;
    }

    /**
     * Click a grid row that contains the given text.
     * @param {string|RegExp} rowText
     */
    async clickRow(rowText) {
        const row = this.page.getByRole('row', { name: rowText });
        await row.scrollIntoViewIfNeeded();
        await row.click();
    }

    /**
     * Open the Grid options menu for a specific row.
     * @param {string|RegExp} rowText
     */
    async openGridOptions(rowText) {
        const row    = this.page.getByRole('row', { name: rowText });
        const button = row.getByRole('button', { name: 'Grid options' });
        await button.click();
    }

    /**
     * Wait for the grid to finish loading (spinner gone, rows visible).
     */
    async waitForGridReady() {
        // D365 grids use a generic loading class; wait for it to disappear
        const spinner = this.page.locator("//*[contains(@class,'loading')]");
        if (await spinner.count() > 0) {
            await spinner.first().waitFor({ state: 'hidden', timeout: 30000 });
        }
    }
}

module.exports = { Grid };
