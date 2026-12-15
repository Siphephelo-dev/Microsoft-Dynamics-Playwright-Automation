/**
 * retry.js
 *
 * Generic async retry wrapper with exponential back-off.
 *
 * @param {() => Promise<void>} action    The async action to retry
 * @param {number}              retries   Maximum attempts (default 3)
 * @param {number}              baseDelay Initial delay in ms, doubles each attempt (default 500)
 */
async function retryAction(action, retries = 3, baseDelay = 500) {
    let lastError;
    for (let attempt = 1; attempt <= retries; attempt++) {
        try {
            await action();
            return;
        } catch (error) {
            lastError = error;
            console.log(`Retry attempt ${attempt}/${retries}: ${error.message}`);
            if (attempt < retries) {
                await new Promise(resolve => setTimeout(resolve, baseDelay * attempt));
            }
        }
    }
    throw lastError;
}

module.exports = { retryAction };
