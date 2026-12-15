const { sel } = require('../selectors/d365Selectors');

/**
 * SalesOrderActions
 *
 * High-level, composable action chains for the Sales Order workflow.
 * Each method returns `this` so steps can be chained or awaited individually.
 *
 * Usage:
 *   await soActions.createSalesOrder(data);
 *   await soActions.addLine(lineData);
 *   await soActions.confirmAndSave();
 *   const soNumber = await soActions.getSalesOrderNumber();
 */
class SalesOrderActions {

    /**
     * @param {import('../pages/D365NavigationPage').D365NavigationPage} navigation
     * @param {import('../pages/SalesOrderPage').SalesOrderPage} soPage
     * @param {import('../pages/SalesOrderDetailsPage').SalesOrderDetailsPage} soDetailsPage
     */
    constructor(navigation, soPage, soDetailsPage) {
        this.navigation    = navigation;
        this.soPage        = soPage;
        this.soDetailsPage = soDetailsPage;
    }

    /**
     * Navigate to All Sales Orders and create a new order header.
     *
     * @param {object} data  See SalesOrderPage.createSalesOrder for shape
     */
    async createSalesOrder(data) {
        await this.navigation.directUrl(sel.nav.ar.allSalesOrders);
        await this.soPage.createSalesOrder(data);
        return this;
    }

    /**
     * Add a line to the open sales order.
     *
     * @param {object} data  See SalesOrderDetailsPage.addLine for shape
     */
    async addLine(data) {
        await this.soDetailsPage.addLine(data);
        return this;
    }

    /** Save the current sales order. */
    async save() {
        await this.soDetailsPage.save();
        return this;
    }

    /** Confirm the sales order (changes status to Confirmed). */
    async confirm() {
        await this.soDetailsPage.confirmSalesOrder();
        return this;
    }

    /** Post the sales order invoice. */
    async postInvoice() {
        await this.soDetailsPage.postInvoice();
        return this;
    }

    /** Confirm and save in one call. */
    async confirmAndSave() {
        await this.soDetailsPage.confirmSalesOrder();
        await this.soDetailsPage.save();
        return this;
    }

    /** Returns the sales order number from the header. */
    async getSalesOrderNumber() {
        return await this.soDetailsPage.getSalesOrderNumber();
    }

    /** Returns the current order status. */
    async getOrderStatus() {
        return await this.soDetailsPage.getOrderStatus();
    }
}

module.exports = { SalesOrderActions };
