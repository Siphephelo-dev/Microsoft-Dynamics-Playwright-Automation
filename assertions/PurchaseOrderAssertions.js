const { expect } = require('@playwright/test');

class PurchaseOrderAssertions {

    constructor(poDetailsPage) {
        this.poDetailsPage = poDetailsPage;
    }

    async verifyPoNumberExists() {

        const poNumber =
            await this.poDetailsPage.getPoNumber();

        expect(poNumber).toBeTruthy();

        return poNumber;
    }

    async verifyPoCreated() {

        const poNumber =
            await this.poDetailsPage.getPoNumber();

        expect(poNumber).not.toEqual('');

        expect(poNumber).toMatch(/[A-Za-z0-9]+/);
    }
}

module.exports = { PurchaseOrderAssertions };