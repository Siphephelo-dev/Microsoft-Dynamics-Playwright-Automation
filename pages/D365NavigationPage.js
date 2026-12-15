const { BasePage } = require('./BasePage');

/**
 * D365NavigationPage
 *
 * Centralises navigation logic for D365 Finance & Operations.
 * All page objects that need to navigate to a module / list page
 * should use this helper instead of duplicating nav steps in tests.
 *
 * Two strategies are offered:
 *   1. directUrl()  — fastest; goes straight to the MI URL.
 *                     Use when you know the menu item ID.
 *   2. menuPath()   — UI-driven; clicks through the nav pane.
 *                     Use for smoke tests or when the MI is unknown.
 */
class D365NavigationPage extends BasePage {

    /**
     * Navigate using a D365 direct URL with company + menu item parameters.
     *
     * @param {string} menuItemId   e.g. 'PurchTableListPage'
     * @param {string} [company]    e.g. '1200' — defaults to BASE_URL company
     */
    async directUrl(menuItemId, company) {
        const base = process.env.BASE_URL;
        const cmp  = company || process.env.DEFAULT_COMPANY || '';
        const url  = cmp
            ? `${base}?cmp=${cmp}&mi=${menuItemId}`
            : `${base}?mi=${menuItemId}`;

        // D365 post-login session validation may still be redirecting when
        // this is first called. Retry once after a short pause so ERR_ABORTED
        // doesn't surface as a test failure.
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                await this.page.goto(url, {
                    waitUntil: 'domcontentloaded',
                    timeout: 60000,
                });
                break;
            } catch (err) {
                if (attempt === 2) throw err;
                await this.page.waitForTimeout(3000);
            }
        }
        await this.waitForLoading({ timeout: 45000 });
    }

    /**
     * Navigate via the left-hand navigation pane by clicking a module
     * and then a link within it.
     *
     * @param {string} moduleName   e.g. 'Accounts payable'
     * @param {string} linkText     e.g. 'All purchase orders'
     */
    async menuPath(moduleName, linkText) {
        const navIcon = this.page.locator("#navPaneModuleID");
        await this.safeClick(navIcon, 'Navigation pane icon');

        const module = this.page.getByRole('treeitem', { name: moduleName });
        await this.safeClick(module, `Module: ${moduleName}`);

        const link = this.page.getByText(linkText, { exact: true });
        await this.safeClick(link, `Link: ${linkText}`);

        await this.waitForLoading({ timeout: 45000 });
    }
}

module.exports = { D365NavigationPage };
