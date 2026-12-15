const path = require('path');
const { ALMAdapter } = require('./almAdapter');

(async () => {
  try {
    const resultsFile = process.env.ALM_RESULTS_FILE || path.resolve(__dirname, '../../test-results/alm-results.json');
    const adapter = new ALMAdapter();
    await adapter.publishFromFile(resultsFile);
    console.log('ALM result publishing finished.');
  } catch (error) {
    console.error('ALM publishing failed:', error.message);
    process.exit(1);
  }
})();
