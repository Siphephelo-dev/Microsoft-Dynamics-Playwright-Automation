const { chromium }   = require('@playwright/test');
const path           = require('path');
const fs             = require('fs');
const { LoginPage }  = require('./pages/LoginPage');

require('dotenv').config();

const AUTH_FILE       = path.join(__dirname, '.auth', 'session.json');
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000; // hard upper bound — always refresh after 8 h

module.exports = async function globalSetup() {

    // ── 0. Rotate counting journal warehouse across runs ─────────────────────
    const dataFile  = path.join(__dirname, 'test-data', 'counting_journal_data.json');
    const stateFile = path.join(__dirname, 'test-data', '.warehouse-state.json');
    try {
        const journalData = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        if (Array.isArray(journalData.warehouses) && journalData.warehouses.length > 0) {
            let state = { index: 0 };
            try { state = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch {}
            const idx = (state.index || 0) % journalData.warehouses.length;
            journalData.warehouse = journalData.warehouses[idx];
            state.index = (idx + 1) % journalData.warehouses.length;
            fs.writeFileSync(dataFile, JSON.stringify(journalData, null, 4), 'utf8');
            fs.writeFileSync(stateFile, JSON.stringify(state), 'utf8');
            console.log(`[warehouse] Counting journal warehouse → ${journalData.warehouse} (next index: ${state.index})`);
        }
    } catch (err) {
        console.warn('[warehouse] Rotation skipped:', err.message);
    }

    const d365Hostname = new URL(process.env.BASE_URL).hostname;

    // ── 1. Check whether a saved session file exists and is worth probing ─────
    const sessionExists = fs.existsSync(AUTH_FILE);
    if (sessionExists) {
        const ageMs = Date.now() - fs.statSync(AUTH_FILE).mtimeMs;

        if (ageMs >= SESSION_MAX_AGE) {
            console.log('[auth] Session file older than 8 h — will refresh');
        } else {
            // File is fresh enough to probe. Spin up a headless browser, load the
            // saved cookies and check if D365 still serves authenticated content.
            console.log(`[auth] Session file is ${Math.round(ageMs / 60000)} min old — probing validity…`);

            const browser = await chromium.launch({ headless: true });
            const context = await browser.newContext({ storageState: AUTH_FILE });
            const page    = await context.newPage();

            try {
                await page.goto(process.env.BASE_URL, {
                    waitUntil: 'domcontentloaded',
                    timeout:   30_000,
                });

                // Allow AAD redirect chain to settle (max 10 s)
                await page.waitForTimeout(3000);

                const currentHostname = new URL(page.url()).hostname;
                const isAuthenticated = currentHostname === d365Hostname;

                if (isAuthenticated) {
                    console.log('[auth] Session is still valid — reusing');
                    await browser.close();
                    return;
                }

                console.log(`[auth] Session probe failed (landed on ${currentHostname}) — will refresh`);
            } catch (err) {
                console.warn(`[auth] Session probe threw: ${err.message} — will refresh`);
            } finally {
                await browser.close();
            }
        }
    } else {
        console.log('[auth] No saved session found — will log in');
    }

    // ── 2. Session is absent, stale, or expired — log in automatically ──────────
    // Headed locally (so you can watch/debug the login), headless in CI (GitHub Actions
    // runners have no display; confirmed this account never hits a real interactive MFA
    // challenge, only the skippable "register security info" nag).
    const browser = await chromium.launch({ headless: !!process.env.CI });
    const context = await browser.newContext();
    const page    = await context.newPage();

    try {
        const loginPage = new LoginPage(page);
        await loginPage.login(process.env.D365_USERNAME, process.env.D365_PASSWORD);

        // Persist cookies + localStorage to disk
        fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
        await context.storageState({ path: AUTH_FILE });
        console.log('[auth] Session saved →', AUTH_FILE);

    } finally {
        await browser.close();
    }
};
