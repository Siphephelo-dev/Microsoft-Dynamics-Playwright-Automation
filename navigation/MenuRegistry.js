const MenuRegistry = {

    purchaseOrders: {
        module: 'Accounts Payable',
        page: 'All Purchase Orders',
        menuItem: 'PurchTableListPage'
    },

    vendors: {
        module: 'Accounts Payable',
        page: 'All Vendors',
        menuItem: 'VendTableListPage'
    },

    vendorInvoices: {
        module: 'Accounts Payable',
        page: 'Vendor Invoices',
        menuItem: 'VendInvoiceJournal'
    },

    purchaseRequisitions: {
        module: 'Procurement and Sourcing',
        page: 'Purchase Requisitions',
        menuItem: 'PurchReqTable'
    },

    salesOrders: {
        module: 'Accounts Receivable',
        page: 'All Sales Orders',
        menuItem: 'SalesTableListPage'
    },

    customers: {
        module: 'Accounts Receivable',
        page: 'All Customers',
        menuItem: 'CustTableListPage'
    },

    customerInvoices: {
        module: 'Accounts Receivable',
        page: 'Customer Invoices',
        menuItem: 'CustInvoiceJournal'
    },

    releasedProducts: {
        module: 'Product Information Management',
        page: 'Released Products',
        menuItem: 'EcoResProductDetailsExtended'
    },

    onHandInventory: {
        module: 'Inventory Management',
        page: 'On Hand Inventory',
        menuItem: 'InventOnHandItem'
    },

    inventoryTransactions: {
        module: 'Inventory Management',
        page: 'Inventory Transactions',
        menuItem: 'InventTrans'
    }
};

module.exports = { MenuRegistry };