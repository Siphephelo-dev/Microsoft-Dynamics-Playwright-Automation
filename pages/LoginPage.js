const { BasePage } = require('./BasePage');

// Auth hostnames that require MFA handling — D365 redirects back to these
// even after initial login when org policy enforces security registration.
const MS_AUTH_HOSTS = [
    'login.microsoftonline.com',
    'login.microsoft.com',
    'mysignins.microsoft.com',
    'account.activedirectory.windowsazure.com',
];

class LoginPage extends BasePage {

    /**
     * Full D365 / Microsoft AAD login.
     * Mirrors the proven BWE_Login.vbs flow:
     *   1. SSO fast-path check
     *   2. Pick-account screen
     *   3. Username → Next
     *   4. Password → Sign In
     *   5. MFA prompt loop (30 iterations, 6 priorities, 10 consecutive-empty exit)
     *   6. Poll for D365 — re-runs MFA loop if org policy bounces back to auth pages
     */
    async login(username, password) {
        console.log(`[Login] Navigating to ${process.env.BASE_URL}`);

        await this.page.goto(process.env.BASE_URL, {
            waitUntil: 'domcontentloaded',
            timeout: 60000,
        });

        const d365Hostname = new URL(process.env.BASE_URL).hostname;

        // ── 1. Fast path: SSO session already active ───────────────
        // storageState cookies may need a redirect cycle to settle after
        // domcontentloaded fires — poll up to 12 s before giving up.
        for (let i = 0; i < 6; i++) {
            if (this._isOnD365(d365Hostname)) break;
            await this.page.waitForTimeout(2000);
        }

        if (this._isOnD365(d365Hostname)) {
            console.log('[Login] Active session detected — skipping AAD login');
            await this.waitForLoading({ timeout: 60000 });
            return;
        }

        // ── 2. Pick-account screen ─────────────────────────────────
        await this._handlePickAccount();

        // ── 3. Username ────────────────────────────────────────────
        await this._enterUsername(username);

        // ── 4. Password + Sign In ──────────────────────────────────
        await this._enterPasswordAndSignIn(password);

        // ── 5 + 6. MFA loop → D365 poll, with redirect recovery ───
        await this._waitForD365(d365Hostname, 180000);
        await this.waitForLoading({ timeout: 120000 });
        console.log('[Login] D365 login completed successfully');
    }

    // ── Pick-account screen ─────────────────────────────────────────
    async _handlePickAccount() {
        const useAnother = this.page.getByText('Use another account', { exact: false });
        if (await useAnother.isVisible({ timeout: 5000 }).catch(() => false)) {
            console.log('[Login] Pick-account screen — clicking Use another account');
            await useAnother.click().catch(() => {});
            await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
        }
    }

    // ── Username ────────────────────────────────────────────────────
    async _enterUsername(username) {
        const emailField = this.page.locator('input[name="loginfmt"]');
        await emailField.waitFor({ state: 'visible', timeout: 30000 });
        console.log(`[Login] Entering username: ${username}`);
        await emailField.fill(username);
        await this.page.locator('#idSIButton9').click().catch(() => {});
        await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => {});
    }

    // ── Password + Sign In ──────────────────────────────────────────
    async _enterPasswordAndSignIn(password) {
        const pwdField = this.page.locator('input[name="passwd"]');
        await pwdField.waitFor({ state: 'visible', timeout: 30000 });
        console.log('[Login] Entering password');
        await pwdField.fill(password);
        await this.page.locator('#idSIButton9').click().catch(() => {});
        await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => {});
    }

    // ── MFA / post-login prompt loop ────────────────────────────────
    // Port of BWE_Login.vbs MFA loop. All clicks use .catch(() => {}) so a
    // navigation-triggered click timeout never kills the loop — D365 redirects
    // back to auth pages mid-flow and the loop must survive that bounce.
    async _mfaLoop(d365Hostname) {
        const SKIP_TEXTS = ['Skip setup', 'Skip for now', 'Ask later', 'Cancel'];
        const SKIP_IDS   = ['#cancelBtn', '#skipBtn', '#CancelLinkButton'];
        let nothingCount = 0;

        for (let attempt = 1; attempt <= 30; attempt++) {
            console.log(`[Login] MFA check ${attempt}/30`);
            let handled = false;

            // Already on D365?
            if (this._isOnD365(d365Hostname)) {
                console.log('[Login] On D365 — MFA loop done');
                return;
            }

            // P1: "Keep your account secure" → Next
            if (!handled) {
                const el = this.page.locator('#idSubmit_ProofUp_Redirect');
                if (await el.isVisible({ timeout: 1000 }).catch(() => false)) {
                    console.log('[Login] MFA P1: Keep account secure → Next');
                    await el.click().catch(() => {});
                    if (this._isOnD365(d365Hostname)) return;
                    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                    handled = true;
                }
            }

            // P2: Skip texts ("Skip setup", "Skip for now", "Ask later", "Cancel")
            if (!handled) {
                for (const txt of SKIP_TEXTS) {
                    const el = this.page.getByText(txt, { exact: true });
                    if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
                        console.log(`[Login] MFA P2: clicking '${txt}'`);
                        await el.click().catch(() => {});
                        if (this._isOnD365(d365Hostname)) return;
                        await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                        handled = true;
                        break;
                    }
                }
            }

            // P3: Skip by element ID
            if (!handled) {
                for (const id of SKIP_IDS) {
                    const el = this.page.locator(id);
                    if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
                        console.log(`[Login] MFA P3: clicking ${id}`);
                        await el.click().catch(() => {});
                        if (this._isOnD365(d365Hostname)) return;
                        await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                        handled = true;
                        break;
                    }
                }
            }

            // P4: "Don't lose access" → Continue
            if (!handled) {
                const el = this.page.locator('#idSubmit_SAOTCC_Continue');
                if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
                    console.log('[Login] MFA P4: Don\'t lose access → Continue');
                    await el.click().catch(() => {});
                    if (this._isOnD365(d365Hostname)) return;
                    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                    handled = true;
                }
            }

            // P5: "Stay signed in?" → Yes
            if (!handled) {
                const el = this.page.locator('#idSIButton9');
                if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
                    console.log('[Login] MFA P5: Stay signed in → Yes');
                    await el.click().catch(() => {});
                    if (this._isOnD365(d365Hostname)) return;
                    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                    handled = true;
                }
            }

            // P6: "Pick an account" mid-MFA
            if (!handled) {
                const el = this.page.getByText('Use another account', { exact: false });
                if (await el.isVisible({ timeout: 500 }).catch(() => false)) {
                    console.log('[Login] MFA P6: Pick account mid-flow');
                    await el.click().catch(() => {});
                    if (this._isOnD365(d365Hostname)) return;
                    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                    handled = true;
                }
            }

            // P7: mysignins.microsoft.com/register — security info registration page.
            // Organisation policy sometimes forces this page; try every known dismissal.
            if (!handled && this.page.url().includes('mysignins.microsoft.com')) {
                const dismissCandidates = [
                    this.page.getByText('Not now',      { exact: false }),
                    this.page.getByText('Skip for now', { exact: false }),
                    this.page.getByText('Skip setup',   { exact: false }),
                    this.page.getByText('Ask later',    { exact: false }),
                    this.page.getByText('Cancel',       { exact: false }),
                    this.page.locator('a[href*="cancel"], a[href*="skip"], a[href*="dismiss"]'),
                    this.page.locator('#cancelBtn, #skipBtn, #CancelLinkButton, #idBtnSkip'),
                    this.page.locator('[data-testid*="skip"], [data-testid*="cancel"]'),
                ];
                for (const el of dismissCandidates) {
                    if (await el.first().isVisible({ timeout: 500 }).catch(() => false)) {
                        console.log('[Login] MFA P7: mysignins dismiss button found');
                        await el.first().click().catch(() => {});
                        if (this._isOnD365(d365Hostname)) return;
                        await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 }).catch(() => {});
                        handled = true;
                        break;
                    }
                }
            }

            if (handled) {
                nothingCount = 0;
            } else {
                nothingCount++;
                console.log(`[Login] MFA: no prompt found (${nothingCount}/10)`);
                if (nothingCount >= 10) {
                    console.log('[Login] MFA: no more prompts — handing off to D365 poll');
                    return;
                }
                await this.page.waitForTimeout(2000);
            }
        }
    }

    // ── Poll for D365, re-running MFA loop on auth-page redirects ───
    // D365 conditional access can bounce the browser back to Microsoft auth
    // pages (e.g. mysignins.microsoft.com) even after initial sign-in.
    // Each time that happens, _mfaLoop handles the prompts and we keep polling.
    async _waitForD365(d365Hostname, timeoutMs) {
        const deadline = Date.now() + timeoutMs;

        while (Date.now() < deadline) {
            if (this._isOnD365(d365Hostname)) return;

            const currentUrl = this.page.url();
            const onAuthPage = MS_AUTH_HOSTS.some(h => currentUrl.includes(h));

            if (onAuthPage) {
                console.log(`[Login] Auth redirect detected (${currentUrl}) — running MFA loop`);
                await this._mfaLoop(d365Hostname);
            }

            if (this._isOnD365(d365Hostname)) return;
            await this.page.waitForTimeout(2000);
        }

        throw new Error(
            `[Login] Never reached D365 after ${timeoutMs / 1000}s. ` +
            `Current URL: ${this.page.url()}`
        );
    }

    // ── URL helpers ─────────────────────────────────────────────────
    _isOnD365(d365Hostname) {
        try {
            return new URL(this.page.url()).hostname === d365Hostname;
        } catch {
            return false;
        }
    }
}

module.exports = { LoginPage };
