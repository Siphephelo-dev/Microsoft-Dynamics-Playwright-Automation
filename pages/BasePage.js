const { waitForSpinner }    = require('../utils/waits');
const { heal }              = require('./AIHealingLocator');
const { D365_CONTROL_MAP }  = require('../utils/d365ControlMap');

/**
 * BasePage — foundation for all D365 page objects.
 *
 * Provides D365-specific primitives used by every page:
 *   - Blocking overlay guard  (#ShellBlockingDiv)
 *   - Safe click with retry + backoff
 *   - Safe combobox fill
 *   - Dropdown option selection
 *   - Stable-wait replacing the unreliable networkidle
 *
 * Override the TIMING constants in a subclass constructor if one
 * business area has slower page transitions than another.
 */
class BasePage {

    // ─── Tunable timing constants ──────────────────────────────────────
    static BLOCKING_OVERLAY_TIMEOUT  = 15000;
    static ELEMENT_VISIBILITY_TIMEOUT = 25000;
    static STABILIZATION_DELAY       = 1500;
    static MAX_RETRIES                = 3;
    // ───────────────────────────────────────────────────────────────────

    constructor(page) {
        this.page = page;

        // Allow subclasses to override per-instance if needed
        this.BLOCKING_OVERLAY_TIMEOUT   = BasePage.BLOCKING_OVERLAY_TIMEOUT;
        this.ELEMENT_VISIBILITY_TIMEOUT = BasePage.ELEMENT_VISIBILITY_TIMEOUT;
        this.STABILIZATION_DELAY        = BasePage.STABILIZATION_DELAY;
        this.MAX_RETRIES                = BasePage.MAX_RETRIES;
    }

    // ─── D365 overlay guard ────────────────────────────────────────────

    /**
     * Wait for the D365 ShellBlockingDiv to disappear.
     * Called automatically before every click in safeClick().
     */
    async waitForBlockingOverlay() {
        try {
            await this.page.locator('#ShellBlockingDiv').waitFor({
                state: 'hidden',
                timeout: this.BLOCKING_OVERLAY_TIMEOUT
            });
        } catch {
            // Overlay absent or already hidden — safe to continue
        }
    }

    // ─── Stable-wait (replaces unreliable networkidle) ────────────────

    /**
     * Hybrid page-stability check.
     * Combines a fast DOM-content load with a short stabilisation delay.
     * More reliable than networkidle for SPAs with background polling.
     */
    async waitForPageStable() {
        try {
            await this.page.waitForLoadState('domcontentloaded', { timeout: 5000 });
        } catch {
            // Timeout here is non-fatal; page may already be stable
        }
        await this.page.waitForTimeout(this.STABILIZATION_DELAY);
        await waitForSpinner(this.page);
    }

    /**
     * Wait for the full loading lifecycle including spinners.
     * Accepts an optional { selector, timeout } to also wait for a
     * specific element to become visible.
     */
    async waitForLoading({ selector, timeout = 30000 } = {}) {
        await this.page.waitForLoadState('domcontentloaded', { timeout: 10000 }).catch(() => {});
        if (selector) {
            await this.page.locator(selector).waitFor({ state: 'visible', timeout });
        }
        await waitForSpinner(this.page);
    }

    // ─── Safe interactions ─────────────────────────────────────────────

    /**
     * Click with overlay guard + retry + exponential backoff.
     *
     * @param {import('@playwright/test').Locator} locator
     * @param {string} description  Human-readable name shown in error messages
     */
    async safeClick(locator, description = 'element') {
        let lastError;
        for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
            try {
                await locator.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
                await this.waitForBlockingOverlay();
                await locator.scrollIntoViewIfNeeded();
                await locator.click();
                return;
            } catch (err) {
                lastError = err;
                if (attempt < this.MAX_RETRIES) {
                    await this.page.waitForTimeout(500 * attempt);
                }
            }
        }

        // Primary locator exhausted — ask Claude for an alternative selector
        console.warn(`[AI-Heal] Primary locator failed for "${description}" — requesting self-heal…`);
        try {
            const selector = await heal(this.page, description);
            if (selector) {
                const healed = this.page.locator(selector);
                await healed.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
                await this.waitForBlockingOverlay();
                await healed.scrollIntoViewIfNeeded();
                await healed.click();
                return;
            }
        } catch (healErr) {
            console.error(`[AI-Heal] Self-healing also failed for "${description}": ${healErr.message}`);
        }

        throw new Error(`safeClick failed on "${description}" after ${this.MAX_RETRIES} attempts + AI healing: ${lastError.message}`);
    }

    /**
     * Resolves a locator, falling back to an AI-healed selector if the primary isn't visible.
     * Use this when you want explicit healing control outside of safeClick.
     *
     * @param {import('@playwright/test').Locator} primaryLocator
     * @param {string} description  Human-readable name used in the healing prompt
     * @returns {Promise<import('@playwright/test').Locator>}
     */
    async safeLocator(primaryLocator, description) {
        const isVisible = await primaryLocator.isVisible().catch(() => false);
        if (isVisible) return primaryLocator;

        console.warn(`[AI-Heal] "${description}" not visible — requesting self-heal…`);
        const selector = await heal(this.page, description);
        if (!selector) throw new Error(`[AI-Heal] Could not heal locator for "${description}"`);

        const healed = this.page.locator(selector);
        const healedVisible = await healed.isVisible().catch(() => false);
        if (!healedVisible) throw new Error(`[AI-Heal] Healed selector "${selector}" also not visible for "${description}"`);

        return healed;
    }

    /**
     * Fill a text input with an optional wait for visibility.
     *
     * @param {import('@playwright/test').Locator} locator
     * @param {string} value
     */
    async fill(locator, value) {
        await locator.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await locator.fill(value);
    }

    /**
     * Safely fill a D365 combobox (lookup / typeahead input).
     * Clicks first to open the dropdown, then fills after a short pause
     * to avoid the "not accepting input" race condition.
     *
     * @param {string} comboboxAriaLabel  The aria-label of the combobox
     * @param {string} searchValue
     */
    async fillCombobox(comboboxAriaLabel, searchValue) {
        const combo = this.page.getByRole('combobox', { name: comboboxAriaLabel });
        await combo.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.waitForBlockingOverlay();
        await combo.click();
        await this.page.waitForTimeout(500);
        await combo.fill(searchValue);
        await this.page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
        await this.page.waitForTimeout(500);
    }

    /**
     * Select a visible option from an open D365 dropdown.
     *
     * @param {string|RegExp} optionPattern  Text or regex to match the option
     */
    async selectDropdownOption(optionPattern) {
        const option = this.page.getByRole('option', { name: optionPattern });
        await option.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await option.click();
        await this.waitForPageStable();
    }

    /**
     * Select a grid row's checkbox via keyboard Space press.
     * Using keyboard avoids the "intercepts pointer events" overlay issue.
     *
     * @param {string|RegExp} rowPattern  Row text to identify the row
     */
    async selectRowCheckbox(rowPattern) {
        const row = this.page.getByRole('row', { name: rowPattern });
        const checkbox = row.getByLabel('Select');
        await checkbox.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await checkbox.focus();
        await this.page.keyboard.press('Space');
        await this.page.waitForTimeout(500);
    }

    /**
     * Insert a column into the currently focused D365 grid.
     * Encapsulates the full Grid options → Insert columns → Filter → Select → Update flow.
     *
     * @param {string}        columnFieldName  Exact D365 field name (used for Filter)
     * @param {string|RegExp} rowPattern       Regex / text to identify the row in the picker
     * @param {string}        [label]          Optional label for logging (defaults to columnFieldName)
     */
    async insertGridColumn(columnFieldName, rowPattern, label = columnFieldName) {
        console.log(`→ Inserting column: ${label}`);
        await this.waitForBlockingOverlay();

        await this.safeClick(
            this.page.getByRole('button', { name: 'Grid options' }),
            'Grid options button'
        );
        await this.waitForPageStable();

        await this.safeClick(
            this.page.getByRole('menuitem', { name: 'Insert columns...' }),
            'Insert columns menu item'
        );
        await this.waitForPageStable();

        await this.fillCombobox('Filter', columnFieldName);
        await this.selectDropdownOption(new RegExp(`Field: "${columnFieldName.replace(/\//g, '\\/')}"`, 'i'));

        await this.selectRowCheckbox(rowPattern);

        await this.safeClick(
            this.page.getByRole('button', { name: 'Update', exact: true }),
            'Update button'
        );
        await this.waitForPageStable();

        console.log(`✓ Column inserted: ${label}`);
    }

    // ─── D365 FastTab helpers ──────────────────────────────────────────

    /**
     * Expand all collapsed FastTab sections on the current D365 form.
     *
     * D365 FastTabs are <button class="section-page-caption"> elements.
     * aria-expanded="false" means the section is currently collapsed.
     * Clicks each collapsed tab in sequence and waits for the page to
     * settle, so fields inside each tab are available for interaction.
     *
     * Call this after navigating to any detail form that has FastTabs.
     */
    async expandAllFastTabs() {
        await this.waitForBlockingOverlay();
        await this.waitForPageStable();

        // Selector confirmed from live HTML:
        //   <button class="section-page-caption ..." aria-expanded="false" aria-label="Financial dimensions">
        // Only buttons with aria-expanded="false" are collapsed collapsible FastTabs.
        // Buttons with no aria-expanded attribute (non-collapsible headers) are intentionally excluded.
        let expandedCount = 0;
        for (let attempt = 0; attempt < 20; attempt++) {
            // Re-query every iteration so DOM mutations after each click don't produce stale refs.
            const collapsed = this.page.locator('button.section-page-caption[aria-expanded="false"]').first();

            if (!await collapsed.isVisible().catch(() => false)) break;

            const label = await collapsed.getAttribute('aria-label').catch(() => `section ${attempt + 1}`);
            console.log(`[FastTabs] Expanding: ${label}`);
            await collapsed.scrollIntoViewIfNeeded();
            await collapsed.click();
            await this.page.waitForTimeout(600);
            expandedCount++;
        }

        console.log(`[FastTabs] ${expandedCount} section(s) expanded`);
        await this.waitForPageStable();
    }

    /**
     * Expand a single FastTab by its label text.
     * No-op if the tab is already expanded.
     *
     * @param {string} label  Exact visible label of the FastTab, e.g. 'Address'
     */
    async expandFastTab(label) {
        const tab = this.page.locator('button.section-page-caption', { hasText: label });
        await tab.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        const expanded = await tab.getAttribute('aria-expanded');
        if (expanded === 'true') return;
        console.log(`[FastTabs] Expanding: ${label}`);
        await tab.click();
        await this.waitForPageStable();
    }

    // ─── MCP recording bridge ──────────────────────────────────────────
    //
    // These three methods let you drop MCP-recorded ARIA labels directly
    // into page object methods without strict-mode violations.
    //
    // Resolution order for every call:
    //   1. d365ControlMap entry → uses stable name= selector (no strict mode risk)
    //   2. No map entry         → falls back to getByRole().first() + logs a warning
    //                             so you know exactly which entry to add to the map
    //
    // Conversion pattern (MCP → framework):
    //   BEFORE: await page.getByRole('button', { name: 'New' }).click();
    //   AFTER:  await this.d365Click('New');
    //
    //   BEFORE: await page.getByRole('combobox', { name: 'Quantity' }).fill('10');
    //   AFTER:  await this.d365Fill('Quantity', '10');

    /**
     * Click a D365 control by its ARIA label.
     * Resolves via d365ControlMap first; falls back to getByRole().first().
     *
     * @param {string} label   Visible label / ARIA name as recorded by MCP
     * @param {string} [role]  ARIA role to use for the fallback (default: 'button')
     */
    async d365Click(label, role = 'button') {
        const entry = D365_CONTROL_MAP[label];

        if (entry) {
            const primary = this.page.locator(entry.selector).first();
            if (await primary.isVisible({ timeout: 5000 }).catch(() => false)) {
                return await this.safeClick(primary, label);
            }
        } else {
            console.warn(`[D365Map] Missing mapping for button: "${label}" — add it to utils/d365ControlMap.js`);
        }

        // Fallback: ARIA role + .first() prevents strict mode failure
        const ariaLoc = this.page.getByRole(role, { name: label }).first();
        return await this.safeClick(ariaLoc, label);
    }

    /**
     * Fill a D365 field by its ARIA label.
     * Resolves via d365ControlMap first; falls back to fillCombobox().
     * For lookup/typeahead fields (isLookup: true in the map), automatically
     * presses Enter and clicks the Select button if a dropdown appears.
     *
     * @param {string} label  Visible label / ARIA name as recorded by MCP
     * @param {string} value  Value to type into the field
     */
    async d365Fill(label, value) {
        const entry = D365_CONTROL_MAP[label];

        if (entry) {
            // Comma-separated selectors (e.g. creation dialog + edit form variants)
            // — use .first() to pick whichever variant is currently visible
            const field = this.page.locator(entry.selector).last();
            if (await field.isVisible({ timeout: 8000 }).catch(() => false)) {
                await field.click();
                await this.page.waitForTimeout(300);
                await field.fill(value);

                if (entry.isLookup) {
                    await field.press('Enter');
                    await this.waitForPageStable();
                    // Handle inline dropdown or Lookup form dialog — both show a "Select" button
                    const selectBtn = this.page
                        .getByRole('button', { name: 'Select', exact: true })
                        .first();
                    if (await selectBtn.isVisible({ timeout: 6000 }).catch(() => false)) {
                        await this.safeClick(selectBtn, `${label} — Select`);
                        await this.waitForPageStable();
                    }
                }
                return;
            }
        } else {
            console.warn(`[D365Map] Missing mapping for field: "${label}" — add it to utils/d365ControlMap.js`);
        }

        // Fallback: existing fillCombobox (ARIA-based) — will fail strict mode
        // only if D365 renders multiple comboboxes with the same label
        await this.fillCombobox(label, value);
    }

    /**
     * Return a Playwright locator for a D365 control by its ARIA label.
     * Use this when you need the locator itself (e.g. for assertions).
     * Resolves via d365ControlMap first; falls back to getByRole().first().
     *
     * @param {string} label  Visible label / ARIA name as recorded by MCP
     * @param {string} [role] ARIA role for the fallback (default: 'combobox')
     * @returns {import('@playwright/test').Locator}
     */
    d365Locate(label, role = 'combobox') {
        const entry = D365_CONTROL_MAP[label];

        if (entry) {
            return this.page.locator(entry.selector).first();
        }

        console.warn(`[D365Map] Missing mapping for: "${label}" (${role}) — add it to utils/d365ControlMap.js`);
        return this.page.getByRole(role, { name: label }).first();
    }

    // ─── D365 validation-error guard ───────────────────────────────────

    /**
     * Check for D365's generic "Some of the information that you entered is not
     * valid" modal, which appears on top of the current form when a Save/OK click
     * is rejected by a business-rule or required-field check (e.g. an Order reason
     * past its cut-off time). Left undetected, the caller proceeds as if the action
     * succeeded and the real failure only surfaces many steps later as a confusing
     * "button never became visible" timeout on an unrelated control — because the
     * form that button lives on was never actually reached.
     *
     * Call this immediately after any OK/Save click whose failure mode is a modal
     * rather than an exception. Throws with the specific detail message (usually a
     * notification banner behind the modal) when present; no-ops otherwise.
     *
     * @param {string} [context]  Short description of the action being confirmed, for the error message.
     */
    async assertNoValidationError(context = '') {
        const errorDialog = this.page.getByText('Some of the information that you entered is not valid', { exact: false });
        const isVisible = await errorDialog.isVisible().catch(() => false);
        if (!isVisible) return;

        // The specific reason is usually a notification banner rendered behind the modal.
        const banner = this.page.locator('[role="alert"], .notificationBar, .infologMessage').first();
        const detail = await banner.textContent({ timeout: 2000 }).catch(() => null);

        throw new Error(
            `D365 validation error${context ? ` (${context})` : ''}: "Some of the information that you entered is not valid."` +
            (detail ? ` Detail: ${detail.trim()}` : ' (no detail banner found — check the screenshot/trace for the specific field.)')
        );
    }

    // ─── Screenshot helper ─────────────────────────────────────────────

    /**
     * Capture a screenshot to the given path (default: error-state.png).
     * Swallows errors so it never causes a secondary failure.
     */
    async captureError(path = 'error-state.png') {
        await this.page.screenshot({ path }).catch(() => {});
    }
}

module.exports = { BasePage };
