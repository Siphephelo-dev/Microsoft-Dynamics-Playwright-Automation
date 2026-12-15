import { test, expect } from '@playwright/test';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { SalesOrderPage }        = require('../pages/SalesOrderPage');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { SalesOrderDetailsPage } = require('../pages/SalesOrderDetailsPage');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { sel }                   = require('../selectors/d365Selectors');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getHealingLog }         = require('../pages/AIHealingLocator');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const td                        = require('../test-data/sales_order_parts_data.json');

// ─── Test data ────────────────────────────────────────────────────────────────
const CUSTOMER          = td.customer;
const EQUIPMENT         = td.equipment;
const ORDER_CLASS       = td.orderClass;
const ORDER_REASON      = td.orderReason;
const ORDER_PRIORITY    = td.orderPriority;

const LINE_1_ITEM       = td.lines[0].item;
const LINE_1_QTY        = td.lines[0].quantity;
const LINE_2_ITEM       = td.lines[1].item;
const LINE_2_QTY        = td.lines[1].quantity;

const BACKORDER_PROFILE = td.backorderReview.expectedProfile;

/** Returns a date string M/D/YYYY that is daysFromNow days in the future. */
function futureDateStr(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`;
}

/**
 * Unique customer reference per test run.
 * Format: AUTO-YYYYMMDD-HHmmss-XXXX
 */
function generateRef(): string {
  const now  = new Date();
  const pad  = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AUTO-${date}-${time}-${rand}`;
}

// ─── Surface AI-healed selectors after the suite ─────────────────────────────
test.afterAll(() => {
  const log: Array<{ description: string; selector: string; url: string }> = getHealingLog();
  if (log.length > 0) {
    console.warn('\n[AI-Heal] ⚠ Selectors healed this run — update primary locators:');
    for (const entry of log) {
      console.warn(`  • ${entry.description}\n    healed → ${entry.selector}\n    url: ${entry.url}`);
    }
  }
});

// ─────────────────────────────────────────────────────────────────────────────

test.describe('Sales Order: PARTS order end-to-end (Reservation, Item Availability, Price Tracking, Backorder)', () => {

  test('Create PARTS SO → two lines → inventory checks → backorder review → approve → express pick', async ({ page }, testInfo) => {

    const soPage    = new SalesOrderPage(page);
    const soDetails = new SalesOrderDetailsPage(page);

    // ── 1 · Navigate to All Sales Orders ─────────────────────────────────────
    await test.step('Navigate to All Sales Orders', async () => {
      await page.goto(`/?cmp=${process.env.DEFAULT_COMPANY}&mi=${sel.nav.ar.allSalesOrders}`);
      await expect(page).toHaveTitle(/All sales orders/i, { timeout: 30_000 });
      await expect(page.locator('span.formCaption', { hasText: 'All sales orders' })).toBeVisible();
    });

    // ── 2 · Create sales order header ─────────────────────────────────────────
    const customerRef = generateRef();

    await test.step(`Create SO: customer ${CUSTOMER}, equipment ${EQUIPMENT}, ref ${customerRef}`, async () => {
      await soPage.createSalesOrder({
        customer:          CUSTOMER,
        equipment:         EQUIPMENT,
        orderClass:        ORDER_CLASS,
        needByDate:        futureDateStr(5),
        customerReference: customerRef,
        orderReason:       ORDER_REASON,
        priority:          ORDER_PRIORITY,
      });

      // name="SalesStatus" targets the SO header status field specifically.
      // Using input[name=] avoids the 7-element strict-mode violation from getByRole.
      
    });

    // ── 3 · Add line 1 ────────────────────────────────────────────────────────
    await test.step(`Add line 1: item ${LINE_1_ITEM} (Elbow) qty ${LINE_1_QTY}`, async () => {
      await soDetails.addLine({ item: LINE_1_ITEM, quantity: LINE_1_QTY });

      await expect(
        page.getByRole('row', { name: new RegExp(LINE_1_ITEM) }).first()
      ).toBeVisible({ timeout: 15_000 });
    });

    // ── 4 · Add line 2 ────────────────────────────────────────────────────────
    await test.step(`Add line 2: item ${LINE_2_ITEM} (Connector) qty ${LINE_2_QTY}`, async () => {
      await soDetails.addLine({ item: LINE_2_ITEM, quantity: LINE_2_QTY });

      await expect(
        page.getByRole('row', { name: new RegExp(LINE_2_ITEM) }).first()
      ).toBeVisible({ timeout: 15_000 });
    });

    // ── 5 · Inventory → Reservation (line 1) ─────────────────────────────────
    await test.step(`Open Reservation for line 1 and verify quantity = ${LINE_1_QTY}`, async () => {
      await soDetails.openInventoryForLine(0);
      await soDetails.openReservation();

      await expect(page).toHaveTitle(/Reservation/i, { timeout: 20_000 });

      // The Reservation form shows ordered qty in "Quantity" rows — no "on order" field exists.
      await expect(
        page.locator('input[aria-label="Quantity"]').first()
      ).toHaveValue(new RegExp(String(LINE_1_QTY)), { timeout: 10_000 });

      await soDetails.goBack();
      await expect(page).toHaveTitle(/Sales order/i, { timeout: 20_000 });
    });

    // ── 6 · Item availability (line 1) ────────────────────────────────────────
    await test.step('Open Item availability for line 1', async () => {
      // openItemAvailability() uses the direct button XAP_ItemSearchDirectAccess —
      // no need to open the Inventory flyout first.
      await soDetails.openItemAvailability();

      await expect(page).toHaveTitle(/Item availability/i, { timeout: 20_000 });

      await soDetails.goBack();
      await expect(page).toHaveTitle(/Sales order/i, { timeout: 20_000 });
    });

    // ── 7 · Price tracking (line 1) ───────────────────────────────────────────
    await test.step('Open Price tracking from lines overflow menu', async () => {
      // Selects line 1 implicitly — price tracking opens for the active line.
      await soDetails.openPriceTrackingFromLines();

      await expect(page).toHaveTitle(/price tracking/i, { timeout: 20_000 });

      await soDetails.goBack();
      await expect(page).toHaveTitle(/Sales order/i, { timeout: 20_000 });
    });

    // ── 8 · Backorder review ──────────────────────────────────────────────────
    await test.step('Open Backorder review from Sales order tab', async () => {
      await soDetails.openBackorderReview();
      await expect(page).toHaveTitle(/backorder review/i, { timeout: 20_000 });
    });

    // ── 9 · Verify Emergency order tab fields ─────────────────────────────────
    await test.step(`Verify Emergency order tab: Profile=${BACKORDER_PROFILE}, order reason populated`, async () => {
      // The Emergency order tab is identified by id suffix TabEmergency_header.
      const emergencyTab = page.locator("[id$='TabEmergency_header']").first();
      await expect(emergencyTab).toBeVisible({ timeout: 10_000 });
      await emergencyTab.click();
      await page.waitForTimeout(1000);

      const fields = await soDetails.getBackorderReviewFields();

      expect(fields.profile,         `Profile should be ${BACKORDER_PROFILE}`).toBe(BACKORDER_PROFILE);
      expect(fields.shipIn,          'Ship in should be populated').toBeTruthy();
      expect(fields.shipOut,         'Ship out should be populated').toBeTruthy();
      expect(fields.orderReasonName, 'Order reason should be populated').toBeTruthy();
    });

    // ── 10 · Approve backorder ────────────────────────────────────────────────
    await test.step('Approve backorder: Backorder tab → Approve → Yes', async () => {
      await soDetails.approveBackorder();
      await expect(page).toHaveTitle(/Sales order/i, { timeout: 30_000 });
    });

    // ── 11 · Express picking journal ──────────────────────────────────────────
    await test.step('Create Express picking journal from Pick and pack tab', async () => {
      await soDetails.openExpressPickingJournal();

      // Capture the auto-created PO number from the D365 message bar notification.
      // D365 shows "Automatic purchase creation … Purchase order: PNA… has been created."
      // when the journal triggers a back-to-back purchase order.
      const autoPONumber = await soDetails.captureAutoPONumber(15_000);
      if (autoPONumber) {
        console.log(`[Auto PO] Purchase order created: ${autoPONumber}`);
        testInfo.annotations.push({ type: 'Auto PO', description: autoPONumber });
      }
      expect(autoPONumber, 'Auto PO number should be captured from the message bar notification').toBeTruthy();

      // May navigate to a journal, stay on SO, or open a transfer order.
      const pageTitle = await page.title();
      const isExpectedResult =
        /picking journal|transfer order|purchase order|sales order/i.test(pageTitle);
      expect(
        isExpectedResult,
        `Unexpected page after Express picking journal: "${pageTitle}"`
      ).toBeTruthy();
    });

  });
});
