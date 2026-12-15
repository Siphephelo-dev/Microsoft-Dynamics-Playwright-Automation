const { BasePage }      = require('./BasePage');
const { poSelectors }   = require('../selectors/purchaseOrderSelectors');
const { sel }           = require('../selectors/d365Selectors');
const { Logger }        = require('../utils/Logger');

/**
 * PurchaseOrderDetailsPage
 *
 * Handles the PO detail view (Lines, Equipment, Serial numbers).
 * All wait/retry/overlay logic lives in BasePage — this class
 * contains only PO-specific business steps.
 */
class PurchaseOrderDetailsPage extends BasePage {

    constructor(page) {
        super(page);

        this.linesTabPanel = page.getByRole('tabpanel', { name: 'Lines' });
    }

    // ─── Public actions ────────────────────────────────────────────────

    /**
     * Open the "Ordering configuration" panel and set the config code.
     *
     * @param {string} configCode
     */
    async configureOrdering(configCode) {
        Logger.info('Configuring ordering settings');

        await this._clickRibbonTab('Purchase order');

        await this.safeClick(
            this.page.locator(sel.ap.purchTable.purchOrderAdd.orderingConfig),
            'Ordering configuration button'
        );
        await this.waitForPageStable();

        const combo = this.page.getByRole('combobox', { name: 'Configuration code' });
        await this.fill(combo, configCode);
        await combo.press('Enter');
        await this.waitForPageStable();

        console.log('✓ Ordering configured');
    }

    /**
     * Full grid-column configuration workflow:
     *   1. Add "Fleet / batch" column  → set value to "NEW"
     *   2. Open Equipment overflow menu → Create Equipment → OK
     *   3. Add "Equipment number" column
     *   4. Add "Serial number" via PO line menu → fill random serial
     *   5. Add "Serial number" column
     */

    async addFleetBatchColumn() {

    await this.insertGridColumn(
        'Fleet / batch',
        /Fleet.*batch/,
        'Fleet / batch'
    );

    await this.waitForPageStable();

    Logger.info('Setting Fleet / batch = NEW');

    await this.fillCombobox(
        'Fleet / batch',
        'NEW'
    );

    await this.waitForPageStable();
   }

   async createEquipment() {

    Logger.info('Creating Equipment');

    await this.linesTabPanel.waitFor({
        state: 'visible',
        timeout: this.ELEMENT_VISIBILITY_TIMEOUT
    });

    await this.waitForBlockingOverlay();

    await this.safeClick(
        this.page.locator(poSelectors.moreButton),
        'Lines overflow (More) button'
    );

    await this.page.waitForTimeout(2000);

    await this.waitForPageStable();

    await this.safeClick(
        this.page.locator(poSelectors.equipmentButton),
        'Equipment button'
    );

    await this.waitForPageStable();

    await this.safeClick(
        this.page.locator(poSelectors.createEquipmentMenuItem),
        'Create Equipment menu item'
    );

    await this.waitForPageStable();

    await this.safeClick(
        this.page.getByRole('button', {
            name: 'OK'
        }),
        'Equipment OK button'
    );

    await this.waitForPageStable();
    }

    async addEquipmentNumberColumn() {

    await this.insertGridColumn(
        'Equipment number',
        /Equipment.*number/,
        'Equipment number'
    );

    await this.waitForPageStable();
   }

   async createSerialNumber(serialNumber = null) {

    // Ensure the Lines tab panel is active before the action strip renders
    await this.linesTabPanel.waitFor({
        state: 'visible',
        timeout: this.ELEMENT_VISIBILITY_TIMEOUT
    });
    await this.waitForBlockingOverlay();

    // Move mouse to the toolbar area before clicking so the cursor is NOT
    // over the "Item number" grid column. If the cursor hovers that column,
    // D365 shows a field-description tooltip that overlays the dropdown and
    // blocks "Serial number update" from being clicked.
    const lineBtn = this.page.locator(sel.ap.purchaseOrderLine.purchaseOrderLineButton);
    await lineBtn.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
    const btnBox = await lineBtn.boundingBox();
    if (btnBox) {
        // Move to just above the button (toolbar strip) — safely away from the grid
        await this.page.mouse.move(btnBox.x + btnBox.width / 2, btnBox.y - 30);
        await this.page.waitForTimeout(300);
    }

    await this.safeClick(lineBtn, 'Purchase order line button');

    // After the dropdown opens, move mouse slightly upward to dismiss
    // any residual field tooltip without closing the dropdown
    if (btnBox) {
        await this.page.mouse.move(btnBox.x + btnBox.width / 2, btnBox.y - 50);
        await this.page.waitForTimeout(500);
    }

    await this.safeClick(
        this.page.getByRole('menuitem', {
            name: 'Serial number update'
        }),
        'Serial number menu item'
    );

    await this.waitForPageStable();
    const generatedSerial =
        serialNumber ||
        `RSD${Math.floor(
            10000 + Math.random() * 90000
        )}`;

    Logger.info(
        `Creating Serial Number: ${generatedSerial}`
    );

    await this.waitForBlockingOverlay();

    const serialCombo =
        this.page.getByRole(
            'combobox',
            { name: /^Serial number/ }
        );

    await serialCombo.waitFor({
        state: 'visible',
        timeout: this.ELEMENT_VISIBILITY_TIMEOUT
    });

    await serialCombo.fill(
        generatedSerial
    );

    await this.safeClick(
        this.page.getByRole('button', {
            name: 'OK'
        }),
        'Serial Number OK button'
    );

    await this.waitForPageStable();

    return generatedSerial;
   }

   async addSerialNumberColumn() {

    await this.insertGridColumn(
        'Serial number',
        /Serial.*number/,
        'Serial number'
    );

    await this.waitForPageStable();
  }

    async addLine(data = {}) {

    if (data.item) {

        await this.fillCombobox(
            'Item number',
            data.item
        );
    }

    if (data.quantity !== undefined) {

        await this.fillCombobox(
            'Quantity',
            data.quantity.toString()
        );
    }

    if (data.unitPrice !== undefined) {

        await this.fillCombobox(
            'Unit price',
            data.unitPrice.toString()
        );
    }

    await this.waitForPageStable();
    }

    async confirm() {

    await this.safeClick(
        this.page.getByRole(
            'button',
            { name: 'Confirm' }
        ),
        'Confirm button'
    );

    await this.waitForPageStable();
   }

   async refresh() {

    await this.safeClick(
        this.page.getByRole(
            'button',
            { name: 'Refresh' }
        ),
        'Refresh button'
    );

    await this.waitForPageStable();
   }

   async addGridColumn() {

    Logger.info(
        'Starting Grid Configuration'
    );

    await this.addFleetBatchColumn();

    await this.createEquipment();

    await this.addEquipmentNumberColumn();

    await this.createSerialNumber();

    await this.addSerialNumberColumn();

    Logger.info(
        'Grid Configuration Complete'
    );
   }


    async save() {

    await this.safeClick(
        this.page.getByRole('button', {
            name: 'Save'
        }),
        'Save button'
    );

    await this.waitForPageStable();
    }

    async getPoNumber() {

        const poNumberField = this.page.locator("[name='PurchTable_PurchId']");
        await poNumberField.waitFor({ state: 'visible' });
        return await poNumberField.inputValue();
    }

    // ─── Equipment number ──────────────────────────────────────────────

    /**
     * Read the equipment number from the grid after the Equipment number
     * column has been inserted via addEquipmentNumberColumn().
     */
    async getEquipmentNumber() {
        const field = this.page.locator("input[aria-label='Equipment number']").first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        return await field.inputValue();
    }

    // ─── Equipment builder ─────────────────────────────────────────────

    /**
     * Click Purchase order tab > Equipment group > Equipment builder.
     * Call this AFTER the PO is created and expandAllFastTabs() has run.
     */
    async openEquipmentBuilder() {
        Logger.step('Opening Equipment builder');
        await this._clickRibbonTab('Purchase order');
        await this.safeClick(
            this.page.locator(sel.ap.purchTable.purchOrderEquipment.equipmentBuilder),
            'Equipment builder button'
        );
        await this.waitForPageStable();
        Logger.success('Equipment builder opened');
    }

    // ─── Unit price ────────────────────────────────────────────────────

    /**
     * Read the Unit price from the first PO line.
     * After closing the Equipment builder the consist dealer net price
     * is automatically populated in this field.
     */
    async getUnitPrice() {
        const field = this.page.locator(sel.ap.purchaseOrderLine.unitPriceField).first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        return await field.inputValue();
    }

    // ─── PO confirmation ───────────────────────────────────────────────

    /**
     * Confirm the purchase order via Purchase tab > Actions > Confirm.
     * Changes PO status from Open order → Confirmed.
     */
    async confirmPurchaseOrder() {
        Logger.step('Confirming purchase order');

        await this._clickRibbonTab('Purchase');

        await this.safeClick(
            this.page.locator(sel.ap.purchTable.purchaseActions.confirm),
            'Confirm PO button'
        );
        await this.waitForPageStable();

        Logger.success('Purchase order confirmed');
    }

    // ─── Financial dimensions ──────────────────────────────────────────

    /**
     * Switch to Header view and set financial dimensions on the header.
     * Handles expanding the Financial dimensions FastTab if collapsed.
     *
     * @param {object} dims
     * @param {string} [dims.costCenter]
     * @param {string} [dims.division]
     */
    async setHeaderFinancialDimensions({ costCenter, division, equipment } = {}) {
        Logger.step('Setting header financial dimensions');

        await this.waitForPageStable();
        await this.waitForBlockingOverlay();

        await this.safeClick(
            this.page.getByRole('button', { name: 'Header' })
                .or(this.page.getByRole('tab', { name: 'Header' }))
                .first(),
            'Header view button'
        );
        await this.waitForPageStable();
        await this.expandAllFastTabs();
        // expandFastTab is a no-op if already expanded — never collapses.
        await this.expandFastTab('Financial dimensions');

        if (costCenter) {
            const ccField = this.page.locator(sel.dimensions.header.costCentreField);
            await ccField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(ccField, costCenter);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();
        }
        if (equipment) {
            const eqField = this.page.locator(sel.dimensions.header.equipmentField);
            await eqField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(eqField, equipment);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();
        }
        if (division) {
            const divField = this.page.locator(sel.dimensions.header.divisionField);
            await divField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(divField, division);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();

        }

        

        // Immediately navigate to Lines after header dimensions are filled
        await this.safeClick(
            this.page.getByRole('button', { name: 'Lines' })
                .or(this.page.getByRole('tab', { name: 'Lines' }))
                .first(),
            'Lines view button (after header dimensions)'
        );
        await this.waitForPageStable();
        await this.page.getByRole('button', { name: 'OK' }).click();
        await this.page.getByLabel('Import purchase order lines').getByRole('button', { name: 'Cancel' }).click();

        await this.page.getByRole('button', { name: 'Refresh' }).click();


        Logger.success('Header financial dimensions set');
    }

    /**
     * Switch to Line details > Financial dimensions tab and set dimensions
     * on the currently selected PO line.
     *
     * @param {object} dims
     * @param {string} [dims.costCenter]
     * @param {string} [dims.division]
     */
    async setLineFinancialDimensions({ costCenter, division, equipment } = {}) {
        Logger.step('Setting line financial dimensions');

        // Already on Lines view (setHeaderFinancialDimensions navigated here),
        // but click Lines again to ensure we are in the correct view.
        await this.safeClick(
            this.page.getByRole('button', { name: 'Lines' })
                .or(this.page.getByRole('tab', { name: 'Lines' }))
                .first(),
            'Lines view button'
        );
        await this.waitForPageStable();
        await this.page.getByLabel('Import purchase order lines').getByRole('button', { name: 'Cancel' }).click();
        await this.expandAllFastTabs();

        // expandAllFastTabs() has already opened "Line details" — use expandFastTab
        // (no-op if already expanded) so we never accidentally toggle it shut.
        await this.expandFastTab('Line details');

        // "Financial dimensions" is a sub-tab inside the Line details FastTab.
        await this.safeClick(
            this.page.getByRole('tab', { name: 'Financial dimensions' }).first(),
            'Financial dimensions sub-tab (line)'
        );
        await this.waitForPageStable();

        if (costCenter) {
            const ccField = this.page.locator(sel.dimensions.line.costCentreField);
            await ccField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(ccField, costCenter);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();
        }
        if (equipment) {
            const eqField = this.page.locator(sel.dimensions.line.equipmentField);
            await eqField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(eqField, equipment);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();
        }
        if (division) {
            const divField = this.page.locator(sel.dimensions.line.divisionField);
            await divField.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
            await this.fill(divField, division);
            await this.page.keyboard.press('Tab');
            await this.waitForPageStable();
        }


        Logger.success('Line financial dimensions set');
    }

    // ─── Product receipt ───────────────────────────────────────────────

    /**
     * Post a product receipt: Receive > Product receipt > enter number + date > OK.
     * Changes PO status to Received.
     *
     * @param {object} data
     * @param {string} [data.receiptNumber]  Packing slip / receipt number
     * @param {string} [data.date]           Receipt date (MM/DD/YYYY)
     */
    async postProductReceipt({ receiptNumber, date } = {}) {
        Logger.step('Posting product receipt');

        // Return to Lines view so the Receive toolbar button is active
        await this.safeClick(
            this.page.getByRole('button', { name: 'Lines' })
                .or(this.page.getByRole('tab', { name: 'Lines' }))
                .first(),
            'Lines tab'
        );

        await this.waitForPageStable();

        await this._clickRibbonTab('Receive');

        await this.safeClick(
            this.page.locator(sel.ap.purchTable.receiveTab.receiveProcess.productReceipt),
            'Product receipt button'
        );
        await this.waitForPageStable();

        if (receiptNumber) {
            await this.fill(
                this.page.locator(sel.ap.productReceipt.receiptNumberField),
                receiptNumber
            );
        }
        if (date) {
            await this.fill(
                this.page.locator(sel.ap.productReceipt.dateField),
                date
            );
        }

        await this.safeClick(
            this.page.locator(sel.common.okButton),
            'Product receipt OK button'
        );
        await this.waitForPageStable();

        Logger.success('Product receipt posted');
    }

    // ─── Vendor invoice ────────────────────────────────────────────────

    /**
     * Open the vendor invoice form: Invoice tab > Invoice menu item.
     */
    async openVendorInvoice() {
        Logger.step('Opening vendor invoice');

        await this._clickRibbonTab('Invoice');

        await this.safeClick(
            this.page.locator(sel.ap.purchTable.invoiceTab.invoiceProcess.invoice),
            'Invoice button'
        );
        await this.waitForPageStable();

        Logger.success('Vendor invoice opened');
    }

    /** Click "Update match status" on the vendor invoice form. */
    async updateMatchStatus() {
        Logger.step('Updating match status');

        await this.safeClick(
            this.page.locator(sel.ap.vendorInvoice.updateMatchStatus),
            'Update match status button'
        );
        await this.waitForPageStable();

        Logger.success('Match status updated');
    }

    /**
     * Fill invoice header fields.
     *
     * @param {object} data
     * @param {string} [data.number]       Invoice number
     * @param {string} [data.description]  Invoice description
     * @param {string} [data.date]         Invoice date (MM/DD/YYYY)
     */
    async fillInvoiceDetails({ number, description, date } = {}) {
        Logger.step('Filling invoice details');

        if (number) {
            await this.fill(
                this.page.locator(sel.ap.vendorInvoice.invoiceNumberField),
                number
            );
        }
        if (description) {
            await this.fill(
                this.page.locator(sel.ap.vendorInvoice.descriptionField),
                description
            );
        }
        if (date) {
            const dateField = this.page.locator(sel.ap.vendorInvoice.invoiceDateField).first();
            let dateVal = '';
            for (let attempt = 0; attempt < 3; attempt++) {
                await this.fill(dateField, date);
                await this.page.keyboard.press('Tab');
                await this.waitForPageStable();
                dateVal = await dateField.inputValue().catch(() => '');
                if (dateVal) break;
                await this.page.waitForTimeout(1000);
            }
            if (!dateVal) {
                throw new Error(`[Invoice] Date field did not retain value after fill — check selector or field state`);
            }
            Logger.info(`Invoice date set to: ${dateVal}`);
        }

        await this.waitForPageStable();
        Logger.success('Invoice details filled');
    }

    /**
     * Post the vendor invoice directly (bypass workflow).
     */
    async submitInvoiceWorkflow() {
        Logger.step('Posting vendor invoice');

        // ── Workflow submission commented out — posting directly instead ──
        // await this.safeClick(
        //     this.page.locator(sel.workflow.workflowButton),
        //     'Workflow button'
        // );
        // await this.waitForPageStable();
        // await this.safeClick(
        //     this.page.locator(sel.workflow.submitButton),
        //     'Workflow Submit button'
        // );
        // await this.waitForPageStable();
        // await this.safeClick(
        //     this.page.locator(sel.common.submitButton),
        //     'Submit dialog confirm button'
        // );
        // await this.waitForPageStable();

        await this.safeClick(
            this.page.locator(sel.ap.vendorInvoice.postButton),
            'Post invoice button'
        );
        await this.waitForPageStable();

        Logger.success('Vendor invoice posted');
    }

    // ─── Private helpers ───────────────────────────────────────────────

    /**
     * Click a named tab in the action pane ribbon.
     *
     * D365 ribbon tabs are button.appBarTab-header elements (not role="tab").
     * The label lives in span.appBarTab-headerLabel; :text-is() does exact
     * matching so 'Purchase' never accidentally matches 'Purchase order'.
     *
     * @param {string} tabName  Exact label of the ribbon tab, e.g. 'Purchase order'
     */
    async _clickRibbonTab(tabName) {
        // Ribbon tabs are button.appBarTab-header elements — NOT role="tab".
        // :text-is() ensures "Purchase" does not match "Purchase order".
        await this.safeClick(
            this.page.locator(sel.ap.purchTable.ribbonTab.byLabel(tabName)),
            `${tabName} ribbon tab`
        );
        await this.waitForPageStable();
    }

}


module.exports = { PurchaseOrderDetailsPage };
