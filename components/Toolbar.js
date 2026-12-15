/**
 * Toolbar
 *
 * Helpers for D365 action-strip / toolbar buttons.
 */
class Toolbar {

    constructor(page) {
        this.page = page;
    }

    /**
     * Click a toolbar button by its visible label.
     * Waits for visibility and scrolls into view first.
     *
     * @param {string} buttonName
     */
    async clickButton(buttonName) {
        const button = this.page.getByRole('button', { name: buttonName });
        await button.waitFor({ state: 'visible', timeout: 20000 });
        await button.scrollIntoViewIfNeeded();
        await button.click();
    }

    /**
     * Click a menu item that appears after a toolbar button is opened.
     * @param {string} menuItemName
     */
    async clickMenuItem(menuItemName) {
        const item = this.page.getByRole('menuitem', { name: menuItemName });
        await item.waitFor({ state: 'visible', timeout: 15000 });
        await item.click();
    }
}

module.exports = { Toolbar };
