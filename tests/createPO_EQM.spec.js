/**
 * ALM-002 — Create Purchase Order with Equipment, Financial Dimensions,
 *            Product Receipt, and Invoice Workflow
 *
 * Source test case (manual): AP > All Purchase Orders > EQM_CAT order class
 * Covers steps 1–24 of the manual test case including:
 *   - PO creation (vendor, division, order class, site, warehouse)
 *   - Ordering configuration (config code 785)
 *   - Fleet/Batch + Equipment + Serial number setup
 *   - Financial dimensions on header and line
 *   - PO confirmation
 *   - Product receipt posting
 *   - Vendor invoice + workflow submission
 */

const { test, expect } = require('../fixtures/frameworkFixtures');
const data = require('../test-data/createPO_EQM_data.json');

test.describe('AP — EQM Purchase Order full lifecycle — ALM-002', () => {

    test('Create PO, post receipt and submit invoice to workflow', async ({
        loginPage,
        navigation,
        poPage,
        poDetailsPage,
    }) => {

        // ── Step 1: Login ──────────────────────────────────────────────
        await loginPage.login(
            process.env.D365_USERNAME,
            process.env.D365_PASSWORD
        );

        // ── Step 2: Navigate to All Purchase Orders ────────────────────
        await navigation.directUrl('PurchTableListPage');

        // ── Step 3–8: New PO header dialog ────────────────────────────
        await poPage.createPurchaseOrder({
            vendor:     data.vendor,
            division:   data.division,
            orderClass: data.orderClass,
            site:       data.site,
            warehouse:  data.warehouse,
        });

        // Expand all FastTab sections now that we are on the PO details form
        await poDetailsPage.expandAllFastTabs();

        // ── Step 9–10: Ordering configuration (config code 785) ────────
        await poDetailsPage.configureOrdering(data.configCode);

        // ── Step 11: Fleet/Batch = NEW ─────────────────────────────────
        await poDetailsPage.addFleetBatchColumn();

        // ── Step 12–13: Create Equipment, insert Equipment Number column ──
        await poDetailsPage.createEquipment();
        await poDetailsPage.addEquipmentNumberColumn();
        const equipmentNumber = await poDetailsPage.getEquipmentNumber();
        console.log(`✓ Equipment created: ${equipmentNumber}`);

        // ── Step 14–15: Auto-generated serial number (RSD + 5 digits) ──
        await poDetailsPage.createSerialNumber();
        await poDetailsPage.addSerialNumberColumn();
        
        
        // ── Step 16: Line details > Financial Dimensions ───────────────
        await poDetailsPage.setLineFinancialDimensions({
            costCenter: data.dimensions.costCenter,
            equipment:  equipmentNumber,
        });

        // ── Step 17: Header > Financial Dimensions ─────────────────────
        await poDetailsPage.setHeaderFinancialDimensions({
            costCenter: data.dimensions.costCenter,
            equipment:  equipmentNumber,
        });
        

        await poDetailsPage.save();

        // ── Step 18: Confirm the purchase order ────────────────────────
        await poDetailsPage.confirmPurchaseOrder();

        const poNumber = await poDetailsPage.getPoNumber();
        expect(poNumber).toBeTruthy();
        console.log(`✓ PO confirmed: ${poNumber}`);

        // ── Step 19–20: Product receipt ────────────────────────────────
        await poDetailsPage.postProductReceipt({
            receiptNumber: data.productReceipt.number,
            date:          data.productReceipt.date,
        });

        // ── Step 21–22: Open vendor invoice + update match status ──────
        await poDetailsPage.openVendorInvoice();
        await poDetailsPage.updateMatchStatus();

        // ── Step 23: Fill invoice number, description, date ────────────
        await poDetailsPage.fillInvoiceDetails({
            number:      data.invoice.number,
            description: data.invoice.description,
            date:        data.invoice.date,
        });

        // ── Step 24: Workflow > Submit ─────────────────────────────────
        await poDetailsPage.submitInvoiceWorkflow();
    });
});
