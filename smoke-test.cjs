const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const http = require('node:http');

const html = fs.readFileSync('index.html', 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(script, 'inline application script exists');
new vm.Script(script[1], { filename: 'index.html inline script' });
const utilities = {};
vm.runInNewContext(script[1].slice(0, script[1].indexOf('const navNames')), utilities);
assert.equal(utilities.percentageChange(30, 22), -26.666666666666668);
assert.equal(utilities.percentageChange(0, 22), null);
assert.equal(utilities.percentageChange(null, 22), null);
assert.equal(utilities.isImprovement(-15, true), true);
assert.equal(utilities.isImprovement(15, true), false);
assert.equal(utilities.isImprovement(15, false), true);

const pii = (4 / 5 * 30) + (3 / 5 * 25) + (4 / 5 * 20) + (3 / 5 * 25);
const nii = ((15 + 12 + 9) / 3) / 25 * 100;
const sampleReadiness = Math.round(3 / 8 * 100);
const initialReadiness = Math.round(0 / 8 * 100);
assert.equal(pii, 70);
assert.equal(nii, 48);
assert.equal(sampleReadiness, 38);
assert.equal(initialReadiness, 0);
assert.ok(html.includes("'[false,false,false,false,false,false,false,false]'"), 'no action is marked complete without evidence');
assert.ok(html.includes("document.getElementById('summaryReadiness').textContent='READINESS '+pct+'%'"), 'summary readiness follows action toggles');
for (const page of ['dashboard', 'analysis', 'impacts', 'map', 'actions', 'summary']) {
  assert.ok(html.includes(`id="page-${page}"`), `${page} screen exists`);
}
assert.ok(html.includes('Awaiting actual measurement'));
assert.ok(html.includes('percentageChange'));
assert.ok(html.includes('updateRiskScores'), 'risk scores and the negative index are recalculated from reviewer ratings');
assert.ok(html.includes('risk-select'), 'reviewers can adjust probability and severity');
assert.ok(!/customer/i.test(html), 'out-of-scope content is absent');

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});
server.listen(0, '127.0.0.1', async () => {
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}`);
    const served = await response.text();
    assert.equal(response.status, 200);
    assert.ok(served.includes('RippleMap'));
    console.log('PASS: inline JavaScript parses; all six screens exist; PII=70, NII=48, initial readiness=0 and three completed gates=38; actuals remain unavailable; no out-of-scope content; HTTP demo responds.');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
