/**
 * testData.js
 *
 * Helpers for generating unique, human-readable test data values.
 * Every function returns a fresh value on each call, so tests that run
 * concurrently or back-to-back will never collide on the same reference.
 */

/**
 * Generates a unique customer reference for a test run.
 *
 * Format: AUTO-YYYYMMDD-HHmmss-XXXX
 * Example: AUTO-20260622-143052-K3XP
 *
 * The date-time prefix makes it easy to trace back to a specific run in D365.
 * The 4-character random suffix prevents collisions when two tests start
 * within the same second (e.g. parallel workers).
 *
 * @returns {string}
 */
function generateRef() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');

    const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
    const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    const randPart = Math.random().toString(36).slice(2, 6).toUpperCase();

    return `AUTO-${datePart}-${timePart}-${randPart}`;
}

module.exports = { generateRef };
