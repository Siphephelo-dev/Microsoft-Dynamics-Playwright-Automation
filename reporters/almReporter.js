const fs   = require('fs');
const path = require('path');

class ALMReporter {

    constructor(options = {}) {
        this.outputFile = options.outputFile || 'test-results/alm-results.json';
        this.results    = [];
    }

    onTestEnd(test, result) {
        // Look for explicit ALM annotations first, then fall back to title match
        const annotatedIds = test.annotations
            .filter(a => a.type === 'ALM')
            .map(a => a.description);

        const inferredId = test.title.match(/ALM-\d+/)?.[0] || null;
        const testCaseId = annotatedIds[0] || inferredId;

        this.results.push({
            title:       test.title,
            testCaseId,
            status:      result.status,
            duration:    result.duration,
            errors:      result.errors.map(e => e.message).filter(Boolean),
            location:    test.location,
            annotations: test.annotations,
        });
    }

    onEnd() {
        const dir = path.dirname(this.outputFile);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        fs.writeFileSync(this.outputFile, JSON.stringify(this.results, null, 2), 'utf8');
        console.log(`ALM results written to ${this.outputFile}`);
    }
}

module.exports = ALMReporter;
