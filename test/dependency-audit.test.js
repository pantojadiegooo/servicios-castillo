import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAudit } from '../src/castle-gate/controls/dependencies.js';

const counts = { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 };
function audit(status, overrides) {
  return { status, stdout: JSON.stringify({metadata: { vulnerabilities: {...counts, ...overrides} }}) };
}
test('npm audit retains critical findings on nonzero exit', () => {
  assert.deepEqual(parseAudit(audit(0)), counts);
  assert.equal(parseAudit(audit(1, {critical: 1, total: 1})).critical, 1);
});
test('incomplete audit evidence is rejected', () => {
  for (const result of [
    {status: 1, stdout: 'not JSON'}, {status: 0, stdout: '{}'}, audit(1), audit(2),
    audit(0, {critical: 2}), audit(0, {high: -1}), {...audit(0), signal:'SIGTERM'},
    {...audit(0), error:new Error('timeout')}
  ]) assert.equal(parseAudit(result), null);
});
