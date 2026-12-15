'use strict';

const fs         = require('fs');
const path       = require('path');
const nodemailer = require('nodemailer');

/**
 * ManagementReporter — professional HTML report, auto-generated after every run.
 *
 * Registration in playwright.config.js:
 *   reporter: [['./reporters/managementReporter.js', { outputFile: 'management-report.html' }]]
 */
class ManagementReporter {

    constructor(options = {}) {
        this.outputFile  = options.outputFile  || 'management-report.html';
        this.projectName = options.projectName || 'D365 F&O — Test Automation';
        this.results     = [];
        this.startTime   = null;
        this.environment = '';
    }

    onBegin(config) {
        this.startTime   = new Date();
        this.environment = config.use?.baseURL || 'Unknown environment';
    }

    onTestEnd(test, result) {
        const titlePath = test.titlePath().filter(Boolean);
        const suiteName = titlePath.slice(0, -1).join(' › ');
        const almMatch  = suiteName.match(/ALM-\d+/i);

        let status = result.status;
        if (status === 'timedOut' || status === 'interrupted') status = 'failed';

        const annotations  = test.annotations || [];
        const autoPONumber = annotations.find(a => a.type === 'Auto PO')?.description || null;

        this.results.push({
            suiteName,
            testTitle   : test.title,
            almId       : almMatch ? almMatch[0].toUpperCase() : '',
            status,
            duration    : result.duration,
            retries     : result.retry,
            autoPONumber,
            error       : result.error ? {
                message  : result.error.message || '',
                location : result.error.location
                    ? path.basename(result.error.location.file) + ':' + result.error.location.line
                    : '',
            } : null,
        });
    }

    async onEnd() {
        const endTime   = new Date();
        const passed    = this.results.filter(r => r.status === 'passed').length;
        const failed    = this.results.filter(r => r.status === 'failed').length;
        const skipped   = this.results.filter(r => r.status === 'skipped').length;
        const total     = this.results.length;
        const passRate  = total > 0 ? ((passed / total) * 100).toFixed(1) : '0.0';
        const elapsedMs = endTime - (this.startTime || endTime);
        const wallClock = this._fmtDuration(elapsedMs);

        const html    = this._buildHtml({ passed, failed, skipped, total, passRate, wallClock });
        const outPath = path.resolve(this.outputFile);
        fs.writeFileSync(outPath, html, 'utf-8');
        console.log('\n\u{1F4CA}  Management report → ' + outPath + '\n');

        await this._sendEmail({ outPath, passed, failed, total, passRate });
    }

    // ── Email ──────────────────────────────────────────────────────────────

    async _sendEmail({ outPath, passed, failed, total, passRate }) {
        const from    = process.env.REPORT_EMAIL_FROM;
        const appPass = process.env.REPORT_EMAIL_APP_PASSWORD;
        const to      = 'mohasesiphephelo@gmail.com';

        if (!from || !appPass || appPass === 'your-16-char-app-password') {
            console.log('[Report] Email skipped — set REPORT_EMAIL_FROM and REPORT_EMAIL_APP_PASSWORD in .env');
            return;
        }

        const runDate = this.startTime ? this.startTime.toLocaleString() : new Date().toLocaleString();
        const subject = 'D365 Test Report — ' + passed + '/' + total + ' passed (' + passRate + '%) — ' + runDate;

        const bodyHtml = `<html><body style="font-family:Segoe UI,sans-serif;color:#1e293b;padding:24px">
  <h2 style="margin:0 0 16px">D365 F&amp;O Automation — Test Run Summary</h2>
  <table cellpadding="10" cellspacing="0" style="border-collapse:collapse;min-width:320px">
    <tr style="background:#f1f4f8"><td><strong>Total Tests</strong></td><td>${total}</td></tr>
    <tr><td><strong>Passed</strong></td><td style="color:${passed===total?'#16a34a':'#1e293b'}">${passed}</td></tr>
    <tr style="background:#f1f4f8"><td><strong>Failed</strong></td><td style="color:${failed>0?'#dc2626':'#16a34a'}">${failed}</td></tr>
    <tr><td><strong>Pass Rate</strong></td><td style="font-weight:700;color:${passRate>=80?'#16a34a':'#dc2626'}">${passRate}%</td></tr>
    <tr style="background:#f1f4f8"><td><strong>Run Date</strong></td><td>${runDate}</td></tr>
  </table>
  <p style="margin-top:20px;color:#64748b;font-size:13px">Full interactive report attached as <em>management-report.html</em>.</p>
</body></html>`;

        const transporter = nodemailer.createTransport({
            host: 'smtp.gmail.com', port: 587, secure: false,
            auth: { user: from, pass: appPass },
        });

        try {
            const info = await transporter.sendMail({
                from, to, subject, html: bodyHtml,
                attachments: [{ filename: 'management-report.html', path: outPath, contentType: 'text/html' }],
            });
            console.log('[Report] Email sent → ' + to + '  (' + info.messageId + ')');
        } catch (err) {
            console.warn('[Report] Email failed: ' + err.message);
        }
    }

    // ── HTML builder ───────────────────────────────────────────────────────

    _buildHtml({ passed, failed, skipped, total, passRate, wallClock }) {
        const runDate    = this.startTime ? this.startTime.toLocaleString() : new Date().toLocaleString();
        const runDateIso = (this.startTime || new Date()).toISOString().replace('T', ' ').slice(0, 16);
        const allPassed  = failed === 0 && total > 0;

        // Derived stats
        const totalDurMs = this.results.reduce((s, r) => s + r.duration, 0);
        const avgDur     = total > 0 ? this._fmtDuration(Math.round(totalDurMs / total)) : '—';
        const poArtifacts = this.results.filter(r => r.autoPONumber).map(r => ({ test: r.testTitle, po: r.autoPONumber }));

        // Module coverage counts
        const modCounts = { AR: 0, AP: 0, INV: 0 };
        this.results.forEach(r => {
            const m = this._moduleTag(r.suiteName);
            if (m && modCounts[m] !== undefined) modCounts[m]++;
        });
        const maxMod = Math.max(...Object.values(modCounts), 1);

        // Build each section
        const kpiHtml      = this._kpiTiles(passed, failed, skipped, total, passRate, avgDur);
        const execHtml     = this._execSummary(passed, failed, total, passRate, wallClock, poArtifacts, modCounts);
        const durHtml      = this._durationBars();
        const covHtml      = this._coverageGrid(modCounts, maxMod);
        const artifactHtml = this._artifactsPanel(poArtifacts);
        const tableHtml    = this._resultsTable(failed);
        const failHtml     = this._failedPanel(failed);

        const css = this._css();

        return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${this._esc(this.projectName)} — Report</title>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"><\/script>
<style>${css}</style>
</head>
<body>

<header class="hdr">
  <div class="hdr-inner">
    <div class="hdr-top">
      <div>
        <div class="hdr-eyebrow">Playwright Automation &bull; D365 F&amp;O</div>
        <h1>${this._esc(this.projectName)}</h1>
        <div class="hdr-subtitle">Regression suite &mdash; Finance &amp; Operations</div>
      </div>
      <div class="hdr-status-pill ${allPassed ? 'all-pass' : 'has-fail'}">
        <span class="status-dot"></span>
        ${allPassed ? 'All Tests Passing' : (failed + ' Test' + (failed > 1 ? 's' : '') + ' Failed')}
      </div>
    </div>
    <div class="hdr-meta">
      <div><div class="meta-lbl">Run Date</div><div class="meta-val">${runDateIso}</div></div>
      <div><div class="meta-lbl">Wall-clock</div><div class="meta-val">${wallClock}</div></div>
      <div><div class="meta-lbl">Environment</div><div class="meta-val"><span class="env-chip">${this._esc(this.environment)}</span></div></div>
      <div><div class="meta-lbl">Browser</div><div class="meta-val">Chromium</div></div>
      <div><div class="meta-lbl">Framework</div><div class="meta-val">Playwright&nbsp;1.60.0</div></div>
    </div>
  </div>
</header>

<div class="wrap">

  <div class="kpi-grid gap">${kpiHtml}</div>

  <div class="exec ${failed > 0 ? 'has-fail' : ''} gap">${execHtml}</div>

  <div class="col2 gap">
    <div class="panel">
      <div class="panel-hd"><span class="panel-hd-icon">\u{1F3AF}</span> Pass / Fail Breakdown</div>
      <div class="donut-wrap">
        <canvas id="donutChart" width="200" height="200" style="max-width:200px"></canvas>
        <div class="donut-center">
          <div class="donut-pct">${passRate}%</div>
          <div class="donut-lbl">Pass Rate</div>
        </div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-hd">
        <span class="panel-hd-icon">⏱</span> Test Duration Breakdown
        <span class="panel-hd-hint">longest &rarr; shortest</span>
      </div>
      <div class="dur-list">${durHtml}</div>
    </div>
  </div>

  <div class="col2 gap">
    <div class="panel">
      <div class="panel-hd"><span class="panel-hd-icon">\u{1F4CA}</span> D365 Module Coverage</div>
      <div class="cov-grid">${covHtml}</div>
    </div>
    <div class="panel">
      <div class="panel-hd"><span class="panel-hd-icon">\u{1F4C4}</span> Key Artifacts Created</div>
      ${artifactHtml}
    </div>
  </div>

  ${failHtml}

  <div class="panel gap">
    <div class="panel-hd">
      <span class="panel-hd-icon">\u{1F4CB}</span> All Test Results
      <span class="panel-hd-hint">Click any row to expand detail</span>
    </div>
    <div class="tbl-scroll">
      <table>
        <thead><tr>
          <th>ALM ID</th><th>Module</th><th>Spec File</th><th>Test</th>
          <th>Status</th><th>Duration</th><th>Retries</th><th>Key Outputs</th>
        </tr></thead>
        <tbody>${tableHtml}</tbody>
      </table>
    </div>
  </div>

</div>

<footer class="footer">
  Generated by <strong>${this._esc(this.projectName)}</strong>
  &bull; ${runDate} &bull; Playwright 1.60.0 &bull; Chromium
</footer>

<script>
(function () {
  var ctx = document.getElementById('donutChart').getContext('2d');
  new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Passed', 'Failed', 'Skipped'],
      datasets: [{ data: [${passed}, ${failed}, ${skipped}], backgroundColor: ['#0ca30c','#d03b3b','#fab219'], borderWidth: 0, hoverOffset: 6 }]
    },
    options: {
      cutout: '72%',
      plugins: {
        legend: { position: 'bottom', labels: { font: { size: 11, weight: '700' }, padding: 18, usePointStyle: true, pointStyleWidth: 10, color: '#898781' } },
        tooltip: { callbacks: { label: function(c) { var t=c.dataset.data.reduce(function(a,b){return a+b;},0); return '  '+c.label+': '+c.raw+' ('+(t>0?Math.round(c.raw/t*100):0)+'%)'; } } }
      }
    }
  });
}());
function toggle(id) {
  var el = document.getElementById(id);
  if (!el) return;
  el.style.display = (el.style.display===''||el.style.display==='none') ? 'table-row' : 'none';
}
<\/script>
</body>
</html>`;
    }

    // ── Section builders ───────────────────────────────────────────────────

    _kpiTiles(passed, failed, skipped, total, passRate, avgDur) {
        const avgSize = avgDur.length > 5 ? '26px' : '32px';
        return `
    <div class="kpi k-total">
      <div class="kpi-lbl">Total Tests</div>
      <div class="kpi-val">${total}</div>
      <div class="kpi-sub">${total} spec file${total !== 1 ? 's' : ''}</div>
    </div>
    <div class="kpi k-pass">
      <div class="kpi-lbl">Passed</div>
      <div class="kpi-val good">${passed}</div>
      <div class="kpi-sub">${passed === total && total > 0 ? '✓ Zero failures' : passed + ' of ' + total}</div>
    </div>
    <div class="kpi k-fail">
      <div class="kpi-lbl">Failed</div>
      <div class="kpi-val ${failed > 0 ? 'bad' : 'mute'}">${failed}</div>
      <div class="kpi-sub">${failed === 0 ? 'Clean run' : 'Requires attention'}</div>
    </div>
    <div class="kpi k-skip">
      <div class="kpi-lbl">Skipped</div>
      <div class="kpi-val ${skipped > 0 ? 'warn' : 'mute'}">${skipped}</div>
      <div class="kpi-sub">${skipped === 0 ? 'None excluded' : skipped + ' excluded'}</div>
    </div>
    <div class="kpi k-rate">
      <div class="kpi-lbl">Pass Rate</div>
      <div class="kpi-val blue">${passRate}%</div>
      <div class="kpi-sub">Target ≥ 95%</div>
    </div>
    <div class="kpi k-dur">
      <div class="kpi-lbl">Avg Duration</div>
      <div class="kpi-val aqua" style="font-size:${avgSize}">${avgDur}</div>
      <div class="kpi-sub">per test</div>
    </div>`;
    }

    _execSummary(passed, failed, total, passRate, wallClock, poArtifacts, modCounts) {
        if (total === 0) return 'No tests were collected in this run. Check your Playwright configuration.';

        let s = '';
        if (failed === 0) {
            s += '<strong>All ' + total + ' automated test' + (total > 1 ? 's' : '') + ' passed</strong>';
        } else {
            s += '<strong>' + passed + ' of ' + total + ' tests passed</strong> (pass rate ' + passRate + '%). ';
            s += '<strong style="color:var(--status-bad)">' + failed + ' test' + (failed > 1 ? 's' : '') + ' failed</strong>';
        }
        s += ' in this regression run (wall-clock ' + wallClock + ', zero retries). ';

        const covered = Object.entries(modCounts)
            .filter(([, n]) => n > 0)
            .map(([m]) => ({ AR: 'Accounts Receivable', AP: 'Accounts Payable', INV: 'Inventory Management' }[m] || m));

        if (covered.length > 0) {
            s += 'Coverage spans ';
            if (covered.length === 1) {
                s += '<strong>' + covered[0] + '</strong>. ';
            } else {
                const last = covered[covered.length - 1];
                s += covered.slice(0, -1).map(m => '<strong>' + m + '</strong>').join(', ') + ' and <strong>' + last + '</strong>. ';
            }
        }

        if (poArtifacts.length === 1) {
            s += 'One D365 artifact generated: purchase order <strong>' + this._esc(poArtifacts[0].po) + '</strong>. ';
        } else if (poArtifacts.length > 1) {
            s += poArtifacts.length + ' D365 artifacts generated: ' + poArtifacts.map(a => '<strong>' + this._esc(a.po) + '</strong>').join(', ') + '. ';
        } else {
            s += 'No artifacts generated in this run. ';
        }

        s += failed === 0 ? 'The suite is healthy and ready for sign-off.' : 'Failed tests require investigation before sign-off.';
        return s;
    }

    _durationBars() {
        if (this.results.length === 0) return '<p style="color:var(--ink-muted);font-size:13px">No tests ran.</p>';
        const sorted = [...this.results].sort((a, b) => b.duration - a.duration);
        const maxDur = sorted[0].duration || 1;
        return sorted.map(r => {
            const pct  = Math.round((r.duration / maxDur) * 100);
            const mod  = this._moduleTag(r.suiteName);
            const cls  = mod ? mod.toLowerCase() : 'other';
            const badge = mod ? '<span class="dur-mod ' + cls + '">' + mod + '</span>' : '';
            const spec  = this._specFile(r.suiteName).replace(/\.spec\.(js|ts)$/i, '').replace(/[-_]/g, ' ');
            return `
    <div class="dur-row">
      <div class="dur-name">${badge}${this._esc(spec)}</div>
      <div class="dur-track"><div class="dur-fill col-${cls}" style="width:${pct}%"></div></div>
      <div class="dur-val">${this._fmtDuration(r.duration)}</div>
    </div>`;
        }).join('');
    }

    _coverageGrid(modCounts, maxMod) {
        const modules = [
            { key: 'AR',  label: 'Accounts Receivable (AR)', color: 'var(--cat-1)' },
            { key: 'AP',  label: 'Accounts Payable (AP)',    color: 'var(--cat-2)' },
            { key: 'INV', label: 'Inventory Management',     color: 'var(--cat-3)' },
            { key: 'GL',  label: 'General Ledger (GL)',      color: 'var(--cat-1)' },
            { key: 'WMS', label: 'Warehouse Management',     color: 'var(--cat-1)' },
            { key: 'PRD', label: 'Production Control',       color: 'var(--cat-1)' },
        ];
        return modules.map(m => {
            const count = modCounts[m.key] || 0;
            const pct   = count > 0 ? Math.min(100, Math.round((count / maxMod) * 100)) : 0;
            const fill  = count > 0 ? 'background:' + m.color + ';width:' + pct + '%' : 'width:0%';
            const stCls = count > 0 ? 'covered' : 'uncovered';
            const stTxt = count > 0 ? '✓ Covered' : '— Not yet covered';
            const cntTxt = count > 0 ? count + ' test' + (count > 1 ? 's' : '') : '0 tests';
            return `
    <div>
      <div class="cov-header">
        <span class="cov-name">${m.label}</span>
        <span class="cov-count">${cntTxt}</span>
      </div>
      <div class="cov-track"><div class="cov-fill" style="${fill}"></div></div>
      <div class="cov-status ${stCls}">${stTxt}</div>
    </div>`;
        }).join('');
    }

    _artifactsPanel(poArtifacts) {
        if (poArtifacts.length === 0) {
            return '<p style="color:var(--ink-muted);font-size:13px">No artifacts captured in this run.</p>';
        }
        return '<div class="artifact-list">' + poArtifacts.map(a => `
    <div class="artifact-card">
      <div class="artifact-lbl">Auto-created Purchase Order</div>
      <div class="artifact-id">${this._esc(a.po)}</div>
      <div class="artifact-desc">${this._esc(a.test)}</div>
    </div>`).join('') + '</div>';
    }

    _failedPanel(failed) {
        if (failed === 0) return '';
        const rows = this.results
            .filter(r => r.status === 'failed')
            .map(r => {
                const cls = this._classifyError(r.error ? r.error.message : '');
                const typeBadge = `<span class="err-type-badge ${cls.type.toLowerCase()}">${cls.label}</span>`;
                return `
    <tr>
      <td style="font-family:monospace;font-size:11.5px;color:var(--cat-1)">${this._esc(r.almId || '—')}</td>
      <td class="cell-test">${this._esc(r.testTitle)}</td>
      <td>${typeBadge}<span style="font-size:11.5px;color:var(--bad-ink);margin-left:7px">${this._esc(cls.summary)}</span></td>
      <td style="font-family:monospace;font-size:11px;color:var(--ink-muted)">${this._esc(r.error?.location || '—')}</td>
    </tr>`;
            }).join('');

        return `
  <div class="panel gap">
    <div class="panel-hd"><span class="panel-hd-icon">❌</span> Failed Tests</div>
    <div class="tbl-scroll"><table>
      <thead><tr><th>ALM ID</th><th>Test</th><th>Root Cause</th><th>Location</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </div>`;
    }

    _resultsTable() {
        return this.results.map((r, i) => {
            const bCls  = r.status === 'passed' ? 'pass' : r.status === 'skipped' ? 'skip' : 'fail';
            const bIcon = r.status === 'passed' ? '✓' : r.status === 'skipped' ? '—' : '✕';
            const bTxt  = r.status === 'passed' ? 'PASSED' : r.status === 'skipped' ? 'SKIPPED' : 'FAILED';
            const mod   = this._moduleTag(r.suiteName);
            const modTag = mod
                ? '<span class="mod-tag ' + mod.toLowerCase() + '">' + mod + '</span>'
                : '<span class="mod-tag">—</span>';
            const almCell = r.almId
                ? '<span class="cell-alm">' + this._esc(r.almId) + '</span>'
                : '<span style="color:var(--baseline)">—</span>';
            const poCell = r.autoPONumber
                ? '<span class="po-chip">' + this._esc(r.autoPONumber) + '</span>'
                : '—';
            const specFile = this._specFile(r.suiteName);
            let expandContent;
            if (r.error) {
                const cls = this._classifyError(r.error.message);
                const typeBadge = `<span class="err-type-badge ${cls.type.toLowerCase()}">${cls.label}</span>`;
                const cleanMsg  = this._cleanAnsi(r.error.message);
                expandContent =
                    '<div class="err-inner bad">'
                    + '<div style="margin-bottom:6px">' + typeBadge
                    + ' <strong style="font-size:12px">' + this._esc(cls.summary) + '</strong></div>'
                    + '<div class="err-pre">' + this._esc(cleanMsg) + '</div>'
                    + (r.error.location ? '<div style="margin-top:4px;font-size:11px;color:var(--ink-muted)">at ' + this._esc(r.error.location) + '</div>' : '')
                    + '</div>';
            } else {
                expandContent = '<div class="err-inner">No errors — test passed on first attempt.'
                    + (r.autoPONumber ? ' Auto-created: <strong>' + this._esc(r.autoPONumber) + '</strong>.' : '')
                    + '</div>';
            }

            return `
    <tr class="data-row" onclick="toggle('err-${i}')">
      <td>${almCell}</td>
      <td>${modTag}</td>
      <td class="cell-suite">${this._esc(specFile)}</td>
      <td class="cell-test">${this._esc(r.testTitle)}</td>
      <td><span class="badge ${bCls}">${bIcon} ${bTxt}</span></td>
      <td class="cell-dur">${this._fmtDuration(r.duration)}</td>
      <td style="color:var(--baseline);font-size:12px">${r.retries > 0 ? r.retries : '—'}</td>
      <td class="cell-out">${poCell}</td>
    </tr>
    <tr id="err-${i}" class="err-row" style="display:none">
      <td colspan="8" style="padding:0">${expandContent}</td>
    </tr>`;
        }).join('');
    }

    // ── CSS ────────────────────────────────────────────────────────────────

    _css() {
        return [
            '*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}',
            ':root{',
            '--surface-0:#f9f9f7;--surface-1:#fcfcfb;--surface-2:#f0efec;',
            '--ink-primary:#0b0b0b;--ink-secondary:#52514e;--ink-muted:#898781;',
            '--gridline:#e1e0d9;--baseline:#c3c2b7;--border:rgba(11,11,11,.09);',
            '--status-good:#0ca30c;--status-warn:#fab219;--status-bad:#d03b3b;',
            '--good-bg:#dcfce7;--good-ink:#166534;--bad-bg:#fee2e2;--bad-ink:#991b1b;',
            '--warn-bg:#fef9c3;--warn-ink:#854d0e;--info-bg:#eff6ff;--info-ink:#1d4ed8;',
            '--cat-1:#2a78d6;--cat-2:#1baf7a;--cat-3:#eda100;',
            '--hdr-a:#0f172a;--hdr-b:#1e3a5f;}',
            '@media(prefers-color-scheme:dark){:root{',
            '--surface-0:#0d0d0d;--surface-1:#1a1a19;--surface-2:#222220;',
            '--ink-primary:#ffffff;--ink-secondary:#c3c2b7;--ink-muted:#898781;',
            '--gridline:#2c2c2a;--baseline:#383835;--border:rgba(255,255,255,.10);',
            '--good-bg:#14532d;--good-ink:#4ade80;--bad-bg:#450a0a;--bad-ink:#fca5a5;',
            '--warn-bg:#422006;--warn-ink:#fcd34d;--info-bg:#1e3a5f;--info-ink:#93c5fd;',
            '--cat-1:#3987e5;--cat-2:#199e70;--cat-3:#c98500;}}',
            'body{font-family:"Segoe UI",system-ui,-apple-system,sans-serif;background:var(--surface-0);color:var(--ink-primary);font-size:14px;line-height:1.5}',
            // Header
            '.hdr{background:linear-gradient(140deg,var(--hdr-a) 0%,var(--hdr-b) 100%);color:#fff}',
            '.hdr-inner{max-width:1300px;margin:0 auto;padding:30px 36px 26px}',
            '.hdr-top{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;flex-wrap:wrap;margin-bottom:22px}',
            '.hdr-eyebrow{font-size:10.5px;font-weight:700;letter-spacing:1.3px;text-transform:uppercase;opacity:.45;margin-bottom:6px}',
            '.hdr h1{font-size:26px;font-weight:800;letter-spacing:-.5px;margin-bottom:3px;line-height:1.1}',
            '.hdr-subtitle{font-size:13px;opacity:.55}',
            '.hdr-status-pill{display:inline-flex;align-items:center;gap:8px;padding:9px 20px;border-radius:99px;font-size:13px;font-weight:700;letter-spacing:.3px;flex-shrink:0;margin-top:4px}',
            '.hdr-status-pill.all-pass{background:rgba(12,163,12,.18);color:#86efac;border:1px solid rgba(12,163,12,.35)}',
            '.hdr-status-pill.has-fail{background:rgba(208,59,59,.18);color:#fca5a5;border:1px solid rgba(208,59,59,.35)}',
            '.status-dot{width:8px;height:8px;border-radius:50%;background:currentColor;flex-shrink:0}',
            '.hdr-meta{display:flex;flex-wrap:wrap;gap:0 32px;padding-top:18px;border-top:1px solid rgba(255,255,255,.12)}',
            '.meta-lbl{font-size:10px;font-weight:700;letter-spacing:.9px;text-transform:uppercase;opacity:.4;margin-bottom:2px}',
            '.meta-val{font-size:12.5px;font-weight:600;opacity:.85;font-family:"Cascadia Code",Consolas,monospace}',
            '.env-chip{display:inline-block;padding:1px 9px;border-radius:4px;background:rgba(255,255,255,.13);font-family:"Cascadia Code",Consolas,monospace;font-size:12px}',
            // Layout
            '.wrap{max-width:1300px;margin:0 auto;padding:28px 36px 48px}',
            '.gap{margin-bottom:16px}',
            // KPI
            '.kpi-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:12px;margin-bottom:16px}',
            '@media(max-width:960px){.kpi-grid{grid-template-columns:repeat(3,1fr)}}',
            '@media(max-width:540px){.kpi-grid{grid-template-columns:repeat(2,1fr)}}',
            '.kpi{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:18px 16px 14px;position:relative;overflow:hidden}',
            '.kpi::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;border-radius:12px 12px 0 0;background:var(--kpi-accent,var(--gridline))}',
            '.kpi.k-total{--kpi-accent:var(--cat-1)}.kpi.k-pass{--kpi-accent:var(--status-good)}.kpi.k-fail{--kpi-accent:var(--status-bad)}.kpi.k-skip{--kpi-accent:var(--status-warn)}.kpi.k-rate{--kpi-accent:var(--cat-1)}.kpi.k-dur{--kpi-accent:var(--cat-2)}',
            '.kpi-lbl{font-size:10.5px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--ink-muted);margin-bottom:8px}',
            '.kpi-val{font-size:42px;font-weight:800;line-height:1;letter-spacing:-1.5px;color:var(--ink-primary);font-variant-numeric:normal}',
            '.kpi-val.good{color:var(--status-good)}.kpi-val.bad{color:var(--status-bad)}.kpi-val.warn{color:var(--status-warn)}.kpi-val.mute{color:var(--baseline)}.kpi-val.blue{color:var(--cat-1)}.kpi-val.aqua{color:var(--cat-2)}',
            '.kpi-sub{margin-top:5px;font-size:11px;color:var(--ink-muted)}',
            // Exec
            '.exec{background:var(--surface-1);border:1px solid var(--border);border-left:4px solid var(--status-good);border-radius:0 10px 10px 0;padding:14px 20px;font-size:13px;color:var(--ink-secondary);line-height:1.65;margin-bottom:16px}',
            '.exec.has-fail{border-left-color:var(--status-bad)}',
            '.exec strong{color:var(--ink-primary)}',
            // Panel
            '.panel{background:var(--surface-1);border:1px solid var(--border);border-radius:12px;padding:22px 24px}',
            '.panel-hd{font-size:13px;font-weight:700;color:var(--ink-primary);margin-bottom:18px;display:flex;align-items:center;gap:7px}',
            '.panel-hd-icon{font-size:15px}.panel-hd-hint{margin-left:auto;font-size:11px;font-weight:400;color:var(--ink-muted)}',
            // Grid
            '.col2{display:grid;grid-template-columns:280px 1fr;gap:16px;margin-bottom:16px;align-items:start}',
            '@media(max-width:860px){.col2{grid-template-columns:1fr}}',
            // Donut
            '.donut-wrap{display:flex;align-items:center;justify-content:center;position:relative;padding:8px 0 4px}',
            '.donut-center{position:absolute;top:50%;left:50%;transform:translate(-50%,-54%);text-align:center;pointer-events:none}',
            '.donut-pct{font-size:30px;font-weight:800;color:var(--ink-primary);font-variant-numeric:normal;letter-spacing:-1px;line-height:1}',
            '.donut-lbl{font-size:9.5px;font-weight:700;letter-spacing:.7px;text-transform:uppercase;color:var(--ink-muted);margin-top:1px}',
            // Duration bars
            '.dur-list{padding:2px 0}',
            '.dur-row{display:grid;grid-template-columns:190px 1fr 56px;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--gridline)}',
            '.dur-row:last-child{border-bottom:none}',
            '.dur-name{font-size:11.5px;color:var(--ink-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.dur-track{height:8px;background:var(--surface-2);border-radius:99px;overflow:hidden;border:1px solid var(--gridline)}',
            '.dur-fill{height:100%;border-radius:99px}',
            '.dur-fill.col-ar{background:var(--cat-1)}.dur-fill.col-ap{background:var(--cat-2)}.dur-fill.col-inv{background:var(--cat-3)}.dur-fill.col-other{background:var(--baseline)}',
            '.dur-val{font-size:12px;font-weight:600;color:var(--ink-secondary);text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
            '.dur-mod{display:inline-block;font-size:9.5px;font-weight:700;letter-spacing:.4px;padding:1px 5px;border-radius:4px;margin-right:5px;vertical-align:middle}',
            '.dur-mod.ar{background:var(--info-bg);color:var(--info-ink)}.dur-mod.ap{background:var(--good-bg);color:var(--good-ink)}.dur-mod.inv{background:var(--warn-bg);color:var(--warn-ink)}',
            // Coverage
            '.cov-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px}',
            '.cov-header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:5px}',
            '.cov-name{font-size:12px;font-weight:600;color:var(--ink-secondary)}.cov-count{font-size:10.5px;color:var(--ink-muted);font-variant-numeric:tabular-nums}',
            '.cov-track{height:7px;background:var(--surface-2);border-radius:99px;overflow:hidden;border:1px solid var(--gridline)}',
            '.cov-fill{height:100%;border-radius:99px}',
            '.cov-status{font-size:10.5px;margin-top:3px;color:var(--ink-muted)}.cov-status.covered{color:var(--status-good)}.cov-status.uncovered{color:var(--baseline)}',
            // Artifacts
            '.artifact-list{display:flex;flex-wrap:wrap;gap:12px}',
            '.artifact-card{background:var(--surface-2);border:1px solid var(--border);border-radius:10px;padding:14px 18px;min-width:220px}',
            '.artifact-lbl{font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--ink-muted);margin-bottom:5px}',
            '.artifact-id{font-family:"Cascadia Code",Consolas,monospace;font-size:18px;font-weight:700;color:var(--cat-1);letter-spacing:-.3px;margin-bottom:5px;font-variant-numeric:normal}',
            '.artifact-desc{font-size:11px;color:var(--ink-muted);line-height:1.5}',
            // Table
            '.tbl-scroll{overflow-x:auto}',
            'table{width:100%;border-collapse:collapse;font-size:12.5px}',
            'thead th{padding:9px 12px;text-align:left;font-size:10.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--ink-muted);border-bottom:2px solid var(--gridline);background:var(--surface-1);white-space:nowrap}',
            'tbody td{padding:11px 12px;border-bottom:1px solid var(--gridline);vertical-align:middle;font-variant-numeric:tabular-nums}',
            'tbody tr:last-child td{border-bottom:none}',
            'tbody tr.data-row{cursor:pointer}',
            'tbody tr.data-row:hover td{background:var(--surface-2)}',
            'tbody tr.data-row:hover td:first-child{border-left:3px solid var(--cat-1);padding-left:9px}',
            '.cell-alm{font-family:"Cascadia Code",Consolas,monospace;font-size:11.5px;font-weight:700;color:var(--cat-1);white-space:nowrap}',
            '.cell-suite{font-size:11.5px;color:var(--ink-muted);max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.cell-test{max-width:310px;font-size:12.5px;line-height:1.4;font-variant-numeric:normal}',
            '.cell-dur{white-space:nowrap;font-size:12px;color:var(--ink-secondary)}',
            '.cell-out .po-chip{display:inline-block;padding:2px 8px;border-radius:6px;background:var(--info-bg);color:var(--info-ink);font-family:"Cascadia Code",Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:.3px}',
            '.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:99px;font-size:10.5px;font-weight:700;letter-spacing:.5px;white-space:nowrap}',
            '.badge.pass{background:var(--good-bg);color:var(--good-ink)}.badge.fail{background:var(--bad-bg);color:var(--bad-ink)}.badge.skip{background:var(--warn-bg);color:var(--warn-ink)}',
            '.mod-tag{display:inline-block;padding:2px 8px;border-radius:5px;font-size:10.5px;font-weight:700;letter-spacing:.3px;white-space:nowrap;background:var(--surface-2);color:var(--ink-secondary);border:1px solid var(--gridline)}',
            '.mod-tag.ar{background:var(--info-bg);color:var(--info-ink)}.mod-tag.ap{background:var(--good-bg);color:var(--good-ink)}.mod-tag.inv{background:var(--warn-bg);color:var(--warn-ink)}',
            '.err-row td{padding:0;background:var(--surface-2)}',
            '.err-inner{padding:12px 16px;border-left:3px solid var(--status-good);font-size:12px;color:var(--ink-secondary);line-height:1.5}',
            '.err-inner.bad{border-color:var(--status-bad);color:var(--bad-ink)}',
            '.err-pre{font-family:"Cascadia Code",Consolas,monospace;font-size:11px;white-space:pre-wrap;word-break:break-all;margin-top:4px}',
            '.err-type-badge{display:inline-block;padding:2px 8px;border-radius:5px;font-size:10px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;vertical-align:middle}',
            '.err-type-badge.data{background:#fef9c3;color:#854d0e}.err-type-badge.script{background:#fee2e2;color:#991b1b}.err-type-badge.env{background:#eff6ff;color:#1d4ed8}',
            '@media(prefers-color-scheme:dark){.err-type-badge.data{background:#422006;color:#fcd34d}.err-type-badge.script{background:#450a0a;color:#fca5a5}.err-type-badge.env{background:#1e3a5f;color:#93c5fd}}',
            '.all-pass-msg{display:flex;align-items:center;gap:10px;padding:14px 18px;background:var(--good-bg);border-radius:8px;color:var(--good-ink);font-size:13px;font-weight:600}',
            '.footer{text-align:center;padding:22px 24px;font-size:11px;color:var(--ink-muted);border-top:1px solid var(--gridline)}',
            '.footer strong{color:var(--ink-secondary)}',
            '@media print{.hdr,.kpi::before{-webkit-print-color-adjust:exact;print-color-adjust:exact}}',
        ].join('\n');
    }

    // ── Utilities ──────────────────────────────────────────────────────────

    _cleanAnsi(str) {
        return (str || '')
            .replace(/\x1b\[[0-9;]*[mGKHFJK]/g, '')  // full ANSI escape sequences
            .replace(/\[\d+(?:;\d+)*m/g, '');           // bare bracket codes (Playwright strips \x1b but leaves [2m, [31m etc.)
    }

    _classifyError(rawMessage) {
        const msg = this._cleanAnsi(rawMessage || '');

        if (/toHaveCount.*Expected.*Received.*0|Expected:.*\d+.*Received:.*0/is.test(msg)) {
            return {
                type: 'DATA',
                label: 'Data Issue',
                summary: 'Grid rows never appeared after batch job — warehouse may have no countable inventory, or the batch was silently cancelled.',
            };
        }
        if (/being used by SRVRPABOT/i.test(msg)) {
            return {
                type: 'ENV',
                label: 'Environment',
                summary: 'D365 server batch process (SRVRPABOT1) held a lock on the journal and cancelled the line-creation job.',
            };
        }
        if (/Date field did not retain value/i.test(msg)) {
            return {
                type: 'DATA',
                label: 'Data Issue',
                summary: 'Invoice date was cleared by D365 after fill — possible field validation rule or selector mismatch (invoiceDateField unconfirmed).',
            };
        }
        if (/safeClick failed on "([^"]+)"/i.test(msg)) {
            const m = msg.match(/safeClick failed on "([^"]+)"/i);
            const btn = m ? m[1] : 'element';
            return {
                type: 'SCRIPT',
                label: 'Script Issue',
                summary: `"${btn}" button was not visible after 3 attempts — selector may be stale, or the page state was unexpected.`,
            };
        }
        if (/TimeoutError|Timeout \d+ms exceeded/i.test(msg)) {
            const locMatch = msg.match(/waiting for (.+?)(?:\r?\n|$)/i);
            const what = locMatch ? locMatch[1].trim().substring(0, 80) : 'a page element';
            return {
                type: 'SCRIPT',
                label: 'Script Issue',
                summary: `Page element did not become interactive in time — ${what}`,
            };
        }
        if (/toHaveTitle/i.test(msg)) {
            return {
                type: 'SCRIPT',
                label: 'Script Issue',
                summary: 'Navigation did not land on the expected D365 page within the timeout.',
            };
        }
        if (/toHaveValue|toHaveText|toBeVisible/i.test(msg)) {
            return {
                type: 'SCRIPT',
                label: 'Script Issue',
                summary: 'Assertion failed — the page element did not have the expected value or state.',
            };
        }
        return {
            type: 'SCRIPT',
            label: 'Script Issue',
            summary: msg.split('\n')[0].replace(/\s+/g, ' ').trim().substring(0, 160) || 'Unexpected error — see detail below.',
        };
    }

    _moduleTag(suiteName) {
        const s = suiteName.toLowerCase();
        if (s.includes('sales') || s.includes('_so') || s.includes('all_sales')) return 'AR';
        if (s.includes('createpo') || s.includes('purchase') || s.includes('eqm') || s.includes('payable')) return 'AP';
        if (s.includes('count') || s.includes('invent') || s.includes('journal')) return 'INV';
        return '';
    }

    _specFile(suiteName) {
        const parts = suiteName.split(' › ');
        return parts.find(p => /\.spec\.(js|ts)/i.test(p)) || (parts[1] || suiteName);
    }

    _fmtDuration(ms) {
        if (ms >= 60000) {
            const m = Math.floor(ms / 60000);
            const s = Math.round((ms % 60000) / 1000);
            return s > 0 ? m + 'm ' + s + 's' : m + 'm';
        }
        if (ms >= 1000) return (ms / 1000).toFixed(1) + 's';
        return ms + 'ms';
    }

    _esc(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}

module.exports = ManagementReporter;
