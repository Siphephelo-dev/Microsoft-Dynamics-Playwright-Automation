/**
 * ============================================================
 *  D365 MASTER SELECTOR LIBRARY
 *  Covers: Accounts Payable · Accounts Receivable ·
 *          Procurement & Sourcing · Inventory Management ·
 *          Sales & Marketing
 * ============================================================
 *
 * CONVENTIONS
 * -----------
 *  - CSS selectors preferred (faster, more readable)
 *  - XPath used only when CSS can't target the element
 *  - aria-label selectors survive minor D365 UI updates better than IDs
 *  - Every selector has a comment showing its D365 form/field path
 *  - Menu Item IDs (mi=...) are listed for directUrl() navigation
 *
 * USAGE
 * -----
 *  const { sel } = require('../selectors/d365Selectors');
 *
 *  // Use a selector:
 *  await page.locator(sel.common.saveButton).click();
 *  await page.locator(sel.ap.purchaseOrder.vendorField).fill('3000002');
 *
 *  // Navigate to a module list page:
 *  await navigation.directUrl(sel.nav.ap.allPurchaseOrders);
 * ============================================================
 */

const sel = {

    // ════════════════════════════════════════════════════════
    //  NAVIGATION  (Menu Item IDs for directUrl())
    // ════════════════════════════════════════════════════════
    nav: {
        ap: {
            allPurchaseOrders:      'PurchTableListPage',
            vendors:                'VendTableListPage',
            openInvoices:           'VendOpenInvoices',
            pendingInvoices:        'VendPendingInvoices',
            paymentJournal:         'LedgerJournalTable_VendPaym',
            invoiceJournal:         'LedgerJournalTable_VendInvoice',
            vendorPayments:         'VendPaymMode',
        },
        ar: {
            allSalesOrders:         'SalesTableListPage',
            customers:              'CustTableListPage',
            freeTextInvoices:       'CustFreeInvoice',
            openTransactions:       'CustOpenTrans',
            paymentJournal:         'LedgerJournalTable_CustPaym',
            collectionLetters:      'CustCollectionLetterJour',
        },
        procurement: {
            purchaseRequisitions:   'PurchReqTable',
            rfq:                    'PurchRFQCaseTable',
            purchaseAgreements:     'AgreementTableListPage_Purch',
            vendorCatalogs:         'VendorPortalVendorList',
        },
        inventory: {
            allItems:               'InventTable',
            onHandInventory:        'InventOnHand',
            inventoryJournals:      'InventJournalTable_Movement',
            transferOrders:         'InventTransferTableListPage',
            qualityOrders:          'InventQualityOrderTable',
            itemGroups:             'InventItemGroupTable',
        },
        sales: {
            allSalesOrders:         'SalesTableListPage',
            quotations:             'SalesQuotationTable',
            salesAgreements:        'AgreementTableListPage_Sales',
            prospects:              'smmBusRelTable',
            campaigns:              'smmCampaignTable',
            allCustomers:           'CustTableListPage',
        },
    },

    // ════════════════════════════════════════════════════════
    //  COMMON — shared across all modules / forms
    // ════════════════════════════════════════════════════════
    common: {

        // ── Action buttons ──────────────────────────────────
        newButton:      "//button[.//span[contains(@id,'SystemDefinedNewButton_label') and normalize-space()='New']]",
        saveButton:     "button[aria-label='Save']",
        deleteButton:   "button[aria-label='Delete']",
        editButton:     "button[aria-label='Edit']",
        okButton:       "button[name='OK']",
        okButtonAria:   "button[aria-label='OK']",
        cancelButton:   "button[aria-label='Cancel']",
        yesButton:      "button[aria-label='Yes']",
        noButton:       "button[aria-label='No']",
        closeButton:    "button[aria-label='Close']",
        refreshButton:  "button[aria-label='Refresh']",
        postButton:     "button[aria-label='Post']",
        confirmButton:  "button[aria-label='Confirm']",
        updateButton:   "button[aria-label='Update']",
        submitButton:   "button[aria-label='Submit']",
        approveButton:  "button[aria-label='Approve']",
        rejectButton:   "button[aria-label='Reject']",

        // ── Navigation pane ─────────────────────────────────
        navPaneIcon:    "#navPaneModuleID",

        // ── Loading / overlay ────────────────────────────────
        loadingSpinner: "//*[contains(@class,'loading')]",
        blockingOverlay:"#ShellBlockingDiv",
        progressBar:    ".progressIndicator",

        // ── Grid / list helpers ──────────────────────────────
        gridOptionsButton:      "button[aria-label='Grid options']",
        insertColumnsMenuItem:  "[role='menuitem']:has-text('Insert columns...')",
        filterInput:            "input[aria-label='Filter']",
        searchBox:              "input[aria-label='Search']",
        selectAllCheckbox:      "input[aria-label='Select all']",

        // ── Message bar ──────────────────────────────────────
        infoMessage:    ".messageBar-info",
        warningMessage: ".messageBar-warning",
        errorMessage:   ".messageBar-error",

        // ── Date picker ──────────────────────────────────────
        dateInput:      "input[aria-label='Date']",

        // ── Status field — use module-specific selectors ─────
        // aria-label='Status' matches 7+ fields on detail forms (Release status,
        // Line status, Document status, etc.). Prefer name= in page objects:
        //   SO header:  input[name='SalesStatus']
        //   PO header:  input[name='PurchStatus']
        statusField:    "input[name='SalesStatus'], input[name='PurchStatus']",
    },

    // ════════════════════════════════════════════════════════
    //  ACCOUNTS PAYABLE (ap)
    // ════════════════════════════════════════════════════════
    ap: {

        // ── Purchase Order header dialog ─────────────────────
        // Form: PurchCreateOrder
        purchaseOrder: {
            vendorField:        "//*[contains(@id,'PurchTable_OrderAccount_input')]",
            vendorName:         "input[name='PurchTable_VendName']",
            siteField:          "input[name='PurchTable_InventSiteId']",
            warehouseField:     "input[name='PurchTable_InventLocationId']",
            divisionField:      "input[name='PurchTable_DivisionRecId_DivisionId']",
            orderClassField:    "input[name='PurchTable_OrderClassRecId_OrderClassId']",
            currencyField:      "input[name='PurchTable_CurrencyCode']",
            deliveryDateField:  "input[name='PurchTable_DeliveryDate']",
            purchaserField:     "input[name='PurchTable_Purchaser']",
            invoiceAccountField:"input[name='PurchTable_InvoiceAccount']",
            languageField:      "input[name='PurchTable_LanguageId']",
            poolField:          "input[name='PurchTable_Pool']",
        },

        // ── PO lines tab ─────────────────────────────────────
        // Form: PurchTable (Lines FastTab)
        purchaseOrderLine: {
            itemNumberField:    "input[name='PurchLine_ItemId']",
            itemNameField:      "input[name='PurchLine_Name']",
            quantityField:      "input[name='PurchLine_PurchQty']",
            unitField:          "input[name='PurchLine_PurchUnit']",
            unitPriceField:     "input[name='PurchLine_PurchPrice']",
            discountField:      "input[name='PurchLine_LineDisc']",
            netAmountField:     "input[name='PurchLine_LineAmount']",
            siteField:          "input[name='PurchLine_InventSiteId']",
            warehouseField:     "input[name='PurchLine_InventLocationId']",
            deliveryDateField:  "input[name='PurchLine_DeliveryDate']",
            configField:        "input[name='PurchLine_InventDimId_configId']",
            sizeField:          "input[name='PurchLine_InventDimId_InventSizeId']",
            colorField:         "input[name='PurchLine_InventDimId_InventColorId']",
            serialNumberField:  "input[name='PurchLine_SerialNumber']",
            batchNumberField:   "input[name='PurchLine_InventDimId_InventBatchId']",
            // Lines action strip overflow
            moreButton:         "//div[contains(@id,'LineOverviewActionStrip_overflow')][1]",
            purchaseOrderLineButton: "button[name='LineStripPurchLine']",
            equipmentButton:    "//button[@name='LineStripEquipment']",
            createEquipmentMenuItem: "//button[@data-dyn-controlname='CreateEquipmentButton']",
        },

        // ── PO toolbar buttons ───────────────────────────────
        purchaseOrderToolbar: {
            receiveButton:          'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Receive"))',
            invoiceButton:          'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Invoice"))',
            generateButton:         'button[name="buttonUpdatePackingSlip"]',
            confirmButton:          "button[aria-label='Confirm']",
            orderingConfigButton:   "button:has-text('Ordering configuration')",
            workflowButton:         "button[aria-label='Workflow']",
            submitWorkflowButton:   "button[aria-label='Submit']",
            approveWorkflowButton:  "button[aria-label='Approve']",
            delegateWorkflowButton: "button[aria-label='Delegate']",
        },

        // ── Vendor form ──────────────────────────────────────
        // Form: VendTable
        vendor: {
            vendorAccountField: "input[name='VendTable_AccountNum']",
            vendorNameField:    "input[name='DirPartyTable_Name']",
            groupField:         "input[name='VendTable_VendGroup']",
            currencyField:      "input[name='VendTable_Currency']",
            paymentTermsField:  "input[name='VendTable_PaymTermId']",
            paymentMethodField: "input[name='VendTable_PaymMode']",
            taxGroupField:      "input[name='VendTable_TaxGroup']",
            addressField:       "input[aria-label='Primary address']",
            contactField:       "input[aria-label='Primary contact']",
            oneTimeVendorCheck: "input[name='VendTable_OneTimeSupplier']",
        },

        // ── Invoice journal ──────────────────────────────────
        // Form: LedgerJournalTable_VendInvoice
        invoiceJournal: {
            journalNameField:   "input[name='LedgerJournalTable_JournalNum']",
            descriptionField:   "input[name='LedgerJournalTable_Name']",
            linesButton:        "button[aria-label='Lines']",
            // Journal lines
            accountField:       "input[name='LedgerJournalTrans_AccountNum']",
            invoiceDateField:   "input[name='LedgerJournalTrans_TransDate']",
            invoiceField:       "input[name='LedgerJournalTrans_Invoice']",
            amountCreditField:  "input[name='LedgerJournalTrans_AmountCurCredit']",
            amountDebitField:   "input[name='LedgerJournalTrans_AmountCurDebit']",
            offsetAccountField: "input[name='LedgerJournalTrans_OffsetAccountNum']",
            postButton:         "button[aria-label='Post']",
        },

        // ── Product receipt posting dialog ───────────────────
        // Form: PurchEditList  ("Posting product receipt" dialog)
        // Opened via: Receive tab > Generate group > Product receipt
        // ID prefix in DOM: PurchEditLines_{n}_
        // Confirmed from live HTML paste (PurchEditLines_24_* IDs).
        productReceipt: {

            // ── Dialog anchor ──────────────────────────────
            // Scope child locators to this container when multiple dialogs may be open.
            container:  'div.dialog-popup-content:has(div.dialog-caption:text-is("Posting product receipt"))',
            caption:    'div.dialog-caption.mainInstruction',  // text: "Posting product receipt"

            // ── Dialog chrome ──────────────────────────────
            copilotButton:  'button[name="$Dialog-Copilot"]',
            helpButton:     'button[name="$Dialog-HelpButton"]',
            hideButton:     'button[name="$Dialog-HideButton"]',    // hidden by default
            viewFilters:    'button[name="SystemDefinedManageViewFilters"]', // "Standard view" picker

            // ── FastTab: Settings ──────────────────────────
            settingsTabCaption: 'button[aria-label="Settings"]',    // FastTab caption button

            // ── Toolbar (ParametersActions > buttonGroupParameters) ──
            selectButton:       'button[name="Choose"]',                        // "Select" — define filter query
            arrangeButton:      'button[name="buttonReArrange"]',               // "Arrange" — assemble multiple orders (disabled until lines selected)
            printerSetupButton: 'button[name="PrinterSettings"]',               // "Printer setup" — MenuButton flyout
            viewChargesButton:  'button[name="buttonPageParmTableMiscCharges"]', // "View charges"

            // ── Parameters group fields ────────────────────
            // SpecQty combobox — selects which quantity type to post against.
            // Available options (aria-text of each li):
            //   "Receive now quantity" | "Ordered quantity" | "Registered quantity"
            //   "Product receipt quantity" | "Registered quantity and services" | "Invoice quantity"
            quantityTypeField:  'input[name="SpecQty"]',

            // "Posting" toggle — Yes posts to ledger; No = pro forma only.
            postingToggle:      '[data-dyn-controlname="updateNow"] .toggle-box',
            postingCheckbox:    '[data-dyn-controlname="updateNow"] .checkBox',  // alt: role="checkbox"

            // "Print BOM" toggle — label confirmed as "Print BOM" (HTML truncated at element start).
            printBomToggle:     '[data-dyn-controlname="PrintBom"] .toggle-box',
            printBomCheckbox:   '[data-dyn-controlname="PrintBom"] .checkBox',

            // ── Lines / receipt fields ─────────────────────
            // Confirmed from live HTML: id="PurchParmTable_Num_{n}_input", aria-label="Product receipt"
            // No name= attribute on this input — use id* contains pattern (instance numbers vary).
            receiptNumberField: "input[id*='PurchParmTable_Num'][id$='_input']",
            // ⚠ dateField selector not yet confirmed — paste the date input HTML to verify
            dateField:          "input[id*='PurchParmTable_TransDate'][id$='_input']",

            // ── Dialog action buttons ──────────────────────
            okButton:       'button[name="OkButton"]',
            cancelButton:   'button[name="CancelButton"]',
        },

        // ── Vendor invoice form ──────────────────────────────
        // Form: VendEditInvoice (opened via Invoice tab > Invoice button)
        // DataSource: PurchParmTable  (id prefix: VendEditInvoice_{n}_PurchParmTable_*)
        vendorInvoice: {
            // Confirmed from live HTML: id="VendEditInvoice_27_PurchParmTable_Num_input", name="PurchParmTable_Num"
            invoiceNumberField: "input[name='PurchParmTable_Num']",
            // Confirmed from live HTML: id="VendEditInvoice_27_InvoiceDetails_Description_input"
            descriptionField:   "input[name='InvoiceDetails_Description']",
            // ⚠ invoiceDateField name unconfirmed — paste its HTML to verify
            invoiceDateField:   "input[name='PurchParmTable_DocumentDate']",
            // Confirmed from live HTML: data-dyn-controlname="UpdateMatchStatus", name="UpdateMatchStatus"
            updateMatchStatus:  "button[name='UpdateMatchStatus']",
            postButton:         "button[name='OK']",
        },

        // ════════════════════════════════════════════════════
        //  PurchTable — All Purchase Orders detail form
        //  data-dyn-form-name="PurchTable"
        //
        //  DOM facts (confirmed from live HTML):
        //    • Action pane tabs  → div[data-dyn-role="AppBarTab"]
        //    • Ribbon tab button → button.appBarTab-header   (NOT role="tab")
        //    • Tab label text    → span.appBarTab-headerLabel
        //    • Command buttons   → button[name="<data-dyn-controlname>"]
        //    • DropDialog btns   → also button[name="…"] with aria-expanded
        //    • Groups            → div[data-dyn-role="AppBarGroup"][role="group"]
        //
        //  ⚠  HTML was truncated mid-page. Selectors below "Purchase order" tab
        //     are derived from test execution context, not confirmed HTML.
        //     Update each section when you paste the remaining HTML.
        // ════════════════════════════════════════════════════
        purchTable: {

            // ── Form anchors ────────────────────────────────
            form:        'form[data-dyn-form-name="PurchTable"]',
            formClass:   'form.DetailsFormTransaction',

            // ── Message bar ─────────────────────────────────
            // The notification strip beneath the page header.
            // Each severity lives in its own section element.
            messageBar: {
                container:          '[data-dyn-controlname="MessageBar"]',
                infoSection:        '.messageBarSection-Info',
                warningSection:     '.messageBarSection-Warning',
                errorSection:       '.messageBarSection-Error',
                // Scope these to a section: section.locator(sel.ap.purchTable.messageBar.toggleButton)
                toggleButton:       'button[data-dyn-controlname="MessageBarToggle"]',
                closeButton:        'button[data-dyn-controlname="MessageBarClose"]',
                messageList:        'ol.messageBar-holder',
                messageEntry:       'li.messageBar-messageEntry',
                messageText:        'span.messageBar-message',
                detailLink:         'span.messageBar-detailLink',
            },

            // ── Action pane container ───────────────────────
            actionPane: {
                container:  '[data-dyn-controlname="ActionPaneHeader"]',
                toolbar:    '[data-dyn-controlname="ActionPaneHeader"] div.appBar-toolbar',
            },

            // ── System toolbar ──────────────────────────────
            // Always-visible buttons in the top-left strip.
            // name= maps to data-dyn-controlname — locale-stable.
            toolbar: {
                back:       'button[name="SystemDefinedCloseButton"]',       // aria-label="Back", command="PreviousView"
                showList:   'button[name="SystemDefinedShowListButton"]',     // aria-pressed (toggle)
                save:       'button[name="SystemDefinedSaveButton"]',         // keyboard: Alt+S
                new:        'button[name="SystemDefinedNewButton"]',          // command="New", keyboard: Alt+N
                delete:     'button[name="SystemDefinedDeleteButton"]',       // command="DeleteRecord", keyboard: Alt+Del
            },

            // ── System action groups (structural wrappers) ──
            // Useful for scoping overflow-menu checks.
            toolbarGroups: {
                close:      '[data-dyn-controlname="SysCloseGroup"]',
                showList:   '[data-dyn-controlname="SysShowListGroup"]',
                page:       '[data-dyn-controlname="SystemDefinedPage"]',
                prioritized:'[data-dyn-controlname="PrioritizedPage"]',
            },

            // ── Ribbon tab buttons ──────────────────────────
            //
            //  Each tab is: div[data-dyn-role="AppBarTab"]
            //                 └─ button.appBarTab-header   ← click this
            //                      └─ span.appBarTab-headerLabel  ← label
            //                 └─ div.appBar-flyout[role="toolbar"]  ← commands
            //
            //  aria-expanded="false|true" on button indicates flyout state.
            //
            ribbonTab: {
                // Confirmed from live HTML  (data-dyn-controlname values)
                purchaseOrder:       '[data-dyn-controlname="PurchOrder"]  button.appBarTab-header',
                purchase:            '[data-dyn-controlname="Purchase"]    button.appBarTab-header',
                // Confirmed tab headers — no name= attribute on tab header buttons;
                // the _button suffix in IDs comes from the binding template, not the name.
                receive:             'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Receive"))',
                invoice:             'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Invoice"))',

                // Flyout panels (shown when tab is active)
                purchaseOrderFlyout: '[data-dyn-controlname="PurchOrder"]  .appBar-flyout',
                purchaseFlyout:      '[data-dyn-controlname="Purchase"]    .appBar-flyout',

                // Generic factory — :text-is() gives exact match, preventing
                // byLabel('Purchase') from matching 'Purchase order'
                byLabel: (label) =>
                    `button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("${label}"))`,
            },

            // ════════════════════════════════════════════════
            //  "Purchase order" ribbon tab
            //  data-dyn-controlname="PurchOrder"
            //  ⚠ HTML truncated after View group — more groups may exist.
            // ════════════════════════════════════════════════

            // New group  (PurchOrderNew)
            purchOrderNew: {
                group:          '[data-dyn-controlname="PurchOrderNew"]',
                fromSalesOrder: 'button[name="PurchCreateFromSalesorderPurchase"]',
            },

            // Maintain group  (PurchOrderMaintain)
            purchOrderMaintain: {
                group:          '[data-dyn-controlname="PurchOrderMaintain"]',
                requestChange:  'button[name="buttonRequestChange"]',
                cancel:         'button[name="buttonPurchCancel"]',
            },

            // Copy group  (PurchOrderCopy)
            purchOrderCopy: {
                group:          '[data-dyn-controlname="PurchOrderCopy"]',
                fromAll:        'button[name="PurchCopyAllHeader"]',
                fromJournal:    'button[name="PurchCopyJournalHeader"]',
                createMultiple: 'button[name="XAP_MultiCreatePurchTable"]',
            },

            // View group  (PurchOrderView)
            purchOrderView: {
                group:            '[data-dyn-controlname="PurchOrderView"]',
                totals:           'button[name="Totals"]',
                orderClassFilter: 'button[name="XAP_OrderClassFilter"]',   // DropDialogButton
                backorderReview:  'button[name="XAP_BackorderReview2"]',
            },

            // Clean up group  (PurchParmCleanUp)
            purchOrderCleanUp: {
                group:                    '[data-dyn-controlname="PurchParmCleanUp"]',
                cleanUpPurchUpdateHistory: 'button[name="PurchParmCleanUpSingleOrder"]',
            },

            // Add group  (PurchOrderAdd)
            purchOrderAdd: {
                group:              '[data-dyn-controlname="PurchOrderAdd"]',
                // DropDialogButton — opens the ordering configuration drop-dialog
                orderingConfig:     'button[name="AddOrderingConfigurationButton"]',
            },

            // Equipment group  (PurchOrderBuilder)
            purchOrderEquipment: {
                group:              '[data-dyn-controlname="PurchOrderBuilder"]',
                equipmentBuilder:   'button[name="PurchOrderEquipmentBuilder"]',
                consistChanges:     'button[name="XAP_EqConfigLineChange"]',
            },

        // ════════════════════════════════════════════════════
        //  EQUIPMENT BUILDER FORM
        //  Opened via: Purchase order tab > Equipment group > Equipment builder
        //  This is a custom BWE form (XAP_ prefix = extension).
        //
        //  ⚠ ALL selectors below are unconfirmed — paste the form's HTML
        //    on first run so names can be corrected.
        // ════════════════════════════════════════════════════
        equipmentBuilder: {

            // ── Consist (left/top panel) ─────────────────────
            // Grid showing the equipment consist tree:
            //   PO Number
            //   └─ EQC line (Equipment Configuration line)
            //       └─ Components added via "Add line"
            // ⚠ grid container aria-label unconfirmed
            consistGrid:        '[aria-label="Consist"]',
            // Row selector for the EQC line — the line immediately under
            // the PO number row that you highlight before adding components.
            // ⚠ text content unconfirmed — may be EQC, the model code, or blank
            eqcRow:             'tr.grid-row:not([aria-selected="true"])',

            // ── Price list (right/bottom panel) ──────────────
            // Grid listing available reference numbers (parts/components
            // from the price list) that can be added to the EQC line.
            // ⚠ container aria-label unconfirmed
            priceListGrid:      '[aria-label="Price list"]',
            // Checkbox column in each price list row for selecting a reference
            // ⚠ name unconfirmed
            priceListCheckbox:  "input[name='PriceListLine_Selected']",
            // Reference number display field inside each price list row
            // ⚠ name unconfirmed
            referenceNumberField: "input[name='PriceListLine_ReferenceNum']",

            // ── Action buttons ────────────────────────────────
            // "Add line" — copies selected price list reference(s) to the
            // highlighted EQC line in the consist.
            // ⚠ name unconfirmed
            addLineButton:      "button[name='AddLine']",
            // "Close" — closes the Equipment builder without committing
            closeButton:        "button[aria-label='Close']",
            // "OK" — commits the consist data to the PO line
            okButton:           "button[name='OkButton']",
        },

            // Warranty group  (PurchOrderWarranty)
            purchOrderWarranty: {
                group:              '[data-dyn-controlname="PurchOrderWarranty"]',
                generateNumber:     'button[name="GenerateWarrantyOrderNumber"]',
            },

            // Service group  (PurchOrderService)
            purchOrderService: {
                group:              '[data-dyn-controlname="PurchOrderService"]',
                changeSegment:      'button[name="XAP_SvcChangeSegmentOnPO"]',
            },

            // Reservation group  (ReservationGrp)
            purchOrderReservation: {
                group:                  '[data-dyn-controlname="ReservationGrp"]',
                reservation:            'button[name="CopyOfReservation"]',         // Equipment reservation and request
                createReservation:      'button[name="CreateReservation"]',          // Hard reservation
                createReservationRequest: 'button[name="CreateReservationRequest"]', // Soft reservation
            },

            // Import lines group  (ImportLines)
            purchOrderImport: {
                group:       '[data-dyn-controlname="ImportLines"]',
                importLines: 'button[name="XAP_PurchLineCreateCSV"]',
            },

            // Action pane pin button (collapse/expand the ribbon)
            actionPanePin: 'button.appBar-pin',

            // ════════════════════════════════════════════════
            //  "Purchase" ribbon tab
            //  data-dyn-controlname="Purchase"
            //  ⚠ HTML truncated — paste remainder to fill in groups.
            // ════════════════════════════════════════════════

            // Create group  (PurchaseCreate)
            purchaseCreate: {
                group:      '[data-dyn-controlname="PurchaseCreate"]',
                creditNote: 'button[name="PurchCreditNoteHeader"]',
                emr:        'button[name="XAP_EquipmentAddToEMR_PO"]',    // "Add equipment to EMR or create EMR"
            },

            // Charges group  (PurchOrderMiscCharges)
            purchaseCharges: {
                group:              '[data-dyn-controlname="PurchOrderMiscCharges"]',
                maintainCharges:    'button[name="MarkupTrans_HeadingPurchTable"]',
                allocateCharges:    'button[name="AllocateMarkup"]',
                voyageCosts:        'button[name="ITMCostTransHeader"]',
            },

            // Equipment discounts group  (PurchaseEqDiscounts)
            purchaseEqDiscounts: {
                group:                   '[data-dyn-controlname="PurchaseEqDiscounts"]',
                maintainDiscounts:       'button[name="EqPurchDiscountTrans"]',
                allocateDiscount:        'button[name="EqPurchDiscountAllocation"]',
                deleteAllocatedDiscount: 'button[name="EqPurchDiscountAllocationDelete"]',
            },

            // Tax group  (PurchaseTax)
            purchaseTax: {
                group:    '[data-dyn-controlname="PurchaseTax"]',
                salesTax: 'button[name="TaxTransSource"]',
            },

            // Calculate group  (PurchaseCalculate)
            purchaseCalculate: {
                group:               '[data-dyn-controlname="PurchaseCalculate"]',
                multilineDiscount:   'button[name="MultiLineDiscAction"]',
                totalDiscount:       'button[name="EndDiscAction"]',
                supplementaryItems:  'button[name="SuppItemCalc_PurchHeader"]',
                tieredCharges:       'button[name="TieredCharges"]',
            },

            // Prepay group  (PurchasePrepay) — HTML truncated mid-group
            purchasePrepay: {
                group:   '[data-dyn-controlname="PurchasePrepay"]',
                prepay:  'button[name="PrepayPurchTableHeading"]',
                // ⚠ remaining buttons not yet seen — update when HTML available
            },

            // Confirmed actions (from live HTML + test execution)
            purchaseActions: {
                // "Purchase order" tab > Add group
                orderingConfig: 'button[name="AddOrderingConfigurationButton"]',
                // "Purchase" tab flyout — confirmed from live HTML (data-dyn-controlname="buttonConfirm")
                confirm: 'button[name="buttonConfirm"]',
            },

            // ── "Receive" tab ─────────────────────────────────
            // ── "Receive" tab — fully confirmed from live HTML ────────
            receiveTab: {
                tab: 'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Receive"))',

                // Generate group  (ReceiveProcess)
                receiveProcess: {
                    group:                   '[data-dyn-controlname="ReceiveProcess"]',
                    receiptsList:            'button[name="buttonUpdateReceiptsList"]',
                    productReceipt:          'button[name="buttonUpdatePackingSlip"]',
                    intercompanyPickingList: 'button[name="buttonInterCompanySalesFormLetter_Pickinglist"]',
                    proformaReceiptsList:    'button[name="buttonProformaReceiptsList"]',
                    proformaProductReceipt:  'button[name="buttonProformaPackingSlip"]',
                },

                // Delivery group  (ReceiveDelivery)
                receiveDelivery: {
                    group:            '[data-dyn-controlname="ReceiveDelivery"]',
                    shipmentTracking: 'button[name="XAP_ShipmentTrackingMenuItem"]',
                },

                // Journals group  (ReceiveJournals)
                receiveJournals: {
                    group:           '[data-dyn-controlname="ReceiveJournals"]',
                    receiptsList:    'button[name="buttonJournalReceiptsList"]',
                    productReceipt:  'button[name="buttonJournalPackingSlip"]',
                    pickingJournal:  'button[name="buttonOpenPickingJournal"]',
                    arrivalJournal:  'button[name="buttonOpenArrivalJournal"]',
                },

                // WMS group  (WMS)
                wms: {
                    group:          '[data-dyn-controlname="WMS"]',
                    arrivalJournal: 'button[name="XWM_ReceiptJournal"]',
                    pickingJournal: 'button[name="XWM_PickingJournal"]',
                },

                // Landed cost group  (ReceiveLandedCost)
                receiveLandedCost: {
                    group:                    '[data-dyn-controlname="ReceiveLandedCost"]',
                    createLandedCostDocument: 'button[name="CreateLandedCostDocument"]',
                },
            },

            // ── "Invoice" tab — fully confirmed from live HTML ────────
            invoiceTab: {
                tab: 'button.appBarTab-header:has(span.appBarTab-headerLabel:text-is("Invoice"))',

                // Generate group  (InvoiceProcess)
                invoiceProcess: {
                    group:              '[data-dyn-controlname="InvoiceProcess"]',
                    invoice:            'button[name="buttonUpdateInvoice"]',
                    proformaInvoice:    'button[name="buttonProformaInvoice"]',
                    prepaymentInvoice:  'button[name="buttonUpdatePrepayInvoice"]',
                },

                // Bill group  (InvoiceBill)
                invoiceBill: {
                    group:             '[data-dyn-controlname="InvoiceBill"]',
                    paymentSchedule:   'button[name="buttonPaymentSchedule"]',
                    cashFlowForecasts: 'button[name="Cov"]',
                },

                // Settle group  (InvoiceSettle)
                invoiceSettle: {
                    group:            '[data-dyn-controlname="InvoiceSettle"]',
                    openTransactions: 'button[name="VendOpenTrans"]',
                },

                // Introduce group  (InvoiceIntroduce)
                invoiceIntroduce: {
                    group:           '[data-dyn-controlname="InvoiceIntroduce"]',
                    creditInvoicing: 'button[name="buttonCustVendCreditInvoicingHeader"]',
                },

                // Journals group  (InvoiceJournals)
                invoiceJournals: {
                    group:           '[data-dyn-controlname="InvoiceJournals"]',
                    invoice:         'button[name="buttonJournalInvoice"]',
                    pendingInvoices: 'button[name="buttonJournalPendingInvoice"]',
                },
            },
        },

        // ── Payment journal ──────────────────────────────────
        // Form: LedgerJournalTable_VendPaym
        paymentJournal: {
            journalNameField:   "input[name='LedgerJournalTable_JournalNum']",
            linesButton:        "button[aria-label='Lines']",
            accountField:       "input[name='LedgerJournalTrans_AccountNum']",
            dateField:          "input[name='LedgerJournalTrans_TransDate']",
            amountField:        "input[name='LedgerJournalTrans_AmountCurCredit']",
            paymentMethodField: "input[name='LedgerJournalTrans_PaymMode']",
            bankAccountField:   "input[name='LedgerJournalTrans_OffsetAccountNum']",
            generatePaymButton: "button:has-text('Generate payments')",
            postButton:         "button[aria-label='Post']",
        },
    },

    // ════════════════════════════════════════════════════════
    //  ACCOUNTS RECEIVABLE (ar)
    // ════════════════════════════════════════════════════════
    ar: {

        // ── Sales Order header dialog ────────────────────────
        // Form: SalesCreateOrder
        // Note: D365 appends _new to field names in creation dialogs
        // (confirmed from live HTML: name="SalesTable_CustAccount_new").
        // The comma-separated selector matches both the dialog and the edit form.
        salesOrder: {
            customerField:          "input[name='SalesTable_CustAccount_new'], input[name='SalesTable_CustAccount']",
            customerNameField:      "input[name='SalesTable_SalesName']",
            currencyField:          "input[name='SalesTable_CurrencyCode']",
            siteField:              "input[name='SalesTable_InventSiteId']",
            warehouseField:         "input[name='SalesTable_InventLocationId']",
            deliveryDateField:      "input[name='SalesTable_ShippingDateRequested']",
            paymentTermsField:      "input[name='SalesTable_PaymTermId']",
            salesOrderTypeField:    "input[name='SalesTable_SalesType']",
            purchaseOrderField:     "input[name='SalesTable_PurchOrderFormNum']",
            priceGroupField:        "input[name='SalesTable_PriceGroupId']",
            // ⚠ names unconfirmed — paste the dialog HTML to verify
            orderReasonField:       "input[name='SalesTable_OrderReasonRecId_OrderReasonName']",
            priorityField:          "input[name='SalesTable_OrderPriorityRecId_OrderPriorityName']",
            needByDateField:        "input[name='SalesTable_SmartSourcingNeedByDate']",
            
        },

        // ── Sales Order lines ────────────────────────────────
        salesOrderLine: {
            itemNumberField:    "input[name='SalesLine_ItemId']",
            itemNameField:      "input[name='SalesLine_Name']",
            quantityField:      "input[name='SalesLine_SalesQty']",
            unitField:          "input[name='SalesLine_SalesUnit']",
            unitPriceField:     "input[name='SalesLine_SalesPrice']",
            discountField:      "input[name='SalesLine_LineDisc']",
            discountPctField:   "input[name='SalesLine_LineDiscPct']",
            netAmountField:     "input[name='SalesLine_LineAmount']",
            siteField:          "input[name='SalesLine_InventSiteId']",
            warehouseField:     "input[name='SalesLine_InventLocationId']",
            deliveryDateField:  "input[name='SalesLine_ShippingDateRequested']",
            configField:        "input[name='SalesLine_InventDimId_configId']",
            sizeField:          "input[name='SalesLine_InventDimId_InventSizeId']",
            colorField:         "input[name='SalesLine_InventDimId_InventColorId']",
            serialNumberField:  "input[name='SalesLine_SerialNumber']",
            batchNumberField:   "input[name='SalesLine_InventDimId_InventBatchId']",
            // Line action strip — "Inventory" menu button (confirmed name= from live DOM)
            inventoryButton:    "button[name='ButtonLineInventory']",
            // Sub-menu items inside the Inventory flyout (confirmed from live DOM)
            reservationButton:      "button[name='buttonLineInventReservation']",
            // Item availability — direct button in lines toolbar (no Inventory flyout needed)
            itemAvailabilityButton: "button[name='XAP_ItemSearchDirectAccess']",
            // Line details sub-tab — Price and discount
            // ⚠ aria-label unconfirmed
            priceDiscountTab:       "button[aria-label='Price and discount']",
            // Marketing program field on Price and discount tab
            // ⚠ name unconfirmed
            marketingProgramField:  "input[name='SalesLine_MarketingProgramId']",
        },

        // ── SO action pane tabs and toolbar buttons ──────────
        salesOrderToolbar: {
            pickingListButton:      "button:has-text('Picking list')",
            packingSlipButton:      "button:has-text('Packing slip')",
            invoiceButton:          "button[aria-label='Invoice']",
            confirmButton:          "button[aria-label='Confirm sales order']",
            workflowButton:         "button[aria-label='Workflow']",
            // Action pane tabs
            salesOrderTab:          "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Sales order'))",
            sellTab:                "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Sell'))",
            pickAndPackTab:         "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Pick and pack'))",
            // Sell tab — Generate group
            // ⚠ name unconfirmed
            confirmSOButton:        "button[name='buttonUpdateConfirm']",
            // Sell tab — Trade agreements group > Apply marketing program
            // ⚠ name unconfirmed — paste Sell tab HTML to verify
            applyMarketingProgramBtn: "button[name='ApplyMarketingProgram']",
            // Sell tab — Price tracking button (confirmed name= from live DOM)
            priceTrackingButton:    "button[name='XAP_PriceTracking']",
            // Sales order tab — Backorder review button (confirmed name= from live DOM)
            backorderReviewButton:  "button[name='XAP_BackorderReview2']",
            // Pick and pack tab — Express picking journal (confirmed name= from live DOM)
            expressPickingJournalBtn: "button[name='XAP_ExpressPickingJournal']",
            // SO header fields
            documentStatusField:    "input[name='SalesTable_DocumentStatus']",
        },

        // ── Reservation form ─────────────────────────────────
        // Opened via: SO line > Inventory > Maintain > Reservation
        // ⚠ All selectors unconfirmed — paste the form HTML to verify
        reservation: {
            // Reserved physical quantity on the first line
            reservedPhysicalField:  "input[aria-label='Reserved physical']",
            // Total available
            availableField:         "input[aria-label='Available physical']",
            reserveAllButton:       "button[aria-label='Reserve all']",
            closeButton:            "button[aria-label='Close']",
        },

        // ── Item availability form ────────────────────────────
        // Opened via: SO line > Inventory > Parts > Item availability
        // ⚠ All selectors unconfirmed
        itemAvailability: {
            closeButton:            "button[aria-label='Close']",
        },

        // ── Apply marketing program dialog ───────────────────
        // Opened via: Sell tab > Trade agreements > Apply marketing program
        // ⚠ All selectors unconfirmed
        marketingProgram: {
            dialog:         'div.dialog-popup-content',
            // Row in the program grid — matched by program name text
            programRow:     (name) => `tr:has-text("${name}")`,
            okButton:       "button[name='OkButton']",
        },

        // ── Backorder review form ─────────────────────────────
        // Opened via: Sales order tab > XAP_BackorderReview2
        // This is a BWE custom form (XAP_ prefix).
        // All field names confirmed from live DOM inspection.
        backorderReview: {
            profileField:           "input[name='Ship_Profile']",
            shipInField:            "input[name='Ship_ShipIn']",
            shipOutField:           "input[name='Ship_ShipOut']",
            orderReasonNameField:   "input[aria-label='Order reason name']",
            // "Backorder" action pane tab — no name= attribute, identified by ID suffix pattern
            backorderButton:        "button[id*='BackorderReview'][id$='_ActionPaneTab_button']",
            approveButton:          "button[name='Approve']",
            closeButton:            "button[name='SystemDefinedCloseButton']",
        },

        // ── Customer form ────────────────────────────────────
        // Form: CustTable
        customer: {
            customerAccountField:   "input[name='CustTable_AccountNum']",
            customerNameField:      "input[name='DirPartyTable_Name']",
            groupField:             "input[name='CustTable_CustGroup']",
            currencyField:          "input[name='CustTable_Currency']",
            paymentTermsField:      "input[name='CustTable_PaymTermId']",
            paymentMethodField:     "input[name='CustTable_PaymMode']",
            creditLimitField:       "input[name='CustTable_CreditMax']",
            taxGroupField:          "input[name='CustTable_TaxGroup']",
            salesTaxGroupField:     "input[name='CustTable_LineTaxGroup']",
            priceGroupField:        "input[name='CustTable_PriceGroup']",
        },

        // ── Free text invoice ────────────────────────────────
        // Form: CustFreeInvoice
        freeTextInvoice: {
            customerField:      "input[name='CustInvoiceTable_InvoiceAccount']",
            invoiceDateField:   "input[name='CustInvoiceTable_InvoiceDate']",
            dueDateField:       "input[name='CustInvoiceTable_DueDate']",
            currencyField:      "input[name='CustInvoiceTable_CurrencyCode']",
            descriptionField:   "input[name='CustInvoiceLines_Description']",
            ledgerAccountField: "input[name='CustInvoiceLines_MainAccountId']",
            quantityField:      "input[name='CustInvoiceLines_Qty']",
            unitPriceField:     "input[name='CustInvoiceLines_UnitPrice']",
            taxGroupField:      "input[name='CustInvoiceLines_TaxGroup']",
            postButton:         "button[aria-label='Post']",
        },

        // ── Customer payment journal ─────────────────────────
        customerPayment: {
            journalNameField:   "input[name='LedgerJournalTable_JournalNum']",
            linesButton:        "button[aria-label='Lines']",
            accountField:       "input[name='LedgerJournalTrans_AccountNum']",
            dateField:          "input[name='LedgerJournalTrans_TransDate']",
            amountField:        "input[name='LedgerJournalTrans_AmountCurDebit']",
            paymentMethodField: "input[name='LedgerJournalTrans_PaymMode']",
            settleButton:       "button:has-text('Settle transactions')",
            postButton:         "button[aria-label='Post']",
        },
    },

    // ════════════════════════════════════════════════════════
    //  PROCUREMENT & SOURCING (proc)
    // ════════════════════════════════════════════════════════
    proc: {

        // ── Purchase Requisition ─────────────────────────────
        // Form: PurchReqTable
        purchaseRequisition: {
            nameField:          "input[name='PurchReqTable_Name']",
            requesterField:     "input[name='PurchReqTable_RequisitionerID']",
            businessJustField:  "input[name='PurchReqTable_BusinessJustification']",
            requestedDateField: "input[name='PurchReqTable_RequestedDate']",
            // Requisition lines
            itemNumberField:    "input[name='PurchReqLine_ItemId']",
            itemNameField:      "input[name='PurchReqLine_ItemName']",
            quantityField:      "input[name='PurchReqLine_Qty']",
            unitField:          "input[name='PurchReqLine_Unit']",
            unitPriceField:     "input[name='PurchReqLine_UnitPrice']",
            vendorField:        "input[name='PurchReqLine_VendAccount']",
            siteField:          "input[name='PurchReqLine_InventSiteId']",
            warehouseField:     "input[name='PurchReqLine_InventLocationId']",
            addLineButton:      "button[aria-label='Add line']",
            submitButton:       "button[aria-label='Submit']",
        },

        // ── Request for Quotation ────────────────────────────
        // Form: PurchRFQCaseTable
        rfq: {
            titleField:         "input[name='PurchRFQCaseTable_Title']",
            rfqTypeField:       "input[name='PurchRFQCaseTable_PurchRFQType']",
            expiryDateField:    "input[name='PurchRFQCaseTable_ExpiryDateTime']",
            deliveryDateField:  "input[name='PurchRFQCaseTable_DeliveryDate']",
            siteField:          "input[name='PurchRFQCaseTable_InventSiteId']",
            warehouseField:     "input[name='PurchRFQCaseTable_InventLocationId']",
            // RFQ lines
            itemNumberField:    "input[name='PurchRFQLine_ItemId']",
            quantityField:      "input[name='PurchRFQLine_PurchQty']",
            addVendorButton:    "button:has-text('Add vendor')",
            sendButton:         "button[aria-label='Send']",
            acceptButton:       "button[aria-label='Accept']",
            rejectButton:       "button[aria-label='Reject']",
        },

        // ── Purchase Agreement ────────────────────────────────
        // Form: AgreementTableListPage_Purch
        purchaseAgreement: {
            vendorField:            "input[name='AgreementHeader_AccountNum']",
            agreementClassField:    "input[name='AgreementHeader_AgreementClassification_RecId']",
            effectiveDateField:     "input[name='AgreementHeader_EffectiveDate']",
            expirationDateField:    "input[name='AgreementHeader_ExpirationDate']",
            defaultCommitmentField: "input[name='AgreementHeader_DefaultCommitment']",
            statusField:            "input[aria-label='Status']",
            confirmButton:          "button[aria-label='Confirm']",
            createReleaseButton:    "button:has-text('Create release order')",
        },
    },

    // ════════════════════════════════════════════════════════
    //  INVENTORY MANAGEMENT (inv)
    // ════════════════════════════════════════════════════════
    inv: {

        // ── Item / Product form ──────────────────────────────
        // Form: InventTable
        item: {
            itemNumberField:        "input[name='InventTable_ItemId']",
            itemNameField:          "input[name='InventTable_NameAlias']",
            searchNameField:        "input[name='InventTable_NameAlias']",
            itemGroupField:         "input[name='InventTable_ItemGroupId']",
            itemTypeField:          "input[name='InventTable_ItemType']",
            storageGroupField:      "input[name='InventTable_DimGroupId']",
            trackingGroupField:     "input[name='InventTable_TrackingDimGroup']",
            purchUnitField:         "input[name='UnitOfMeasure_Symbol_Purch']",
            salesUnitField:         "input[name='UnitOfMeasure_Symbol_Sales']",
            inventUnitField:        "input[name='UnitOfMeasure_Symbol_Invent']",
            purchPriceField:        "input[name='InventTableModule_Price_Purch']",
            salesPriceField:        "input[name='InventTableModule_Price_Sales']",
            netWeightField:         "input[name='InventTable_NetWeight']",
            grossWeightField:       "input[name='InventTable_GrossWeight']",
            volumeField:            "input[name='InventTable_Volume']",
            productTypeField:       "input[name='EcoResProduct_ProductType']",
        },

        // ── On-hand inquiry ──────────────────────────────────
        // Form: InventOnHand
        onHand: {
            itemNumberField:    "input[name='InventDim_ItemId']",
            siteField:          "input[name='InventDim_InventSiteId']",
            warehouseField:     "input[name='InventDim_InventLocationId']",
            batchField:         "input[name='InventDim_InventBatchId']",
            serialField:        "input[name='InventDim_InventSerialId']",
            availPhysicalCol:   "//div[@data-dyn-field='AvailPhysical']",
            onOrderCol:         "//div[@data-dyn-field='OnOrder']",
        },

        // ── Inventory adjustment journal ─────────────────────
        // Form: InventJournalTable_Movement
        adjustmentJournal: {
            journalNameField:   "input[name='InventJournalTable_JournalNameId']",
            descriptionField:   "input[name='InventJournalTable_Description']",
            linesButton:        "button[aria-label='Lines']",
            // Journal lines
            itemNumberField:    "input[name='InventJournalTrans_ItemId']",
            dateField:          "input[name='InventJournalTrans_TransDate']",
            quantityField:      "input[name='InventJournalTrans_Qty']",
            unitField:          "input[name='InventJournalTrans_Unit']",
            siteField:          "input[name='InventJournalTrans_InventSiteId']",
            warehouseField:     "input[name='InventJournalTrans_InventLocationId']",
            costPriceField:     "input[name='InventJournalTrans_CostAmount']",
            validateButton:     "button[aria-label='Validate']",
            postButton:         "button[aria-label='Post']",
        },

        // ── Transfer order ───────────────────────────────────
        // Form: InventTransferTableListPage
        transferOrder: {
            fromWarehouseField: "input[name='InventTransferTable_InventLocationIdFrom']",
            toWarehouseField:   "input[name='InventTransferTable_InventLocationIdTo']",
            fromSiteField:      "input[name='InventTransferTable_InventSiteIdFrom']",
            toSiteField:        "input[name='InventTransferTable_InventSiteIdTo']",
            shippingDateField:  "input[name='InventTransferTable_ShipDate']",
            receiveDateField:   "input[name='InventTransferTable_ReceiveDate']",
            // Transfer lines
            itemNumberField:    "input[name='InventTransferLine_ItemId']",
            transferQtyField:   "input[name='InventTransferLine_QtyTransfer']",
            shipNowButton:      "button:has-text('Ship now')",
            receiveNowButton:   "button:has-text('Receive now')",
        },

        // ── Quality order ────────────────────────────────────
        // Form: InventQualityOrderTable
        qualityOrder: {
            referenceTypeField: "input[name='InventQualityOrderTable_RefType']",
            itemNumberField:    "input[name='InventQualityOrderTable_ItemId']",
            siteField:          "input[name='InventQualityOrderTable_InventSiteId']",
            warehouseField:     "input[name='InventQualityOrderTable_InventLocationId']",
            quantityField:      "input[name='InventQualityOrderTable_Qty']",
            testGroupField:     "input[name='InventQualityOrderTable_TestGroupId']",
            validateButton:     "button[aria-label='Validate']",
        },
    },

    // ════════════════════════════════════════════════════════
    //  SALES & MARKETING (sales)
    // ════════════════════════════════════════════════════════
    sales: {

        // ── Sales Quotation ──────────────────────────────────
        // Form: SalesQuotationTable
        quotation: {
            customerField:          "input[name='SalesQuotationTable_CustAccount']",
            quotationTypeField:     "input[name='SalesQuotationTable_QuotationType']",
            expiryDateField:        "input[name='SalesQuotationTable_ExpireDate']",
            deliveryDateField:      "input[name='SalesQuotationTable_DeliveryDate']",
            currencyField:          "input[name='SalesQuotationTable_CurrencyCode']",
            contactField:           "input[name='SalesQuotationTable_ContactPersonId']",
            // Header read fields
            quotationIdField:       "input[name='SalesQuotationTable_QuotationId']",
            documentStatusField:    "input[name='SalesQuotationTable_DocumentStatus']",
            // Quotation lines
            itemNumberField:        "input[name='SalesQuotationLine_ItemId']",
            quantityField:          "input[name='SalesQuotationLine_SalesQty']",
            unitPriceField:         "input[name='SalesQuotationLine_SalesPrice']",
            discountField:          "input[name='SalesQuotationLine_LineDisc']",
            // "Convert to sales order" boolean column in the lines grid
            // ⚠ name unconfirmed — paste the checkbox cell HTML if this times out
            convertToSOCheckbox:    "input[name='SalesQuotationLine_CreateSalesOrder']",
            // Action pane — Follow up tab
            followUpTab:            "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Follow up'))",
            // Confirm button inside the Follow up flyout (scoped to any open flyout)
            // ⚠ name unconfirmed — may need button[name='buttonConfirm'] if aria-label differs
            followUpConfirmButton:  ".appBar-flyout button[aria-label='Confirm']",
            // Reason code dialog (opens when you click Follow up > Confirm)
            // ⚠ field name unconfirmed — paste the dialog HTML if it times out
            reasonCodeField:        "input[name='ReasonTableRef_ReasonCode']",
            // Legacy / other actions
            sendButton:             "button[aria-label='Send quotation']",
            confirmButton:          "button[aria-label='Confirm']",
            convertToSOButton:      "button:has-text('Create order')",
        },

        // ── Sales Agreement ──────────────────────────────────
        // Form: AgreementTableListPage_Sales
        salesAgreement: {
            customerField:          "input[name='AgreementHeader_AccountNum']",
            agreementClassField:    "input[name='AgreementHeader_AgreementClassification_RecId']",
            effectiveDateField:     "input[name='AgreementHeader_EffectiveDate']",
            expirationDateField:    "input[name='AgreementHeader_ExpirationDate']",
            defaultCommitmentField: "input[name='AgreementHeader_DefaultCommitment']",
            confirmButton:          "button[aria-label='Confirm']",
            createReleaseButton:    "button:has-text('Create release order')",
        },

        // ── Campaign ─────────────────────────────────────────
        // Form: smmCampaignTable
        campaign: {
            campaignIdField:    "input[name='smmCampaignTable_CampaignId']",
            nameField:          "input[name='smmCampaignTable_Description']",
            typeField:          "input[name='smmCampaignTable_CampaignTypeId']",
            startDateField:     "input[name='smmCampaignTable_StartDate']",
            endDateField:       "input[name='smmCampaignTable_EndDate']",
            ownerField:         "input[name='smmCampaignTable_EmplId']",
            statusField:        "input[aria-label='Status']",
            activateButton:     "button[aria-label='Activate']",
        },

        // ── Prospect / Business Relation ──────────────────────
        // Form: smmBusRelTable
        prospect: {
            nameField:          "input[name='DirPartyTable_Name']",
            typeField:          "input[name='smmBusRelTable_BusRelTypeId']",
            segmentField:       "input[name='smmBusRelTable_SegmentId']",
            subsegmentField:    "input[name='smmBusRelTable_SubSegmentId']",
            responsibleField:   "input[name='smmBusRelTable_EmplId']",
            convertButton:      "button:has-text('Convert to customer')",
        },

        // ── Price / Discount  ─────────────────────────────────
        // Form: PriceDiscTable (Trade agreements)
        tradeAgreement: {
            relationField:      "input[name='PriceDiscTable_Relation']",
            accountCodeField:   "input[name='PriceDiscTable_AccountCode']",
            accountRelField:    "input[name='PriceDiscTable_AccountRelation']",
            itemCodeField:      "input[name='PriceDiscTable_ItemCode']",
            itemRelField:       "input[name='PriceDiscTable_ItemRelation']",
            fromDateField:      "input[name='PriceDiscTable_FromDate']",
            toDateField:        "input[name='PriceDiscTable_ToDate']",
            amountField:        "input[name='PriceDiscTable_Amount']",
            postButton:         "button[aria-label='Post']",
        },
    },

    // ════════════════════════════════════════════════════════
    //  WORKFLOW  (shared across all modules)
    // ════════════════════════════════════════════════════════
    workflow: {
        workflowButton:         "button[aria-label='Workflow']",
        submitButton:           "button[aria-label='Submit']",
        approveButton:          "button[aria-label='Approve']",
        rejectButton:           "button[aria-label='Reject']",
        recallButton:           "button[aria-label='Recall']",
        delegateButton:         "button[aria-label='Delegate']",
        commentField:           "textarea[aria-label='Comment']",
        workflowStatusField:    "input[aria-label='Workflow status']",
        historyButton:          "button:has-text('View history')",
    },

    // ════════════════════════════════════════════════════════
    //  DIMENSION FIELDS  (financial dimensions — used everywhere)
    //
    //  D365 DEC IDs follow the pattern:
    //    {pagePrefix}_DimensionEntryControl{Context}_DECValue_{DimName}_input
    //
    //  Context is "Header" for PO header dims and "Line" for line-details dims.
    //  Always use the specific header/line sub-object so the selector does NOT
    //  accidentally match the hidden sibling context (which causes waitFor to
    //  time out because the wrong — hidden — element is resolved first).
    // ════════════════════════════════════════════════════════
    dimensions: {

        // ── Header financial dimensions (DEC on PO Header view) ──────────
        header: {
            costCentreField:    "input[id*='DimensionEntryControlHeader_DECValue_CostCenter_input']",
            equipmentField:     "input[id*='DimensionEntryControlHeader_DECValue_Equipment_input']",
            divisionField:      "input[id*='DimensionEntryControlHeader_DECValue_Division_input']",
            businessUnitField:  "input[id*='DimensionEntryControlHeader_DECValue_BusinessUnit_input']",
            departmentField:    "input[id*='DimensionEntryControlHeader_DECValue_Department_input']",
            projectField:       "input[id*='DimensionEntryControlHeader_DECValue_Project_input']",
            workerField:        "input[id*='DimensionEntryControlHeader_DECValue_Worker_input']",
        },

        // ── Line financial dimensions (DEC on Line details tab) ──────────
        line: {
            costCentreField:    "input[id*='DimensionEntryControlLine_DECValue_CostCenter_input']",
            equipmentField:     "input[id*='DimensionEntryControlLine_DECValue_Equipment_input']",
            divisionField:      "input[id*='DimensionEntryControlLine_DECValue_Division_input']",
            businessUnitField:  "input[id*='DimensionEntryControlLine_DECValue_BusinessUnit_input']",
            departmentField:    "input[id*='DimensionEntryControlLine_DECValue_Department_input']",
            projectField:       "input[id*='DimensionEntryControlLine_DECValue_Project_input']",
            workerField:        "input[id*='DimensionEntryControlLine_DECValue_Worker_input']",
        },

        // ── Generic fallback (matches both contexts — avoid in new code) ──
        businessUnitField:  "input[id*='DECValue_BusinessUnit_input']",
        costCentreField:    "input[id*='DECValue_CostCenter_input']",
        departmentField:    "input[id*='DECValue_Department_input']",
        divisionField:      "input[id*='DECValue_Division_input']",
        equipmentField:     "input[id*='DECValue_Equipment_input']",
        projectField:       "input[id*='DECValue_Project_input']",
        workerField:        "input[id*='DECValue_Worker_input']",
    },

    // ════════════════════════════════════════════════════════
    //  FAST TABS  (collapsible sections — generic helpers)
    // ════════════════════════════════════════════════════════
    fastTab: {
        // XPath for a collapsible FastTab header by its visible label.
        // Usage: await page.locator(sel.fastTab.header('General')).click();
        header: (name) => `//div[@data-dyn-form-section-state][.//span[normalize-space()='${name}']]`,
        /**
         * Returns a locator string for a tab panel by its tab label.
         * Usage: await page.getByRole('tabpanel', { name: 'Lines' })
         */
        panel:  (name) => `[role='tabpanel'][aria-label='${name}']`,
    },

    // ════════════════════════════════════════════════════════
    //  DIALOGS  (D365 popup/slide-in dialog patterns)
    //
    //  Usage pattern:
    //    const dlg = page.locator(sel.dialogs.container)
    //                    .filter({ hasText: sel.dialogs.titles.updateOrderLines });
    //    await dlg.locator(sel.dialogs.okButton).click();
    //
    //  Buttons are identified by data-dyn-controlname which is stable across
    //  D365 updates — NOT by aria-label or text, which can vary by locale.
    // ════════════════════════════════════════════════════════
    dialogs: {
        container:      'div.dialog-popup-content',
        caption:        'div.dialog-caption.mainInstruction',
        // name="OkButton" / name="CancelButton" are the native HTML attributes
        // on these buttons (set via D365 attr binding from $data.Name).
        // data-dyn-controlname is the same value but name is simpler to select.
        okButton:       'button[name="OkButton"]',
        cancelButton:   'button[name="CancelButton"]',
        titles: {
            updateOrderLines:           'Update order lines',
            importPurchaseOrderLines:   'Import purchase order lines',
        },
    },
};

// ── Named exports (backwards-compatible aliases) ─────────────────────────────
const commonSelectors           = sel.common;
const purchaseOrderSelectors    = sel.ap.purchaseOrder;
const poSelectors               = sel.ap.purchaseOrder;
const salesOrderSelectors       = sel.ar.salesOrder;
const customerSelectors         = sel.ar.customer;
const inventorySelectors        = sel.inv.item;
const navMenuItems              = sel.nav;

module.exports = {
    sel,                        // ← primary export: use this
    commonSelectors,            // backwards compat
    purchaseOrderSelectors,     // backwards compat
    poSelectors,                // backwards compat
    salesOrderSelectors,
    customerSelectors,
    inventorySelectors,
    navMenuItems,
};
