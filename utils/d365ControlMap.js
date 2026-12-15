/**
 * D365 Control Map — bridges MCP ARIA recordings to stable name= selectors.
 *
 * HOW TO USE
 * ----------
 * MCP records ARIA labels. The framework needs D365 data-dyn-controlname (name=).
 * This map translates between the two so MCP-recorded scripts work in the framework.
 *
 * CONVERSION WORKFLOW
 * -------------------
 * 1. Copy MCP-generated action sequence into a spec or page object method.
 * 2. Replace each locator with d365Click(label) / d365Fill(label, value).
 * 3. Run the test — any label not in this map logs:
 *      [D365Map] Missing mapping for: "Label" — add name= to d365ControlMap.js
 * 4. Open DevTools on that element → copy its name attribute → add it here.
 * 5. Re-run — the warning disappears and the test uses the stable selector.
 *
 * MAP ENTRY FORMAT
 * ----------------
 * 'ARIA label': {
 *     selector: 'css-selector',   // full CSS selector for the element
 *     isLookup: true,             // optional — for typeahead fields that open a dropdown
 * }
 *
 * CONFIRMED vs UNCONFIRMED (⚠)
 * ----------------------------
 * Entries without ⚠ are verified from live HTML.
 * Entries marked ⚠ follow D365 naming conventions but haven't been verified from
 * the DOM directly. Paste the element's HTML on first use to confirm.
 */

const D365_CONTROL_MAP = {

    // ════════════════════════════════════════════════════════════════════════════
    //  SYSTEM BUTTONS  (confirmed from live HTML — data-dyn-controlname stable)
    // ════════════════════════════════════════════════════════════════════════════
    'New':              { selector: 'button[name="SystemDefinedNewButton"]' },
    'Save':             { selector: 'button[name="SystemDefinedSaveButton"]' },
    'Delete':           { selector: 'button[name="SystemDefinedDeleteButton"]' },
    'Back':             { selector: 'button[name="SystemDefinedCloseButton"]' },
    'Show list':        { selector: 'button[name="SystemDefinedShowListButton"]' },

    // ════════════════════════════════════════════════════════════════════════════
    //  COMMON DIALOG BUTTONS  (confirmed)
    // ════════════════════════════════════════════════════════════════════════════
    'OK':               { selector: 'button[name="OkButton"]' },
    'Cancel':           { selector: 'button[name="CancelButton"]' },
    // Yes / No have no data-dyn-controlname — d365Click falls back to getByRole automatically


    // ════════════════════════════════════════════════════════════════════════════
    //  SALES ORDER — spec: tests/sales-order.spec.ts
    //  All 13 steps traced below.
    // ════════════════════════════════════════════════════════════════════════════

    // ── Step 1: Navigate ─────────────────────────────────────────────────────
    // No element interactions — page.goto() only.
    // Assertion: span.formCaption, toHaveTitle — read-only, not mapped.

    // ── Step 2: createSalesOrder() — SalesOrderPage.js ───────────────────────

    // clickNew()  →  already mapped as 'New' above.

    // setCustomer() — Lookup.selectLookup()
    'Customer account': {
        selector: 'input[name="SalesTable_CustAccount_new"], input[name="SalesTable_CustAccount"]',
        isLookup: true,
    },

    // setEquipment() — fillCombobox('Equipment', ...)
    // ⚠ name unconfirmed — likely SalesTable_EquipmentSerialNumRecId_EquipmentId_new in dialog.
    // Paste the Equipment field HTML on first run to confirm.
    'Equipment': {
        selector: 'input[name*="EquipmentId"]',
        isLookup: true,
    },

    // setCustomerReference() — getByLabel('Customer reference')
    // ⚠ name unconfirmed — D365 AR customer reference field.
    // Paste the Customer reference field HTML on first run to confirm.
    'Customer reference': {
        selector: 'input[name*="CustomerRef"]',
    },

    // setOrderClass() — fillCombobox('Order class', ...)
    // ⚠ name unconfirmed — follows AP pattern: OrderClassRecId_OrderClassId.
    'Order class': {
        selector: 'input[name*="OrderClassRecId_OrderClassId"]',
        isLookup: true,
    },

    // setNeedByDate() — locator("input[name*='SmartSourcingNeedByDate']")
    // Wildcard (*=) handles both dialog (_new suffix) and detail form (no suffix).
    'Need-by date': {
        selector: 'input[name*="SmartSourcingNeedByDate"]',
    },

    // setOrderReason() — getByRole('combobox', { name: 'Order reason' })
    // Confirmed name= from d365Selectors.js.
    'Order reason': {
        selector: 'input[name="SalesTable_OrderReasonRecId_OrderReasonName"]',
        isLookup: true,
    },

    // setPriority() — getByRole('combobox', { name: 'Order priority' })
    // Confirmed name= from d365Selectors.js.
    'Order priority': {
        selector: 'input[name="SalesTable_OrderPriorityRecId_OrderPriorityName"]',
        isLookup: true,
    },

    // confirmHeader() — button[name='OkButton']  →  already mapped as 'OK' above.

    // Assertion after step 2: input[name="SalesStatus"]  (read-only, not mapped as interactive)
    // Stored here for d365Locate() use in assertions.
    'Status': {
        selector: 'input[name="SalesStatus"]',
    },

    // ── Step 3: addLine() — SalesOrderDetailsPage.js ─────────────────────────

    // button[name="LineStripNew"] — confirmed from live HTML (fixes /add line/i strict-mode violation)
    'Add line': { selector: 'button[name="LineStripNew"]' },

    // Item number — getByRole('combobox', { name: 'Item number' })
    // Confirmed name= from d365Selectors.js.
    'Item number': {
        selector: 'input[name="SalesLine_ItemId"]',
        isLookup: true,
    },

    // Quantity — input[name="SalesLine_SalesQty"] — plain numeric input (not a combobox)
    // Confirmed name= from d365Selectors.js.
    'Quantity': { selector: 'input[name="SalesLine_SalesQty"]' },

    // Unit price — plain numeric input
    'Unit price': { selector: 'input[name="SalesLine_SalesPrice"]' },

    // Select button (item lookup dropdown) — no data-dyn-controlname; d365Click falls back to getByRole.
    // Listed here for documentation — do NOT add a name= entry (it causes strict-mode issues).

    // ── Step 4 & 5: openInventoryForLine() → openReservation() / openItemAvailability() ──

    // Inventory button on the SO lines action strip (confirmed name= from live DOM)
    'Inventory': {
        selector: 'button[name="ButtonLineInventory"]',
    },

    // Reservation menu item inside the Inventory flyout (confirmed name= from live DOM)
    'Reservation': {
        selector: 'button[name="buttonLineInventReservation"]',
    },

    // Item availability — direct button in lines toolbar (confirmed name= from live DOM)
    // No need to open the Inventory flyout first — accessible directly.
    'Item availability': {
        selector: 'button[name="XAP_ItemSearchDirectAccess"]',
    },

    // goBack() — getByRole('button', { name: 'Back', exact: true })  →  mapped as 'Back' above.

    // ── Step 6: applyMarketingProgram() ──────────────────────────────────────

    // Sell tab in the SO action pane ribbon
    // Action pane tabs have no button name= — identified by visible label text.
    'Sell tab': {
        selector: "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Sell'))",
    },

    // Apply marketing program button — ⚠ name unconfirmed.
    'Apply marketing program': {
        selector: 'button[name="ApplyMarketingProgram"]',
    },

    // Marketing program dialog OK — already mapped as 'OK' above.

    // ── Step 7: getLineDiscountPct() — assertion only ─────────────────────────
    'Line discount %': { selector: 'input[name="SalesLine_LineDiscPct"]' },

    // ── Step 8: openLineDetailsPriceDiscountTab() + getMarketingProgramOnLine() ──

    // Price and discount sub-tab in Line details
    // D365 sub-tabs use aria-label, not name=.
    'Price and discount': {
        selector: "button[aria-label='Price and discount']",
    },

    // Marketing program field on the Price and discount tab
    // ⚠ name unconfirmed.
    'Marketing program': {
        selector: 'input[name="SalesLine_MarketingProgramId"]',
    },

    // ── Step 9: openPriceTrackingFromLines() ─────────────────────────────────

    // Price tracking — in the lines toolbar overflow ("More") menu.
    // The overflow div #SalesTable_2_LinesActionPaneStrip_overflow must be clicked first.
    // Confirmed name= from live DOM.
    'Price tracking': {
        selector: 'button[name="XAP_PriceTracking"]',
    },

    // ── Step 10: openBackorderReview() ────────────────────────────────────────

    // Sales order tab in the SO action pane ribbon
    'Sales order tab': {
        selector: "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Sales order'))",
    },

    // Backorder review button (confirmed name= from live DOM — was XAP_BackorderReview)
    'Backorder review': {
        selector: 'button[name="XAP_BackorderReview2"]',
    },

    // ── Step 11: getBackorderReviewFields() — all read-only assertions ────────

    // Emergency order tab — identified by aria-labelledby pattern in the DOM
    'Emergency order tab': {
        selector: "[id$='TabEmergency_header']",
    },

    // All four backorder review read fields — confirmed from live DOM inspection
    'Backorder profile': {
        selector: "input[name='Ship_Profile']",
    },
    'Ship in': {
        selector: "input[name='Ship_ShipIn']",
    },
    'Ship out': {
        selector: "input[name='Ship_ShipOut']",
    },
    'Order reason name': {
        selector: "input[aria-label='Order reason name']",
    },

    // ── Step 12: approveBackorder() ───────────────────────────────────────────

    // "Backorder" action pane tab on the Backorder review form — no name= attribute
    'Backorder': {
        selector: "button[id*='BackorderReview'][id$='_ActionPaneTab_button']",
    },

    // Approve button (confirmed name= from live DOM)
    'Approve': {
        selector: "button[name='Approve']",
    },

    // Yes confirmation — no name=; d365Click('Yes') auto-falls-back to getByRole.

    // ── Step 13: openExpressPickingJournal() ──────────────────────────────────

    // Pick and pack tab in the SO action pane ribbon
    'Pick and pack tab': {
        selector: "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Pick and pack'))",
    },

    // Express picking journal button (confirmed name= from live DOM — was PickingListJournalExpress)
    'Express picking journal': {
        selector: 'button[name="XAP_ExpressPickingJournal"]',
    },


    // ════════════════════════════════════════════════════════════════════════════
    //  SALES ORDER — header / detail form fields (read + write)
    // ════════════════════════════════════════════════════════════════════════════
    'Customer name':        { selector: 'input[name="SalesTable_SalesName"]' },
    'Currency':             { selector: 'input[name="SalesTable_CurrencyCode"]',         isLookup: true },
    'Delivery date (SO)':   { selector: 'input[name="SalesTable_ShippingDateRequested"]' },
    'Purchase order':       { selector: 'input[name="SalesTable_PurchOrderFormNum"]' },
    'Document status (SO)': { selector: 'input[name="SalesTable_DocumentStatus"]' },

    // Sales order line — remaining fields
    'Line discount':    { selector: 'input[name="SalesLine_LineDisc"]' },
    'Net amount':       { selector: 'input[name="SalesLine_LineAmount"]' },
    'Site (line)':      { selector: 'input[name="SalesLine_InventSiteId"]',          isLookup: true },
    'Warehouse (line)': { selector: 'input[name="SalesLine_InventLocationId"]',      isLookup: true },


    // ════════════════════════════════════════════════════════════════════════════
    //  PURCHASE ORDER — line + header fields (confirmed from d365Selectors.js)
    // ════════════════════════════════════════════════════════════════════════════
    'Item number (PO)':     { selector: 'input[name="PurchLine_ItemId"]',             isLookup: true },
    'Quantity (PO)':        { selector: 'input[name="PurchLine_PurchQty"]' },
    'Unit price (PO)':      { selector: 'input[name="PurchLine_PurchPrice"]' },
    'Site (PO line)':       { selector: 'input[name="PurchLine_InventSiteId"]',       isLookup: true },
    'Warehouse (PO line)':  { selector: 'input[name="PurchLine_InventLocationId"]',   isLookup: true },
    'Vendor account':       { selector: 'input[name="PurchTable_OrderAccount"]',      isLookup: true },
    'Site (PO hdr)':        { selector: 'input[name="PurchTable_InventSiteId"]',      isLookup: true },
    'Warehouse (PO hdr)':   { selector: 'input[name="PurchTable_InventLocationId"]',  isLookup: true },
    'Delivery date (PO)':   { selector: 'input[name="PurchTable_DeliveryDate"]' },

    // PO toolbar buttons (confirmed from live HTML)
    'Confirm (PO)':         { selector: 'button[name="buttonConfirm"]' },
    'Product receipt':      { selector: 'button[name="buttonUpdatePackingSlip"]' },
    'Invoice (PO)':         { selector: 'button[name="buttonUpdateInvoice"]' },
    'Confirm sales order':  { selector: 'button[name="buttonUpdateConfirm"]' },

    // Add line (PO) — same button name as SO
    'Add line (PO)':        { selector: 'button[name="LineStripNew"]' },


    // ════════════════════════════════════════════════════════════════════════════
    //  INVENTORY
    // ════════════════════════════════════════════════════════════════════════════
    'Item number (inv)':    { selector: 'input[name="InventTable_ItemId"]' },
    'Product receipt number': { selector: "input[id*='PurchParmTable_Num'][id$='_input']" },
    'Invoice number':       { selector: "input[name='PurchParmTable_Num']" },


    // ════════════════════════════════════════════════════════════════════════════
    //  FINANCIAL DIMENSIONS  (confirmed from live HTML)
    // ════════════════════════════════════════════════════════════════════════════
    'Cost centre (hdr)':    { selector: "input[id*='DimensionEntryControlHeader_DECValue_CostCenter_input']",  isLookup: true },
    'Equipment dim (hdr)':  { selector: "input[id*='DimensionEntryControlHeader_DECValue_Equipment_input']",   isLookup: true },
    'Division (hdr)':       { selector: "input[id*='DimensionEntryControlHeader_DECValue_Division_input']",    isLookup: true },
    'Cost centre (line)':   { selector: "input[id*='DimensionEntryControlLine_DECValue_CostCenter_input']",    isLookup: true },
    'Equipment dim (line)': { selector: "input[id*='DimensionEntryControlLine_DECValue_Equipment_input']",     isLookup: true },
};

module.exports = { D365_CONTROL_MAP };
