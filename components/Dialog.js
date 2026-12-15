/**
 * Dialog
 *
 * Helpers for D365 modal dialogs.
 * All methods wait for the button to be visible before clicking.
 */
class Dialog {

    constructor(page) {
        this.page = page;
    }

    async clickYes()    { await this._click('Yes'); }
    async clickNo()     { await this._click('No');  }
    async clickOK()     { await this._click('OK');  }
    async clickCancel() { await this._click('Cancel'); }

    /**
     * Click any dialog button by its visible label.
     * @param {string} label
     */
    async clickButton(label) { await this._click(label); }

    // ─── Private ───────────────────────────────────────────────────────

    async _click(name) {
        const btn = this.page.getByRole('button', { name, exact: true });
        await btn.waitFor({ state: 'visible', timeout: 15000 });
        await btn.click();
    }
}

module.exports = { Dialog };
