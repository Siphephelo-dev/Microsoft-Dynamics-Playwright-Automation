const { BasePage } = require('./BasePage');
const { Lookup } = require('../components/Lookup');
const { poSelectors } = require('../selectors/purchaseOrderSelectors');

/**
 * PurchaseOrderPage
 *
 * Handles the PO list page and the "New purchase order" header dialog.
 */
class PurchaseOrderPage extends BasePage {

    constructor(page) {
        super(page);
        this.lookup = new Lookup(page);
    }

    /**
     * Opens the New Purchase Order dialog.
     */
    async clickNew() {

        await this.safeClick(
            this.page.locator(poSelectors.newButton),
            'New button'
        );

        await this.waitForPageStable();
    }

    /**
     * Sets Vendor Account.
     *
     * @param {string} vendor
     */
    async setVendor(vendor) {

        await this.lookup.selectLookup(
            poSelectors.vendorField,
            vendor
        );
    }

    /**
     * Sets Site.
     *
     * @param {string} site
     */
    async setSite(site) {

        await this.lookup.selectLookup(
            poSelectors.siteField,
            site
        );
    }

    /**
     * Sets Warehouse.
     *
     * @param {string} warehouse
     */
    async setWarehouse(warehouse) {

        await this.lookup.selectLookup(
            poSelectors.warehouseField,
            warehouse
        );
    }

    /**
     * Sets Division.
     *
     * @param {string} division
     */
    async setDivision(division) {

        await this.lookup.selectLookup(
            poSelectors.divisionField,
            division
        );
    }

    /**
     * Sets Order Class.
     *
     * @param {string} orderClass
     */
    async setOrderClass(orderClass) {

        await this.lookup.selectLookup(
            poSelectors.orderClassField,
            orderClass
        );
    }

    /**
     * Confirms the Purchase Order header.
     */
    async confirmHeader() {

        await this.safeClick(
            this.page.locator(poSelectors.okButton),
            'OK button'
        );

        await this.waitForPageStable();
    }

    /**
     * Creates a Purchase Order Header.
     *
     * @param {object} data
     * @param {string} [data.vendor]
     * @param {string} [data.site]
     * @param {string} [data.warehouse]
     * @param {string} [data.division]
     * @param {string} [data.orderClass]
     */
    async createPurchaseOrder(data = {}) {

        await this.clickNew();

        if (data.vendor) {
            await this.setVendor(data.vendor);
        }

        if (data.site) {
            await this.setSite(data.site);
        }

        if (data.warehouse) {
            await this.setWarehouse(data.warehouse);
        }

        if (data.division) {
            await this.setDivision(data.division);
        }

        if (data.orderClass) {
            await this.setOrderClass(data.orderClass);
        }

        await this.confirmHeader();
    }
}

module.exports = { PurchaseOrderPage };