/**
 * Lookup
 *
 * Handles D365 lookup (typeahead) fields.
 * Accepts either a CSS/XPath selector string or a plain aria-label string.
 */
class Lookup {

    constructor(page) {
        this.page = page;
    }

    /**
     * Fill a lookup field and press Tab to trigger the D365 lookup resolution.
     *
     * @param {string} selectorOrLabel  CSS selector, XPath, or an aria-label string
     * @param {string} value
     */
    async selectLookup(selectorOrLabel, value) {
        const field = this._resolveField(selectorOrLabel);

        await field.waitFor({ state: 'visible', timeout: 30000 });
        await field.fill(value);
        await this.page.keyboard.press('Tab');
        // Brief pause for the lookup resolution to settle
        await this.page.waitForTimeout(500);
    }

    // ─── Private ───────────────────────────────────────────────────────

    /**
     * Resolve a field locator.
     * If the string looks like a selector (contains [ or /) treat it as one.
     * Otherwise find the first non-readonly input with the matching aria-label.
     */
    _resolveField(selectorOrLabel) {
        if (selectorOrLabel.includes('[') || selectorOrLabel.includes('/')) {
            return this.page.locator(selectorOrLabel);
        }

        // aria-label match — return the first editable instance
        return this.page
            .locator(`input[aria-label="${selectorOrLabel}"]:not([readonly])`)
            .first();
    }
}

module.exports = { Lookup };
