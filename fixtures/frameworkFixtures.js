/**
 * FrameworkFixtures.js
 *
 * Extends Playwright's base `test` with D365-specific fixtures so
 * individual spec files don't need to repeat login / navigation boilerplate.
 *
 * Usage in a spec file:
 *   const { test, expect } = require('../fixtures/frameworkFixtures');
 *
 *   test('My PO test', async ({ loginPage, navigation, poPage, poDetailsPage }) => {
 *       await loginPage.login(process.env.USERNAME, process.env.PASSWORD);
 *       await navigation.directUrl('PurchTableListPage');
 *       await poPage.createPurchaseOrder(data);
 *   });
 */

const { test: base } = require('@playwright/test');

const { LoginPage }                = require('../pages/LoginPage');
const { D365NavigationPage }       = require('../pages/D365NavigationPage');
const { PurchaseOrderPage }        = require('../pages/PurchaseOrderPage');
const { PurchaseOrderDetailsPage } = require('../pages/PurchaseOrderDetailsPage');
const { PurchaseOrderActions }     = require('../actions/PurchaseOrderActions');
const { SalesOrderPage }              = require('../pages/SalesOrderPage');
const { SalesOrderDetailsPage }       = require('../pages/SalesOrderDetailsPage');
const { SalesOrderActions }           = require('../actions/SalesOrderActions');
const { SalesQuotationDetailsPage }   = require('../pages/SalesQuotationDetailsPage');
const { EquipmentBuilderPage }        = require('../pages/EquipmentBuilderPage');
const { NavigationService }        = require('../navigation/NavigationService');

const test = base.extend({

    /** Pre-constructed LoginPage */
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },

    /** Pre-constructed D365NavigationPage */
    navigation: async ({ page }, use) => {
        await use(new D365NavigationPage(page));
    },

    /** Pre-constructed PurchaseOrderPage */
    poPage: async ({ page }, use) => {
        await use(new PurchaseOrderPage(page));
    },

    /** Pre-constructed PurchaseOrderDetailsPage */
    poDetailsPage: async ({ page }, use) => {
        await use(new PurchaseOrderDetailsPage(page));
    },

    poActions: async ({ navigation, poPage, poDetailsPage }, use) => {
        await use(new PurchaseOrderActions(navigation, poPage, poDetailsPage));
    },

    /** Pre-constructed SalesOrderPage */
    soPage: async ({ page }, use) => {
        await use(new SalesOrderPage(page));
    },

    /** Pre-constructed SalesOrderDetailsPage */
    soDetailsPage: async ({ page }, use) => {
        await use(new SalesOrderDetailsPage(page));
    },

    /** Pre-constructed SalesQuotationDetailsPage */
    sqDetailsPage: async ({ page }, use) => {
        await use(new SalesQuotationDetailsPage(page));
    },

    /** Pre-constructed EquipmentBuilderPage */
    equipmentBuilderPage: async ({ page }, use) => {
        await use(new EquipmentBuilderPage(page));
    },

    /** Pre-constructed SalesOrderActions — compose navigation + header + details */
    soActions: async ({ navigation, soPage, soDetailsPage }, use) => {
        await use(new SalesOrderActions(navigation, soPage, soDetailsPage));
    },

    navigationService: async (
    {
        navigation
    },
    use
    ) => {

        await use(
            new NavigationService(
                navigation
            )
        );
    },

    /**
     * loggedInPage — fixture that performs login once and provides the page.
     * Use this for tests that assume an authenticated session.
     */
    loggedInPage: async ({ page, loginPage }, use) => {

    await loginPage.login(
        process.env.D365_USERNAME,
        process.env.D365_PASSWORD
    );

    await use(page);
},
});

const { expect } = base;

module.exports = { test, expect };
