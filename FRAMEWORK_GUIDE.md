# D365 Test Automation Framework — Team Guide

## Overview

This framework is built on [Playwright](https://playwright.dev) and follows the **Page Object Model (POM)** pattern, extended with D365-specific helpers for Finance & Operations. It handles overlay guards, SPA waits, lookup fields, grid interactions, AAD login (including MFA), and session caching automatically.

---

## Folder structure

```
├── pages/
│   ├── BasePage.js                  ← All D365 primitives (inherited by every page)
│   ├── LoginPage.js                 ← AAD / Microsoft login with MFA loop
│   ├── D365NavigationPage.js        ← directUrl() and menuPath() helpers
│   ├── SalesOrderPage.js            ← AR — Sales Order list + creation dialog
│   ├── SalesOrderDetailsPage.js     ← AR — Sales Order detail form + lines
│   ├── SalesQuotationDetailsPage.js ← AR — Sales Quotation → SO confirmation
│   ├── PurchaseOrderPage.js         ← AP — Purchase Order list + creation dialog
│   ├── PurchaseOrderDetailsPage.js  ← AP — Purchase Order detail form + lines
│   └── EquipmentBuilderPage.js      ← AP — BWE Equipment Builder form
│
├── components/
│   ├── Lookup.js                    ← Typeahead / lookup fields
│   ├── Grid.js                      ← Data grid helpers
│   ├── Dialog.js                    ← Modal dialogs
│   └── Toolbar.js                   ← Action strip buttons
│
├── fixtures/
│   └── frameworkFixtures.js         ← Playwright fixtures — import from here in every spec
│
├── selectors/
│   └── d365Selectors.js             ← Single master selector library (sel.ap.*, sel.ar.*, …)
│
├── tests/
│   ├── createPO.spec.js             ← AP — Create Purchase Order (ALM-001)
│   ├── createPO_EQM.spec.js         ← AP — EQM Purchase Order + invoice workflow
│   ├── confirmQuotation.spec.js     ← AR — Confirm quotation → Sales Order (ALM-003)
│   ├── BWE_5098_Create_PO_new_equipment.spec.js  ← AP — New equipment PO via Equipment Builder
│   └── BWE_CreateSO_FullLifecycle.spec.js        ← AR — Full SO lifecycle
│
├── test-data/
│   ├── purchaseOrderData.json
│   ├── salesOrderData.json
│   ├── createPO_EQM_data.json
│   ├── confirmQuotation_data.json
│   ├── BWE_5098_data.json
│   └── BWE_CreateSO_data.json
│
├── utils/
│   ├── Logger.js                    ← Step logging (Logger.step / Logger.success)
│   ├── waits.js                     ← Low-level wait helpers
│   ├── retry.js                     ← Generic retry wrapper
│   └── stepDictionary.js            ← Human-readable step descriptions
│
├── reporters/
│   ├── managementReporter.js        ← HTML management report + Gmail email on run end
│   └── almReporter.js               ← ALM-compatible results JSON
│
├── global-setup.js                  ← One-time login; caches session to .auth/session.json
└── playwright.config.js             ← Projects, reporters, storageState wired up here
```

---

## Writing a new test — quickstart

### 1. Create a page object for your module

```js
// pages/MyModulePage.js
const { BasePage } = require('./BasePage');
const { sel }      = require('../selectors/d365Selectors');

class MyModulePage extends BasePage {

    async createRecord(data) {
        await this.safeClick(
            this.page.locator(sel.common.newButton),
            'New button'
        );
        await this.waitForPageStable();
        // fill fields using this.fill(), this.fillCombobox(), Lookup, …
    }
}

module.exports = { MyModulePage };
```

### 2. Add selectors to d365Selectors.js

All selectors live in one file as a single `sel` object. Add a new sub-object for your module:

```js
// Inside selectors/d365Selectors.js  →  sel object
myModule: {
    myField: "input[name='MyTable_MyField']",
    myButton: "button[name='MyButton']",
},
```

> **D365 creation-dialog rule**: fields in the "New …" dialog append `_new` to the name attribute.
> Use a comma-separated fallback to cover both contexts:
> ```js
> customerField: "input[name='SalesTable_CustAccount_new'], input[name='SalesTable_CustAccount']",
> ```

### 3. Register the fixture in frameworkFixtures.js

```js
// fixtures/frameworkFixtures.js
const { MyModulePage } = require('../pages/MyModulePage');

const test = base.extend({
    // … existing fixtures …
    myPage: async ({ page }, use) => {
        await use(new MyModulePage(page));
    },
});
```

### 4. Write your spec

```js
// tests/myFeature.spec.js
const { test, expect } = require('../fixtures/frameworkFixtures');
const data = require('../test-data/myFeature_data.json');

test.describe('My Module', () => {
    test('Do something — ALM-050', async ({ loginPage, navigation, myPage }) => {
        await loginPage.login(process.env.D365_USERNAME, process.env.D365_PASSWORD);
        await navigation.directUrl('MyListPageMenuItemId');
        await myPage.createRecord(data);
    });
});
```

That's it. Login, navigation, waits, retries, and overlay handling are all taken care of.

---

## Session management

Login is expensive. `global-setup.js` runs once before the test suite, logs in with a visible browser (so MFA prompts can be handled), and saves cookies + localStorage to `.auth/session.json`. All test contexts load this file via `storageState` in `playwright.config.js`, so individual tests start already authenticated.

**Refresh the session manually** when it expires (default TTL: 8 hours):

```bash
# Delete stale session then re-run global-setup
node -e "require('./global-setup.js')()"
```

The browser window opens visibly. If Microsoft prompts for security registration, dismiss it ("Skip for now" / "Not now"), then D365 will load and the session is saved automatically.

The `LoginPage.login()` method also handles re-login gracefully inside tests — if the storageState is still valid it detects D365 immediately and returns; if not, it runs the full credential + MFA flow.

---

## BasePage helpers reference

Every page object inherits these from `BasePage`:

| Method | Purpose |
|--------|---------|
| `safeClick(locator, description)` | Click with overlay guard + 3 retries + backoff |
| `fill(locator, value)` | Wait for visibility then fill |
| `fillCombobox(ariaLabel, value)` | Open → fill D365 typeahead / combobox by aria-label |
| `selectDropdownOption(pattern)` | Click a visible dropdown option |
| `selectRowCheckbox(rowPattern)` | Select grid row checkbox via keyboard |
| `insertGridColumn(fieldName, rowPattern, label)` | Full "Grid options → Insert columns" flow |
| `waitForPageStable()` | DOM load + spinner wait + stabilisation delay |
| `waitForLoading({ selector, timeout })` | Full load lifecycle |
| `waitForBlockingOverlay()` | Wait for `#ShellBlockingDiv` to hide |
| `captureError(path)` | Screenshot on failure (non-fatal) |

### Tuning timeouts per LOB

Override the constants in your page object's constructor if your forms are slower:

```js
class MySlowModulePage extends BasePage {
    constructor(page) {
        super(page);
        this.ELEMENT_VISIBILITY_TIMEOUT = 40000;  // default: 25000
        this.STABILIZATION_DELAY        = 2500;   // default: 1500
    }
}
```

---

## Selectors reference

```js
const { sel } = require('../selectors/d365Selectors');

// Navigate to a module list page:
await navigation.directUrl(sel.nav.ap.allPurchaseOrders);   // 'PurchTableListPage'
await navigation.directUrl(sel.nav.ar.allSalesOrders);       // 'SalesTableListPage'

// Common buttons (work everywhere):
sel.common.newButton        // "+ New"
sel.common.saveButton       // "Save"
sel.common.okButton         // "OK" in dialogs
sel.common.deleteButton     // "Delete"

// Module-specific:
sel.ap.purchaseOrder.*      // AP purchase order header fields
sel.ap.purchaseOrderLine.*  // AP line fields
sel.ap.purchTable.equipmentBuilder.*  // Equipment Builder form
sel.ar.salesOrder.*         // AR sales order header fields
sel.ar.salesOrderLine.*     // AR SO line fields
sel.ar.salesOrderToolbar.*  // AR SO action pane tabs & buttons
sel.ar.salesQuotation.*     // Sales Quotation fields
```

> **Action-pane tabs** use this pattern:
> ```js
> "button.appBarTab-header:has(span.appBarTab-headerLabel:text-is('Sell'))"
> ```

---

## Navigation

Prefer `directUrl()` over `menuPath()` — it is faster and avoids nav-pane flakiness.

```js
// Fast — recommended for all automated tests
await navigation.directUrl('PurchTableListPage');
await navigation.directUrl('SalesTableListPage');
await navigation.directUrl('SalesQuotationTable');

// UI-driven — useful for smoke / nav tests
await navigation.menuPath('Accounts payable', 'All purchase orders');
```

---

## Existing tests

| Spec file | Module | ALM ID | What it covers |
|-----------|--------|--------|----------------|
| `createPO.spec.js` | AP | ALM-001 | Create Purchase Order |
| `createPO_EQM.spec.js` | AP | — | EQM PO with invoice workflow |
| `confirmQuotation.spec.js` | AR | ALM-003 | Confirm quotation → Sales Order |
| `BWE_5098_Create_PO_new_equipment.spec.js` | AP | BWE-5098 | New equipment PO via Equipment Builder |
| `BWE_CreateSO_FullLifecycle.spec.js` | AR | — | Full SO lifecycle: create, availability, marketing discount, price tracking, backorder review |

---

## Running tests

```bash
# Run all tests
npm test

# Run a single spec
npx playwright test tests/createPO.spec.js

# Run a specific project (browser)
npx playwright test tests/createPO.spec.js --project=chromium

# Run with a visible browser
npx playwright test --headed

# Debug mode (pauses on each step)
PWDEBUG=1 npx playwright test

# View HTML report
npx playwright show-report
```

---

## Environment variables

Copy `.env.example` to `.env` and fill in your values. Never commit `.env`.

| Variable | Required | Description |
|----------|----------|-------------|
| `BASE_URL` | ✓ | D365 base URL e.g. `https://yourenv.sandbox.operations.dynamics.com/` |
| `DEFAULT_COMPANY` | ✓ | D365 legal entity / company code |
| `D365_USERNAME` | ✓ | Test user email |
| `D365_PASSWORD` | ✓ | Test user password |
| `REPORT_EMAIL_APP_PASSWORD` | optional | Gmail App Password — enables emailing the HTML report after each run |

---

## Management report

After every run `managementReporter.js` generates `management-report.html` in the project root. If `REPORT_EMAIL_APP_PASSWORD` is set it also emails the report as an attachment to the configured address.

---

## ALM integration

Tag a test for ALM by including `ALM-<id>` in the test title:

```js
test('Create Purchase Order — ALM-001', async ({ ... }) => { ... });
```

Or use Playwright annotations:

```js
test.info().annotations.push({ type: 'ALM', description: 'ALM-001' });
```

---

## Troubleshooting

**Blocking overlay timeout** — increase `BLOCKING_OVERLAY_TIMEOUT` in BasePage or check if `#ShellBlockingDiv` selector changed.

**Element not visible / timeout** — increase `ELEMENT_VISIBILITY_TIMEOUT`. Check the screenshot in `test-results/<test-name>/test-failed-1.png` to see the UI at point of failure.

**Selector stopped working** — D365 updates can change `name` and `id` attributes. Open the browser DevTools (F12) → Inspector, hover over the field, and find the new `input[name='...']` binding. Prefer `aria-label` selectors where possible — they survive UI updates better.

**Field name in creation dialog vs. detail form** — D365 appends `_new` to `name` attributes inside "New …" dialogs. If a selector works on the detail form but times out when the creation dialog is open, add the `_new` variant:
```js
"input[name='SalesTable_CustAccount_new'], input[name='SalesTable_CustAccount']"
```

**networkidle hangs** — never use `waitForLoadState('networkidle')` in D365. Use `waitForPageStable()` instead.

**Session expired** — delete `.auth/session.json` and run `node -e "require('./global-setup.js')()"` to create a fresh session. A visible browser opens; dismiss any Microsoft security prompts manually if the automated MFA loop cannot.
