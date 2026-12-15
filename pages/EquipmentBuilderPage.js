'use strict';

const { BasePage } = require('./BasePage');
const { sel }      = require('../selectors/d365Selectors');

/**
 * EquipmentBuilderPage
 *
 * Handles the Equipment builder form that opens from:
 *   Purchase order tab > Equipment group > Equipment builder
 *
 * The builder shows two panels:
 *   • Consist panel — tree view of the equipment structure (PO → EQC lines → components)
 *   • Price list panel — available reference numbers that can be added as components
 *
 * Workflow per manual test steps 8–13:
 *   1. buildConsist()       — fill any consist-level fields (model, type, etc.)
 *   2. selectEqcLine()      — highlight the EQC line below the PO number
 *   3. selectFromPriceList()— check the reference number(s) in the price list panel
 *   4. clickAddLine()       — add the selected references to the EQC line
 *   5. close()              — close the Equipment builder window
 *   6. clickOk()            — click OK to commit the consist data to the PO line
 *
 * ⚠ SELECTOR STATUS
 *   All selectors in sel.ap.purchTable.equipmentBuilder are unconfirmed — they are based on
 *   common D365 field-name conventions. Run the test with --headed, observe the
 *   form, paste the relevant HTML here and the selectors will be corrected.
 */
class EquipmentBuilderPage extends BasePage {

    constructor(page) {
        super(page);
    }

    // ── Consist panel ──────────────────────────────────────────────────

    /**
     * Wait for the Equipment builder to finish loading.
     * Called automatically at the start of each action.
     */
    async waitForBuilderReady() {
        await this.waitForBlockingOverlay();
        await this.waitForPageStable();
    }

    /**
     * Fill any consist-level header fields in the Equipment builder.
     * Extend this method with specific fields once the form HTML is known.
     *
     * @param {object} config
     * @param {string} [config.model]   Equipment model / type code
     */
    async buildConsist({ model } = {}) {
        console.log('[EquipmentBuilder] Building consist');
        await this.waitForBuilderReady();

        if (model) {
            // ⚠ aria-label and name of the model field are unconfirmed.
            //   Paste the model input HTML to confirm the selector.
            const modelField = this.page
                .locator("input[aria-label='Model'], input[aria-label='Equipment model']")
                .first();
            if (await modelField.isVisible({ timeout: 3000 }).catch(() => false)) {
                await modelField.fill(model);
                await this.page.keyboard.press('Tab');
                await this.waitForPageStable();
                console.log(`[EquipmentBuilder] Model set: ${model}`);
            } else {
                console.warn('[EquipmentBuilder] Model field not found — skipping');
            }
        }
    }

    /**
     * Select (highlight) the EQC line that sits directly below the PO number
     * in the consist tree. This is the line into which reference numbers will
     * be added via "Add line".
     *
     * ⚠ The row selector targets the first non-selected grid row. If the consist
     *   has multiple EQC lines, pass lineIndex (0-based) to pick the right one.
     *
     * @param {number} [lineIndex=0]  0-based index of the EQC row to select
     */
    async selectEqcLine(lineIndex = 0) {
        console.log(`[EquipmentBuilder] Selecting EQC line (index ${lineIndex})`);
        await this.waitForBuilderReady();

        // Try a labelled grid first; fall back to any visible grid row
        const consistGrid = this.page.locator(sel.ap.purchTable.equipmentBuilder.consistGrid);
        const gridExists  = await consistGrid.isVisible({ timeout: 3000 }).catch(() => false);

        const rows = gridExists
            ? consistGrid.locator('tr.grid-row')
            : this.page.locator('tr.grid-row');

        const target = rows.nth(lineIndex);
        await target.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.safeClick(target, `EQC line (index ${lineIndex})`);
        await this.waitForPageStable();
    }

    // ── Price list panel ───────────────────────────────────────────────

    /**
     * In the price list panel, select the checkboxes for the given reference
     * number(s). Pass an array of strings; each string is matched against the
     * reference number cell text.
     *
     * ⚠ The price list grid structure is unconfirmed. If the reference rows are
     *   plain links/buttons rather than checkbox rows, update this method after
     *   inspecting the live HTML.
     *
     * @param {string[]} referenceNumbers  e.g. ['REF-001', 'REF-002']
     */
    async selectFromPriceList(referenceNumbers = []) {
        console.log(`[EquipmentBuilder] Selecting reference(s): ${referenceNumbers.join(', ')}`);
        await this.waitForBuilderReady();

        for (const ref of referenceNumbers) {
            // Find the row that contains this reference number text
            const refRow = this.page
                .locator(`tr:has-text("${ref}")`)
                .first();

            await refRow.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });

            // Try clicking the checkbox within the row; if no checkbox, click the row itself
            const checkbox = refRow.locator(sel.ap.purchTable.equipmentBuilder.priceListCheckbox);
            if (await checkbox.isVisible({ timeout: 2000 }).catch(() => false)) {
                const checked = await checkbox.isChecked().catch(() => false);
                if (!checked) await checkbox.click();
            } else {
                await this.safeClick(refRow, `Price list row: ${ref}`);
            }

            await this.page.waitForTimeout(300);
        }
    }

    // ── Actions ────────────────────────────────────────────────────────

    /**
     * Click "Add line" to copy the selected price list reference(s) into the
     * highlighted EQC line.
     *
     * ⚠ button name 'AddLine' is unconfirmed — paste the button HTML to verify.
     */
    async clickAddLine() {
        console.log('[EquipmentBuilder] Clicking Add line');
        await this.safeClick(
            this.page.locator(sel.ap.purchTable.equipmentBuilder.addLineButton),
            'Add line button'
        );
        await this.waitForPageStable();
    }

    /**
     * Close the Equipment builder window (X / Close button).
     * Returns focus to the purchase order form.
     */
    async close() {
        console.log('[EquipmentBuilder] Closing builder');
        await this.safeClick(
            this.page.locator(sel.ap.purchTable.equipmentBuilder.closeButton),
            'Equipment builder Close button'
        );
        await this.waitForPageStable();
    }

    /**
     * Click OK to commit the consist data to the purchase order line.
     * Called after closing the builder, on any commit dialog that appears.
     */
    async clickOk() {
        const okBtn = this.page.locator(sel.ap.purchTable.equipmentBuilder.okButton);
        if (await okBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await this.safeClick(okBtn, 'Equipment builder OK button');
            await this.waitForPageStable();
        }
    }

    // ── Composite ──────────────────────────────────────────────────────

    /**
     * Full Equipment builder workflow (steps 8–13 of the manual test):
     *   1. Build consist header (model/type fields)
     *   2. Select the EQC line below the PO number
     *   3. Select reference number(s) from the price list
     *   4. Click Add line
     *   5. Close the builder
     *   6. Click OK to commit
     *
     * @param {object}   config
     * @param {string}   [config.model]              Equipment model code
     * @param {number}   [config.eqcLineIndex=0]     Which EQC line to highlight (0-based)
     * @param {string[]} [config.referenceNumbers=[]] Reference numbers to add from price list
     */
    async configureConsist({ model, eqcLineIndex = 0, referenceNumbers = [] } = {}) {
        await this.buildConsist({ model });
        await this.selectEqcLine(eqcLineIndex);
        await this.selectFromPriceList(referenceNumbers);
        await this.clickAddLine();
        await this.close();
        await this.clickOk();

        console.log('[EquipmentBuilder] Consist configuration complete');
    }
}

module.exports = { EquipmentBuilderPage };
