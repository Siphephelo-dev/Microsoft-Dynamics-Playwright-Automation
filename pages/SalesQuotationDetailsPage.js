'use strict';

const { BasePage } = require('./BasePage');
const { sel }      = require('../selectors/d365Selectors');

/**
 * SalesQuotationDetailsPage
 *
 * Handles the Sales Quotation list page (searching/opening a quotation) and
 * the quotation detail form (line checkboxes, Follow up > Confirm, reason code
 * dialog, infolog SO number capture).
 */
class SalesQuotationDetailsPage extends BasePage {

    constructor(page) {
        super(page);
    }

    // ── List page ──────────────────────────────────────────────────────

    /**
     * On the All Quotations list page, filter by quotation ID and open it.
     * @param {string} quotationId  e.g. 'Q-000123'
     */
    async openQuotation(quotationId) {
        console.log(`[Quotation] Opening quotation: ${quotationId}`);

        // D365 list pages have a Quick Filter input — try aria-label variants
        const quickFilter = this.page
            .locator("input[aria-label='Quick Filter'], input[aria-label='Filter by Quotation']")
            .first();

        if (await quickFilter.isVisible({ timeout: 5000 }).catch(() => false)) {
            await quickFilter.fill(quotationId);
            await this.page.keyboard.press('Enter');
            await this.waitForPageStable();
        }

        // Click the quotation ID link/cell in the grid
        const row = this.page.locator(`a:text-is("${quotationId}")`).first();
        await row.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.safeClick(row, `Quotation row: ${quotationId}`);
        await this.waitForPageStable();

        console.log(`[Quotation] Opened: ${quotationId}`);
    }

    // ── Lines grid ─────────────────────────────────────────────────────

    /**
     * In the quotation lines grid, select the "Convert to sales order"
     * checkbox for every line that is not already checked.
     *
     * ⚠ Selector uses name='SalesQuotationLine_CreateSalesOrder' — paste the
     *   checkbox cell HTML if this times out so the name can be corrected.
     */
    async checkConvertToSalesOrderAllLines() {
        console.log('[Quotation] Checking "Convert to sales order" for all lines');
        await this.waitForBlockingOverlay();

        const checkboxes = this.page.locator(sel.sales.quotation.convertToSOCheckbox);
        const count = await checkboxes.count();

        if (count === 0) {
            throw new Error(
                '[Quotation] No "Convert to sales order" checkboxes found. ' +
                'Paste the checkbox cell HTML to confirm the selector.'
            );
        }

        for (let i = 0; i < count; i++) {
            const cb = checkboxes.nth(i);
            const checked = await cb.isChecked().catch(() => false);
            if (!checked) {
                await cb.scrollIntoViewIfNeeded();
                await cb.click();
                await this.page.waitForTimeout(300);
            }
        }

        console.log(`[Quotation] ${count} line(s) marked for conversion`);
    }

    // ── Follow up tab ──────────────────────────────────────────────────

    /** Click the Follow up action pane tab to expand its flyout. */
    async clickFollowUpTab() {
        await this.safeClick(
            this.page.locator(sel.sales.quotation.followUpTab),
            'Follow up tab'
        );
        await this.waitForPageStable();
    }

    /**
     * Click the Confirm button inside the Follow up tab flyout.
     * Must call clickFollowUpTab() first so the flyout is open.
     */
    async clickFollowUpConfirm() {
        await this.safeClick(
            this.page.locator(sel.sales.quotation.followUpConfirmButton),
            'Follow up > Confirm'
        );
        await this.waitForPageStable();
    }

    // ── Reason code dialog ─────────────────────────────────────────────

    /**
     * In the reason code dialog, select a reason code and click OK.
     *
     * ⚠ Reason code field uses name='ReasonTableRef_ReasonCode' — unconfirmed.
     *   Paste the dialog HTML if it times out.
     *
     * @param {string} reasonCode  e.g. '01' or 'Price'
     */
    async submitReasonCodeDialog(reasonCode) {
        console.log(`[Quotation] Selecting reason code: ${reasonCode}`);
        await this.waitForBlockingOverlay();

        const reasonField = this.page.locator(sel.sales.quotation.reasonCodeField);
        await reasonField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await reasonField.fill(reasonCode);
        await this.page.keyboard.press('Tab');
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.dialogs.okButton),
            'Reason code dialog OK'
        );
        await this.waitForPageStable();
    }

    // ── Infolog ────────────────────────────────────────────────────────

    /**
     * After quotation confirmation, D365 shows an infolog message containing
     * the newly created sales order number. This method reads that text and
     * extracts the first token that looks like a D365 order number.
     *
     * Returns null if no number can be found — caller should fall back to
     * manual navigation (All Sales Orders list).
     *
     * @returns {Promise<string|null>}
     */
    async extractSalesOrderFromInfolog() {
        try {
            // Wait for the message bar to appear after posting
            const msgText = this.page
                .locator(sel.ap.purchTable.messageBar.messageText)
                .first();
            await msgText.waitFor({ state: 'visible', timeout: 15000 });
            const text = await msgText.textContent() || '';
            console.log(`[Quotation] Infolog text: ${text.trim()}`);

            // Match common D365 SO number formats: SO-000001, S-00001, S00001234, etc.
            // Adjust the regex if your company uses a different number sequence format.
            const match = text.match(/\b(?:SO|S)[A-Z0-9-]{3,20}\b/i);
            return match ? match[0].trim() : null;
        } catch {
            console.warn('[Quotation] Could not read infolog — SO number unknown');
            return null;
        }
    }

    /** Close the infolog message bar (if visible). */
    async closeInfolog() {
        const closeBtn = this.page
            .locator(sel.ap.purchTable.messageBar.closeButton)
            .first();
        if (await closeBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await closeBtn.click().catch(() => {});
            await this.waitForPageStable();
        }
    }

    // ── Composite ──────────────────────────────────────────────────────

    /**
     * Full quotation confirmation flow:
     *   1. Click Follow up tab
     *   2. Click Confirm
     *   3. Enter reason code and click OK
     *   4. Capture SO number from infolog
     *   5. Close infolog
     *
     * @param {string} reasonCode
     * @returns {Promise<string|null>}  Newly created SO number, or null if not captured
     */
    async confirmQuotation(reasonCode) {
        await this.clickFollowUpTab();
        await this.clickFollowUpConfirm();
        await this.submitReasonCodeDialog(reasonCode);

        const soNumber = await this.extractSalesOrderFromInfolog();
        console.log(`[Quotation] Created SO: ${soNumber || '(not captured — check infolog manually)'}`);
        await this.closeInfolog();
        return soNumber;
    }
}

module.exports = { SalesQuotationDetailsPage };
