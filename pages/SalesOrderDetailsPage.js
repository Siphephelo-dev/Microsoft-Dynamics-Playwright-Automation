const { BasePage } = require('./BasePage');
const { sel }      = require('../selectors/d365Selectors');
const { Logger }   = require('../utils/Logger');

/**
 * SalesOrderDetailsPage
 *
 * Handles the Sales Order detail view: lines, confirmation, invoicing.
 * All retry/overlay/wait logic is inherited from BasePage.
 */
class SalesOrderDetailsPage extends BasePage {

    constructor(page) {
        super(page);
        // The top-level Lines/Header switch uses tabpanel "Lines".
        // The FastTab inside is group "Sales order lines" — not a tabpanel.
        this.linesTabPanel = page.getByRole('tabpanel', { name: 'Lines' });
    }

    // ─── Lines ─────────────────────────────────────────────────────────

    /**
     * Add a new line to the Sales Order.
     *
     * @param {object}  data
     * @param {string}  [data.item]       Item number
     * @param {number}  [data.quantity]
     * @param {number}  [data.unitPrice]
     * @param {string}  [data.site]
     * @param {string}  [data.warehouse]
     */
    async addLine(data = {}) {
        Logger.step('Adding sales order line');

        // Create a new empty row first — required before filling any field.
        // name="LineStripNew" is the confirmed data-dyn-controlname for this button.
        // Avoid regex /add line/i — it also matches "Add lines" (ButtonLineQuickQuote).
        await this.safeClick(
            this.page.locator('button[name="LineStripNew"]'),
            'Add line button'
        );
        // Short wait for the new row to appear. Do NOT use waitForPageStable() here —
        // it causes D365 to deactivate the new row back to readonly textbox mode.
        await this.page.waitForTimeout(800);

        if (data.item) {
            // Helper: find the first empty, non-readonly item input inside a SO lines gridcell.
            const findEmptyItemId = () => this.page.evaluate(() => {
                const inputs = Array.from(document.querySelectorAll(
                    'input[aria-label="Item number"]:not([readonly])'
                ));
                const inGrid = inputs.filter(el => el.closest('[role="gridcell"]') !== null);
                const empty = inGrid.find(el => el.value === '');
                if (empty) return empty.id;
                return inputs.find(el => el.value === '')?.id ?? null;
            });

            // D365 auto-activates the very first new row (shows it as an editable combobox).
            // For subsequent rows, the new row is created in passive mode — no inputs rendered —
            // and must be clicked to enter edit mode.
            let editableItemId = await findEmptyItemId();

            if (!editableItemId) {
                // The new passive row added by LineStripNew may not yet exist as a DOM element
                // matching SalesLineGrid_*-row-N. Capture what IS in the DOM for diagnostics.
                const allSoRows = await this.page.evaluate(() => {
                    return Array.from(document.querySelectorAll(
                        '[id*="SalesLineGrid_"][id*="-row-"]'
                    )).map(r => {
                        const inp = r.querySelector('input[aria-label="Item number"]');
                        const b   = r.getBoundingClientRect();
                        return {
                            id:          r.id,
                            hasGridcell: !!r.querySelector('[role="gridcell"]'),
                            itemInputId: inp?.id ?? null,
                            itemValue:   inp?.value ?? null,
                            bbox: { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }
                        };
                    });
                });
                require('fs').appendFileSync(
                    require('path').join(__dirname, '..', 'addline-diag.txt'),
                    `[passive-before item="${data.item}"] ${JSON.stringify(allSoRows)}\n`
                );

                // Find the committed row-0 and the new row-1 (if rendered).
                const row0 = allSoRows.find(r => r.id.match(/-row-0$/));
                const row1 = allSoRows.find(r => r.id.match(/-row-1$/));

                if (!row0 && !row1) throw new Error('[addLine] No SalesLineGrid rows found in DOM after LineStripNew.');

                // Diagnostic: ALL elements whose ID contains the grid prefix,
                // so we can find the passive row regardless of its ID suffix.
                const gridPrefix = (row0 ?? row1).id.replace(/-row-\d+$/, '');
                const allGridEls = await this.page.evaluate((pfx) => {
                    return Array.from(document.querySelectorAll(`[id*="${pfx}"]`)).map(el => {
                        const b = el.getBoundingClientRect();
                        return {
                            id:      el.id,
                            tag:     el.tagName,
                            role:    el.getAttribute('role'),
                            dynRole: el.getAttribute('data-dyn-role'),
                            bbox:    { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) }
                        };
                    });
                }, gridPrefix);
                require('fs').appendFileSync(
                    require('path').join(__dirname, '..', 'addline-diag.txt'),
                    `[grid-els item="${data.item}"] prefix=${gridPrefix} ${JSON.stringify(allGridEls)}\n`
                );

                if (row1 && row1.bbox.h > 0) {
                    // row-1 IS in the DOM — click it directly, then ArrowDown is not needed.
                    await this.page.mouse.click(
                        row1.bbox.x + row1.bbox.w / 2,
                        row1.bbox.y + row1.bbox.h / 2
                    );
                } else {
                    // row-1 has NO DOM element (D365 virtual grid renders it lazily).
                    // Coordinate-clicking the empty grid area is ignored by D365.
                    // Instead: click a non-item cell in row-0, press Escape to exit edit
                    // mode, then press ArrowDown — D365 navigates to row-1 and renders it.
                    const safeX = row0.bbox.x + row0.bbox.w * 0.75; // price/site columns — not item
                    const safeY = row0.bbox.y + row0.bbox.h / 2;
                    require('fs').appendFileSync(
                        require('path').join(__dirname, '..', 'addline-diag.txt'),
                        `[passive-nav item="${data.item}"] clicking row-0 at (${Math.round(safeX)},${Math.round(safeY)}) then Escape+ArrowDown\n`
                    );
                    await this.page.mouse.click(safeX, safeY);
                    await this.page.waitForTimeout(300);
                    await this.page.keyboard.press('Escape'); // close any dropdown, exit edit mode
                    await this.page.waitForTimeout(200);
                    await this.page.keyboard.press('ArrowDown'); // navigate to row-1
                }

                // Wait up to 8 s for ANY empty item input — including readonly.
                // A readonly empty input means row-1 activated but cell is not yet in edit mode;
                // clicking it specifically removes readonly and enters cell-edit mode.
                const anyEmptyInputId = await this.page.waitForFunction(
                    () => Array.from(document.querySelectorAll('input[aria-label="Item number"]'))
                            .find(i => i.value === '')?.id ?? null,
                    { timeout: 8000 }
                ).then(h => h.jsonValue()).catch(() => null);

                require('fs').appendFileSync(
                    require('path').join(__dirname, '..', 'addline-diag.txt'),
                    `[passive-found item="${data.item}"] anyEmptyInputId=${anyEmptyInputId}\n`
                );

                if (anyEmptyInputId) {
                    // Click the empty input to promote it from readonly → editable cell-edit mode.
                    await this.page.locator(`#${anyEmptyInputId}`).click({ force: true });
                    await this.page.waitForTimeout(400);
                }

                editableItemId = await findEmptyItemId();
            }

            if (!editableItemId) {
                throw new Error('[addLine] No empty editable Item number field found. ' +
                    'D365 passive row activation failed.');
            }

            const editableItem = this.page.locator(`#${editableItemId}`);
            // Click the item input to ensure D365 enters cell-edit mode before filling.
            // Clicking the row body (above) selects the row but the item cell still needs
            // an explicit click to accept keyboard input and trigger the lookup dropdown.
            await editableItem.click();
            await this.page.waitForTimeout(200);
            await editableItem.fill(data.item);
            await editableItem.press('Enter');
            await this.waitForPageStable();

            // D365 shows either an inline lookup dropdown or a full "Lookup form" dialog.
            const selectBtn = this.page.getByRole('button', { name: 'Select', exact: true }).first();
            if (await selectBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
                await this.safeClick(selectBtn, 'Item lookup Select button');
                await this.waitForPageStable();
            }
        }
        if (data.quantity !== undefined) {
            // Quantity is a plain numeric input, not a combobox — name= is most reliable.
            // SalesLine_SalesQty is the confirmed data-dyn-controlname for SO line quantity.
            const qtyField = this.page.locator('input[name="SalesLine_SalesQty"]').last();
            const qtyVisible = await qtyField.isVisible({ timeout: 8000 }).catch(() => false);
            const qty = qtyVisible
                ? qtyField
                : this.page.locator('input[aria-label="Quantity"]').last();
            await qty.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await qty.click();
            await qty.fill(data.quantity.toString());
            await qty.press('Tab');
            await this.waitForPageStable();
        }
        if (data.unitPrice !== undefined) {
            // Unit price is also a plain input on the SO line grid.
            const priceField = this.page.locator('input[name="SalesLine_SalesPrice"]').last();
            const priceVisible = await priceField.isVisible({ timeout: 5000 }).catch(() => false);
            const price = priceVisible
                ? priceField
                : this.page.locator('input[aria-label="Unit price"]').last();
            await price.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await price.click();
            await price.fill(data.unitPrice.toString());
            await price.press('Tab');
            await this.waitForPageStable();
        }
        if (data.site) {
            await this.fillCombobox('Site', data.site);
        }
        if (data.warehouse) {
            await this.fillCombobox('Warehouse', data.warehouse);
        }

        await this.waitForPageStable();
        Logger.success('Line added');
    }

    // ─── List page: find and open an SO ───────────────────────────────

    /**
     * On the All Sales Orders list page, search for the given SO number
     * and open it.
     * @param {string} soNumber  e.g. 'SO-000123'
     */
    async openSalesOrder(soNumber) {
        Logger.step(`Opening sales order: ${soNumber}`);

        const quickFilter = this.page
            .locator("input[aria-label='Quick Filter'], input[aria-label='Filter by Sales order']")
            .first();

        if (await quickFilter.isVisible({ timeout: 5000 }).catch(() => false)) {
            await quickFilter.fill(soNumber);
            await this.page.keyboard.press('Enter');
            await this.waitForPageStable();
        }

        const link = this.page.locator(`a:text-is("${soNumber}")`).first();
        await link.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.safeClick(link, `SO row: ${soNumber}`);
        await this.waitForPageStable();

        Logger.success(`Opened SO: ${soNumber}`);
    }

    // ─── Toolbar actions ───────────────────────────────────────────────

    async save() {
        await this.safeClick(
            this.page.getByRole('button', { name: 'Save' }),
            'Save button'
        );
        await this.waitForPageStable();
    }

    /**
     * Full "Confirm sales order" flow (Sell tab > Generate > Confirm):
     *   1. Click Sell tab
     *   2. Click "Confirm sales order" button
     *   3. Click OK on the Confirm sales order dialog
     *   4. Click OK on the communication (print/post) window
     */
    async confirmSalesOrder() {
        Logger.step('Confirming sales order');

        // 1. Expand the Sell tab so the Confirm button is visible
        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.sellTab),
            'Sell tab'
        );
        await this.waitForPageStable();

        // 2. Click Confirm sales order (try name= first, fall back to aria-label)
        const confirmBtn = this.page
            .locator(`${sel.ar.salesOrderToolbar.confirmSOButton}, ${sel.ar.salesOrderToolbar.confirmButton}`)
            .first();
        await this.safeClick(confirmBtn, 'Confirm sales order button');
        await this.waitForPageStable();

        // 3. Confirm sales order dialog — click OK (verifies order info and posts)
        await this.safeClick(
            this.page.locator(sel.dialogs.okButton),
            'Confirm SO dialog OK'
        );
        await this.waitForPageStable();

        // 4. Communication / print window — click OK if it appears
        const commOk = this.page.locator(sel.dialogs.okButton);
        if (await commOk.isVisible({ timeout: 8000 }).catch(() => false)) {
            await commOk.click();
            await this.waitForPageStable();
        }

        Logger.success('Sales order confirmed');
    }

    /**
     * Post the sales order invoice.
     * Clicks Invoice > Post and waits for completion.
     */
    async postInvoice() {
        Logger.step('Posting invoice');

        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.invoiceButton),
            'Invoice button'
        );
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.common.okButton),
            'Post invoice OK button'
        );
        await this.waitForPageStable();

        Logger.success('Invoice posted');
    }

    /**
     * Submit the sales order through workflow.
     */
    async submitWorkflow(comment = '') {
        Logger.step('Submitting to workflow');

        await this.safeClick(
            this.page.locator(sel.workflow.workflowButton),
            'Workflow button'
        );
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.workflow.submitButton),
            'Workflow Submit button'
        );
        await this.waitForPageStable();

        if (comment) {
            await this.fill(
                this.page.locator(sel.workflow.commentField),
                comment
            );
        }

        await this.safeClick(
            this.page.locator(sel.common.submitButton),
            'Submit dialog OK button'
        );
        await this.waitForPageStable();

        Logger.success('Submitted to workflow');
    }

    // ─── Line inventory actions ────────────────────────────────────────

    /**
     * Click the Inventory button on the SO line action strip to open its flyout.
     * Selects the line by index first so the strip is visible.
     *
     * Primary:  button[name="LineStripInvent"]  — follows LineStrip* pattern
     *           confirmed for Add line (LineStripNew), Equipment (LineStripEquipment)
     * Fallback: button[name="InventLine"] | button[aria-label="Inventory"]
     *
     * @param {number} [lineIndex=0]
     */
    async openInventoryForLine(lineIndex = 0) {
        Logger.step(`Opening Inventory menu for line ${lineIndex}`);
        await this.waitForBlockingOverlay();

        // Select the grid row so the line action strip appears.
        // Try both tr.grid-row (modern grid) and tr[data-row-index] (older grid).
        const rows = this.linesTabPanel
            .locator('tr.grid-row, tr[data-row-index]')
            .first()
            .locator('xpath=..')  // parent tbody
            .locator('tr');

        // Simpler approach: just grab all grid rows in the lines panel
        const gridRows = this.linesTabPanel.locator('tr').filter({ has: this.page.locator('td') });
        const rowCount = await gridRows.count().catch(() => 0);
        if (rowCount > 0) {
            await gridRows.nth(lineIndex).click().catch(() => {});
            await this.page.waitForTimeout(600);
        }

        // Confirmed name= from live DOM inspection.
        const invBtn = this.page.locator("button[name='ButtonLineInventory']");

        await invBtn.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.safeClick(invBtn, 'Inventory button (line strip)');
        await this.waitForPageStable();
    }

    /**
     * After calling openInventoryForLine(), click Reservation (Maintain group).
     * ⚠ button name 'Reservation' unconfirmed.
     */
    async openReservation() {
        await this.safeClick(
            this.page.locator(sel.ar.salesOrderLine.reservationButton),
            'Reservation menu item'
        );
        await this.waitForPageStable();
    }

    /**
     * Open Item availability via the direct lines toolbar button.
     * Confirmed name= XAP_ItemSearchDirectAccess — no Inventory flyout needed.
     * Presses Escape first to close any open flyout (e.g. if openInventoryForLine was called).
     *
     * Re-selects the grid row first: this button is line-scoped, and returning from a
     * subform (e.g. Reservation → goBack) can intermittently drop the grid's row
     * selection, leaving the button absent rather than just slow to appear — retries
     * and AI healing can't fix that since the precondition never gets satisfied.
     *
     * @param {number} [lineIndex=0]
     */
    async openItemAvailability(lineIndex = 0) {
        const gridRows = this.linesTabPanel.locator('tr').filter({ has: this.page.locator('td') });
        const rowCount = await gridRows.count().catch(() => 0);
        if (rowCount > 0) {
            await gridRows.nth(lineIndex).click().catch(() => {});
            await this.page.waitForTimeout(600);
        }

        await this.page.keyboard.press('Escape');
        await this.page.waitForTimeout(300);
        await this.safeClick(
            this.page.locator("button[name='XAP_ItemSearchDirectAccess']"),
            'Item availability button'
        );
        await this.waitForPageStable();
    }

    /** Close any open dialog / side form using the standard Close button. */
    async closeDialog() {
        await this.safeClick(
            this.page.locator("button[aria-label='Close']").first(),
            'Close dialog'
        );
        await this.waitForPageStable();
    }

    /**
     * Read the "Reserved physical" value from the Reservation form.
     * ⚠ aria-label unconfirmed — paste the reservation form HTML to verify.
     * @returns {Promise<string>}
     */
    async getReservedQuantity() {
        const field = this.page
            .locator(sel.ar.reservation.reservedPhysicalField)
            .first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        return await field.inputValue();
    }

    // ─── Marketing program ─────────────────────────────────────────────

    /**
     * Apply a marketing program via Sell tab > Trade agreements >
     * "Apply marketing program" button.
     *
     * ⚠ button name 'ApplyMarketingProgram' unconfirmed — paste Sell tab HTML.
     *
     * @param {string} programName  Text visible in the program grid row
     */
    async applyMarketingProgram(programName) {
        Logger.step(`Applying marketing program: ${programName}`);

        // Expand Sell tab
        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.sellTab),
            'Sell tab'
        );
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.applyMarketingProgramBtn),
            'Apply marketing program button'
        );
        await this.waitForPageStable();

        // Select the program row in the dialog
        const programRow = this.page
            .locator(sel.ar.marketingProgram.programRow(programName))
            .first();
        await programRow.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.safeClick(programRow, `Marketing program: ${programName}`);
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.marketingProgram.okButton),
            'Marketing program dialog OK'
        );
        await this.waitForPageStable();

        Logger.success(`Marketing program applied: ${programName}`);
    }

    // ─── Line detail reads ─────────────────────────────────────────────

    /**
     * Read the unit price of a SO line.
     * @param {number} [lineIndex=0]
     * @returns {Promise<string>}
     */
    async getLineUnitPrice(lineIndex = 0) {
        const fields = this.page.locator(sel.ar.salesOrderLine.unitPriceField);
        return await fields.nth(lineIndex).inputValue();
    }

    /**
     * Read the net amount of a SO line.
     * @param {number} [lineIndex=0]
     * @returns {Promise<string>}
     */
    async getLineNetAmount(lineIndex = 0) {
        const fields = this.page.locator(sel.ar.salesOrderLine.netAmountField);
        return await fields.nth(lineIndex).inputValue();
    }

    /**
     * Read the line discount % of a SO line.
     * @param {number} [lineIndex=0]
     * @returns {Promise<string>}
     */
    async getLineDiscountPct(lineIndex = 0) {
        const fields = this.page.locator(sel.ar.salesOrderLine.discountPctField);
        return await fields.nth(lineIndex).inputValue();
    }

    /**
     * Open Line details > Price and discount sub-tab for the selected line.
     * ⚠ tab aria-label unconfirmed — paste the Line details HTML to verify.
     */
    async openLineDetailsPriceDiscountTab() {
        await this.safeClick(
            this.page.locator(sel.ar.salesOrderLine.priceDiscountTab),
            'Line details > Price and discount tab'
        );
        await this.waitForPageStable();
    }

    /**
     * Read the Marketing program field from the Price and discount tab.
     * ⚠ field name unconfirmed.
     * @returns {Promise<string>}
     */
    async getMarketingProgramOnLine() {
        const field = this.page.locator(sel.ar.salesOrderLine.marketingProgramField).first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        return await field.inputValue();
    }

    // ─── Price tracking ────────────────────────────────────────────────

    /**
     * Open Price tracking from the Sell tab action pane.
     */
    async openPriceTracking() {
        Logger.step('Opening Price tracking');

        const sellTab = this.page
            .locator(sel.ar.salesOrderToolbar.sellTab)
            .filter({ visible: true })
            .first();
        await this.safeClick(sellTab, 'Sell tab (for price tracking)');
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.priceTrackingButton),
            'Price tracking button'
        );
        await this.waitForPageStable();
    }

    // ─── Backorder review ──────────────────────────────────────────────

    /**
     * Open Backorder review via Sales order tab > XAP_BackorderReview2 button.
     * The action pane has two sets of tab buttons (list page + detail form).
     * Filter to visible only to avoid strict-mode violation.
     */
    async openBackorderReview() {
        Logger.step('Opening Backorder review');

        // Both the list page and SO detail form render "Sales order" tabs.
        // Only the detail form tab is visible — filter prevents strict-mode failure.
        const salesOrderTab = this.page
            .locator(sel.ar.salesOrderToolbar.salesOrderTab)
            .filter({ visible: true })
            .first();
        await this.safeClick(salesOrderTab, 'Sales order tab');
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.backorderReviewButton),
            'Backorder review button'
        );
        await this.waitForPageStable();
    }

    /**
     * Read individual fields from the Backorder review form.
     * ⚠ All field names are unconfirmed — paste the form HTML to verify.
     * @returns {Promise<{profile:string, shipIn:string, shipOut:string, orderReasonName:string}>}
     */
    async getBackorderReviewFields() {
        const read = async (sel) => {
            const f = this.page.locator(sel).first();
            return await f.inputValue().catch(() => '');
        };
        return {
            profile:         await read(sel.ar.backorderReview.profileField),
            shipIn:          await read(sel.ar.backorderReview.shipInField),
            shipOut:         await read(sel.ar.backorderReview.shipOutField),
            orderReasonName: await read(sel.ar.backorderReview.orderReasonNameField),
        };
    }

    /**
     * In the Backorder review form, click Backorder → Approve → Yes.
     * Confirmation button confirmed as Yes (not OK) from recording.
     */
    async approveBackorder() {
        Logger.step('Approving backorder');

        await this.safeClick(
            this.page.locator(sel.ar.backorderReview.backorderButton),
            'Backorder button'
        );
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.backorderReview.approveButton),
            'Approve button'
        );
        await this.waitForPageStable();

        // D365 shows a Yes/No confirmation — confirmed Yes from recording
        const yesBtn = this.page.getByRole('button', { name: 'Yes' });
        if (await yesBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
            await yesBtn.click();
            await this.waitForPageStable();
        }

        Logger.success('Backorder approved');
    }

    /**
     * Open Price tracking from the Lines action strip.
     * The button (name="XAP_PriceTracking") lives inside the lines toolbar overflow menu.
     * The overflow container div must be clicked first to reveal it.
     */
    async openPriceTrackingFromLines() {
        Logger.step('Opening Price tracking from Lines overflow');

        // Click the overflow "..." div to expose the hidden overflow items.
        // The div has id matching *_LinesActionPaneStrip_overflow and class "More-symbol".
        const overflowDiv = this.page.locator('[id$="_LinesActionPaneStrip_overflow"]').first();
        if (await overflowDiv.isVisible({ timeout: 3000 }).catch(() => false)) {
            await overflowDiv.click();
            await this.page.waitForTimeout(400);
        }

        await this.safeClick(
            this.page.locator("button[name='XAP_PriceTracking']"),
            'Price tracking button'
        );
        await this.waitForPageStable();
    }

    /**
     * Navigate back to the previous D365 form using the system Back button.
     * Multiple Back buttons exist (list page + detail form stacked).
     * Use the last visible one — it belongs to the currently active form.
     */
    async goBack() {
        const backBtn = this.page
            .locator('button[name="SystemDefinedCloseButton"]')
            .filter({ visible: true })
            .last();
        await this.safeClick(backBtn, 'Back button');
        await this.waitForPageStable();
    }

    // ─── Pick and pack ─────────────────────────────────────────────────

    /**
     * Click Pick and pack tab > Express picking journal.
     * Confirmed name= XAP_ExpressPickingJournal from live DOM inspection.
     */
    async openExpressPickingJournal() {
        Logger.step('Opening Express picking journal');

        const pickAndPackTab = this.page
            .locator(sel.ar.salesOrderToolbar.pickAndPackTab)
            .filter({ visible: true })
            .first();
        await this.safeClick(pickAndPackTab, 'Pick and pack tab');
        await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ar.salesOrderToolbar.expressPickingJournalBtn),
            'Express picking journal button'
        );
        await this.waitForPageStable();

        Logger.success('Express picking journal opened');
    }

    // ─── Notifications ─────────────────────────────────────────────────

    /**
     * Scans the D365 message bar for an "Automatic purchase creation" notification
     * and returns the generated PO number (e.g. "PNA017501").
     *
     * Returns null if no such notification appears within `timeout` ms.
     *
     * @param {number} [timeout=15000]
     * @returns {Promise<string|null>}
     */
    async captureAutoPONumber(timeout = 15000) {
        Logger.step('Scanning message bar for auto-created PO number');
        const poNumber = await this.page.waitForFunction(
            () => {
                // D365 renders message bar entries as: span.messageBar-message
                for (const msg of document.querySelectorAll('span.messageBar-message')) {
                    const match = msg.textContent?.match(/Purchase order[:\s]+([A-Z]{1,4}\d+)/i);
                    if (match) return match[1];
                }
                return null;
            },
            { timeout }
        ).then(h => h.jsonValue()).catch(() => null);

        if (poNumber) Logger.success(`Auto PO created: ${poNumber}`);
        else Logger.warn('No auto PO notification found in message bar');
        return poNumber;
    }

    // ─── Read values ───────────────────────────────────────────────────

    /** Returns the Sales Order number from the header field. */
    async getSalesOrderNumber() {
        const field = this.page.locator("input[name='SalesTable_SalesId']");
        await field.waitFor({ state: 'visible' });
        return await field.inputValue();
    }

    /** Returns the current order status (e.g. "Open order"). */
    async getOrderStatus() {
        const field = this.page.locator(sel.common.statusField);
        await field.waitFor({ state: 'visible' });
        return await field.inputValue();
    }

    /**
     * Returns the Document status field value from the SO header
     * (e.g. "None", "Confirmation", "Picking list", "Packing slip", "Invoice").
     */
    async getDocumentStatus() {
        const field = this.page.locator(sel.ar.salesOrderToolbar.documentStatusField);
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        return await field.inputValue();
    }
}

module.exports = { SalesOrderDetailsPage };
