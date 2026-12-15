const { test } = require('@playwright/test');

// Per-test step counter so evidence attachments sort in execution order
const stepCounters = new WeakMap();

function nextIndex(testInfo) {
  const n = (stepCounters.get(testInfo) ?? 0) + 1;
  stepCounters.set(testInfo, n);
  return String(n).padStart(2, '0');
}

/**
 * Attach a screenshot of the current page to the running test as evidence.
 * Never throws — a failed capture must not mask the real test result.
 */
async function attachScreenshot(page, name) {
  try {
    const body = await page.screenshot({ fullPage: false, timeout: 15000 });
    await test.info().attach(name, { body, contentType: 'image/png' });
  } catch (err) {
    console.warn(`[evidence] Could not capture "${name}": ${err.message}`);
  }
}

/**
 * Run a test.step() and attach a screenshot when it finishes — passed or failed.
 * Attachment name: "NN - <step title> [PASSED|FAILED]".
 */
async function stepWithEvidence(page, title, body) {
  return test.step(title, async () => {
    const index = nextIndex(test.info());
    let status = 'PASSED';
    try {
      return await body();
    } catch (err) {
      status = 'FAILED';
      throw err;
    } finally {
      await attachScreenshot(page, `${index} - ${title} [${status}]`);
    }
  });
}

module.exports = { stepWithEvidence, attachScreenshot };
