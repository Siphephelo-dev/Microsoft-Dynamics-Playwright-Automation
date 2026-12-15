const { BasePage } = require('./BasePage');
const { Lookup }   = require('../components/Lookup');
const { sel }      = require('../selectors/d365Selectors');

/**
 * SalesOrderPage
 *
 * Handles the Sales Order list page and the "New sales order" header dialog.
 * Mirrors the PurchaseOrderPage pattern — only AR-specific field logic lives here.
 */
class SalesOrderPage extends BasePage {

    constructor(page) {
        super(page);
        this.lookup = new Lookup(page);
    }

    // ─── Header dialog actions ─────────────────────────────────────────

    async clickNew() {
        await this.safeClick(
            this.page.locator(sel.common.newButton),
            'New button'
        );
        await this.waitForPageStable();
    }

    /** @param {string} customer  Customer account number */
    async setCustomer(customer) {
        await this.lookup.selectLookup(sel.ar.salesOrder.customerField, customer);
    }

    /** @param {string} site  Inventory site ID */
    async setSite(site) {
        // Equipment selection auto-populates Site and makes it readonly — skip if so.
        const editable = this.page.locator('input[aria-label="Site"]:not([readonly])').first();
        if (!await editable.isVisible({ timeout: 2000 }).catch(() => false)) {
            console.log('[SO] Site is auto-populated — skipping');
            return;
        }
        await this.lookup.selectLookup('Site', site);
    }

    /** @param {string} warehouse  Warehouse ID */
    async setWarehouse(warehouse) {
        // Equipment selection may also auto-populate Warehouse — skip if readonly.
        const editable = this.page.locator('input[aria-label="Warehouse"]:not([readonly])').first();
        if (!await editable.isVisible({ timeout: 2000 }).catch(() => false)) {
            console.log('[SO] Warehouse is auto-populated — skipping');
            return;
        }
        await this.lookup.selectLookup('Warehouse', warehouse);
    }

    /**
     * Fill the Equipment lookup in the creation dialog.
     * Serial number auto-populates once equipment is resolved.
     * Uses label-based selection so the _new suffix on dialog fields is irrelevant.
     * @param {string} equipment  Equipment ID e.g. '330000234'
     */
    async setEquipment(equipment) {
        await this.fillCombobox('Equipment', equipment);
        // Allow serial number and model to auto-populate
        await this.page.waitForTimeout(1500);
    }

    /**
     * Fill the Customer reference field in the creation dialog.
     * D365 shows a "Please confirm if the customer reference … is correct." dialog
     * after the field loses focus — this method clicks Yes automatically.
     * @param {string} ref  e.g. 'BWE-TEST-001'
     */
    async setCustomerReference(ref) {
        const field = this.page.getByLabel('Customer reference', { exact: false }).first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.fill(field, ref);
        await this.page.keyboard.press('Tab');
        // Give D365 time to raise the confirmation dialog
        await this.page.waitForTimeout(1500);

        // "Please confirm if the customer reference … is correct." — click Yes
        const yesBtn = this.page.getByRole('button', { name: 'Yes' });
        if (await yesBtn.isVisible({ timeout: 8000 }).catch(() => false)) {
            await yesBtn.click();
            await this.waitForPageStable();
        }
    }

    /**
     * Fill the Order class dropdown in the creation dialog.
     * Uses label-based selection so the _new suffix is irrelevant.
     * @param {string} orderClass  e.g. 'PARTS'
     */
    async setOrderClass(orderClass) {
        await this.fillCombobox('Order class', orderClass);
    }

    /** @param {string} poNumber  Customer's purchase order reference */
    async setCustomerPurchaseOrder(poNumber) {
        await this.fill(
            this.page.locator(sel.ar.salesOrder.purchaseOrderField),
            poNumber
        );
    }

    /** @param {string} date  Requested delivery date (MM/DD/YYYY) */
    async setDeliveryDate(date) {
        await this.fill(
            this.page.locator(sel.ar.salesOrder.deliveryDateField),
            date
        );
    }

    /** @param {string} reason  Order reason code e.g. 'CUSTOMER OVERNIGHT PROCESSING' */
    async setOrderReason(reason) {
        // getByRole('combobox') matches by accessible name — confirmed working from recording.
        // Avoids aria-label vs. label-element ambiguity that trips input[aria-label=...] selectors.
        const field = this.page.getByRole('combobox', { name: 'Order reason' });
        await field.scrollIntoViewIfNeeded();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await field.fill(reason);
        await this.page.keyboard.press('Tab');
        await this.page.waitForTimeout(500);
    }

    /** @param {string} priority  Priority value e.g. 'EMERGENCY' */
    async setPriority(priority) {
        // getByRole('combobox') confirmed from recording — same pattern as setOrderReason.
        const field = this.page.getByRole('combobox', { name: 'Order priority' });
        await field.scrollIntoViewIfNeeded();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await field.fill(priority);
        await this.page.keyboard.press('Tab');
        await this.page.waitForTimeout(500);
    }

    /** @param {string} date  Need by date MM/DD/YYYY — works in dialog and detail form */
    async setNeedByDate(date) {
        // getByLabel resolves to the lookupDock container div, not the inner input.
        // Target the input by name — wildcard covers _new (dialog) and plain (detail form).
        const field = this.page.locator("input[name*='SmartSourcingNeedByDate']").first();
        await field.waitFor({ state: 'visible', timeout: this.ELEMENT_VISIBILITY_TIMEOUT });
        await this.fill(field, date);
        await this.page.keyboard.press('Tab');
    }

    async confirmHeader() {
        // Wait for any pending D365 server round-trips before clicking OK.
        await this.waitForBlockingOverlay();

        // D365 creation dialogs use name='OkButton'; common forms use name='OK'.
        // Cover both variants plus the aria-label fallback.
        const okBtn = this.page
            .locator("button[name='OkButton'], button[name='OK'], button[aria-label='OK']")
            .first();
        await this.safeClick(okBtn, 'Creation dialog OK');
        await this.assertNoValidationError('creating sales order header');
        await this.waitForPageStable();
    }

    // ─── Composite ─────────────────────────────────────────────────────

    /**
     * Full header creation: New → fill dialog fields → OK → fill detail-form fields.
     *
     * Dialog fields (this D365 instance — "Parts Sales Order View"):
     *   - Customer account
     *   - Equipment  (serial number auto-populates)
     *   - Customer reference  (required — triggers Yes/No confirmation dialog)
     *   - Order class  (required)
     *   - Need by date  (required)
     *   - Site / Warehouse  (Storage Dimensions section)
     *   - Order reason  (required — D365 rejects OK without it)
     *   - Order priority  (also in dialog — confirmed from recording)
     *
     * Detail-form fields (filled after OK):
     *   - Delivery date
     *
     * @param {object}  data
     * @param {string}  [data.customer]
     * @param {string}  [data.equipment]          Equipment ID e.g. '330000234'
     * @param {string}  [data.customerReference]  Required e.g. 'BWE-TEST-001'
     * @param {string}  [data.orderClass]         Required e.g. 'PARTS'
     * @param {string}  [data.needByDate]         MM/DD/YYYY
     * @param {string}  [data.site]
     * @param {string}  [data.warehouse]
     * @param {string}  [data.orderReason]
     * @param {string}  [data.priority]
     * @param {string}  [data.customerPO]
     * @param {string}  [data.deliveryDate]
     */
    async createSalesOrder(data = {}) {
        await this.clickNew();

        // ── Creation dialog ────────────────────────────────────────────
        if (data.customer)          await this.setCustomer(data.customer);
        if (data.equipment)         await this.setEquipment(data.equipment);
        if (data.customerReference) {
            await this.setCustomerReference(data.customerReference);
            // The customer reference confirmation triggers a D365 server call that raises
            // #ShellBlockingDiv. The overlay may appear 200–800 ms after the function
            // returns, so we pause before calling waitForBlockingOverlay to avoid a race
            // where the overlay isn't visible yet and we proceed too early.
            await this.page.waitForTimeout(1000);
            await this.waitForBlockingOverlay();
        }
        if (data.orderClass)  await this.setOrderClass(data.orderClass);
        if (data.needByDate) {
            await this.setNeedByDate(data.needByDate);
            await this.waitForBlockingOverlay();
        }
        if (data.site)        await this.setSite(data.site);
        if (data.warehouse)   await this.setWarehouse(data.warehouse);
        // Both Order reason and Order priority are required dialog fields (confirmed from recording).
        if (data.orderReason) await this.setOrderReason(data.orderReason);
        if (data.priority)    await this.setPriority(data.priority);

        await this.confirmHeader();

        // ── SO detail form ─────────────────────────────────────────────
        if (data.customerPO)   await this.setCustomerPurchaseOrder(data.customerPO);
        if (data.deliveryDate) await this.setDeliveryDate(data.deliveryDate);
    }
}

module.exports = { SalesOrderPage };
