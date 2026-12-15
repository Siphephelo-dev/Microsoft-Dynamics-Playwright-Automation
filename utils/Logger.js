/**
 * logger.js
 *
 * Lightweight step logger.  Uses the same → / ✓ / ✗ conventions
 * established in PurchaseOrderDetailsPage so all output is consistent.
 */

const Logger = {
    step:    (msg) => console.log(`→ ${msg}`),
    success: (msg) => console.log(`✓ ${msg}`),
    error:   (msg) => console.error(`✗ ${msg}`),
    info:    (msg) => console.log(`  ${msg}`),
    section: (msg) => console.log(`\n═══ ${msg} ═══`),
};

module.exports = { Logger };
