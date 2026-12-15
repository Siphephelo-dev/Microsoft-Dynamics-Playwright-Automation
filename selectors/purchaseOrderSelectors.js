/**
 * purchaseOrderSelectors (poSelectors)
 *
 * All selectors specific to the Purchase Order module.
 * Naming convention: <formName>_<fieldName>
 *
 * XPath is used only where a CSS equivalent is impractical.
 * When D365 updates break a selector, search for the form-field
 * name in the D365 AOT to find the new binding.
 */
const poSelectors = {

    // ── Header dialog fields ──────────────────────────────────────────
    vendorField:     "//*[contains(@id,'PurchTable_OrderAccount_input')]",
    siteField:       "input[name='PurchTable_InventSiteId']",
    warehouseField:  "input[name='PurchTable_InventLocationId']",
    divisionField:   "input[name='PurchTable_DivisionRecId_DivisionId']",
    orderClassField: "input[name='PurchTable_OrderClassRecId_OrderClassId']",

    // ── Toolbar / action strip ────────────────────────────────────────
    newButton:
        "//button[.//span[contains(@id,'SystemDefinedNewButton_label') and normalize-space()='New']]",

    saveButton: "button[aria-label='Save']",

    okButton:   "button[name='OK']",

    // ── Lines tab overflow buttons ────────────────────────────────────
    moreButton:
        "//div[contains(@id,'LineOverviewActionStrip_overflow')][1]",

    equipmentButton:
        "//button[@name='LineStripEquipment' and .//span[contains(@id,'LineStripEquipment_label') and normalize-space()='Equipment']]",

    createEquipmentMenuItem:
        "//button[@data-dyn-controlname='CreateEquipmentButton']",

    // ── Ordering configuration ────────────────────────────────────────
    orderingConfigButton: "button:has-text('Ordering configuration')",
    configCodeCombobox:   "input[aria-label='Configuration code']",

    // ── Grid column insertion ─────────────────────────────────────────
    // Note: gridOptionsButton and insertColumnsMenuItem are in commonSelectors
    // because they appear on every D365 grid, not just PO.

    // ── Update button (column picker dialog) ─────────────────────────
    // Note: selector intentionally uses aria-label to avoid the malformed
    // attribute selector that was in the original ("button[@name='OK' ...]").
    updateButton: "button[aria-label='Update']",
};

module.exports = { poSelectors, purchaseOrderSelectors: poSelectors };
