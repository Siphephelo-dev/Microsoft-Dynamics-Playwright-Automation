class PurchaseOrderActions {

    constructor(navigation, poPage, poDetailsPage) {
        this.navigation = navigation;
        this.poPage = poPage;
        this.poDetailsPage = poDetailsPage;
    }

    async createPurchaseOrder(data) {

        await this.navigation.directUrl('PurchTableListPage');

        await this.poPage.createPurchaseOrder({
            vendor: data.vendor,
            site: data.site,
            warehouse: data.warehouse,
            division: data.division,
            orderClass: data.orderClass
        });

        return this;
    }

    async addLine(data) {

        await this.poDetailsPage.addLine({
            item: data.item,
            quantity: data.quantity,
            unitPrice: data.unitPrice
        });

        return this;
    }

    async save() {

        await this.poDetailsPage.save();

        return this;
    }

    async getPoNumber() {
        return await this.poDetailsPage.getPoNumber();
    }
}

module.exports = { PurchaseOrderActions };