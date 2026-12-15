const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

let _client = null;
function getClient() {
    if (!_client) _client = new Anthropic();
    return _client;
}

/** All selectors healed during this run — log after tests for developer awareness. */
const healingLog = [];

/**
 * Asks Claude for an alternative CSS selector when the primary locator failed.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} description  Human-readable name of the element (e.g. "New button in action bar")
 * @returns {Promise<string|null>}  CSS selector string, or null on failure
 */
async function heal(page, description) {
    if (!process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY === 'your-anthropic-api-key-here') {
        console.warn('[AI-Heal] ANTHROPIC_API_KEY not set — skipping AI self-healing');
        return null;
    }

    const url = page.url();
    let snapshot;
    try {
        snapshot = await page.locator('body').ariaSnapshot();
        if (snapshot.length > 20000) snapshot = snapshot.slice(0, 20000) + '\n... (truncated)';
    } catch {
        snapshot = 'Snapshot unavailable.';
    }

    const prompt = `You are a Playwright automation expert for Microsoft Dynamics 365 Finance & Operations.

A locator failed to find an element. Suggest an alternative CSS selector to locate it.

Current URL: ${url}

Element description: ${description}

D365-specific stable attributes to prefer:
- data-dyn-controlname="..."   (most reliable, maps to control name)
- command="..."                (for action bar buttons)
- data-dyn-serverid="..."      (server-assigned stable ID)

Page ARIA snapshot:
${snapshot}

Reply with ONLY the CSS selector. No explanation. No code block. Just the selector string.
Example valid responses:
  [data-dyn-controlname="SystemDefinedNewButton"]
  button[command="New"]
  [aria-label=" New"][role="button"]`;

    try {
        const response = await getClient().messages.create({
            model: 'claude-opus-4-8',
            max_tokens: 256,
            thinking: { type: 'adaptive' },
            messages: [{ role: 'user', content: prompt }],
        });

        const textBlock = response.content.find(b => b.type === 'text');
        if (!textBlock?.text?.trim()) return null;

        const selector = textBlock.text.trim();
        healingLog.push({ description, selector, url, at: new Date().toISOString() });
        console.warn(`[AI-Heal] ✓ Healed "${description}"\n          Primary failed → using: ${selector}`);
        return selector;
    } catch (err) {
        console.error(`[AI-Heal] Claude API call failed: ${err.message}`);
        return null;
    }
}

/**
 * Returns every selector healed in this process lifetime.
 * Call in an afterAll hook to surface primaries that need updating.
 */
function getHealingLog() {
    return [...healingLog];
}

module.exports = { heal, getHealingLog };
