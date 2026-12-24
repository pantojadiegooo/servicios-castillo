import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { evaluateCodeQuality } from '../src/castle-gate/controls/code-quality.js';
import { after, describe, it } from 'node:test';
import assert from 'node:assert';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

import { runCastleGate } from '../src/castle-gate/engine.js';
import { verifyCertificate, generateValidationId } from '../src/castle-gate/certificate.js';

describe('Castle Gate Engine — CQS v1.1 Verification Suite', () => {
  const { root, passDir, failDir, fakeId, connection } = createFixtures();

  registerSyntaxTest(root);

  registerPassingTest(passDir);

  registerBlockedTest(failDir, fakeId, connection);

  registerCertificateTest(passDir);

  it('4. Validation ID Format: Follows strict CG-YYYY-XXXXXX taxonomy', () => {
    const id = generateValidationId();
    const regex = /^CG-\d{4}-[0-9A-F]{6}$/;
    assert.ok(regex.test(id), `Validation ID "${id}" must match CG-YYYY-XXXXXX pattern`);
  });

  registerCliEvaluation(passDir, failDir);

  registerCliError();

  registerDeterminismTest(passDir);
});

function createFixtures() {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'castle-probes-'));
  after(() => fs.rmSync(root, { recursive: true, force: true }));
  const passDir = path.join(root, 'pass');
  const failDir = path.join(root, 'fail');
  fs.cpSync('test/fixtures/pass-project', passDir, { recursive: true });
  fs.cpSync('test/fixtures/fail-project', failDir, { recursive: true });
  fs.mkdirSync(path.join(failDir, 'src'), { recursive: true });
  const { fakeId, connection } = writeNegativeFixture(failDir);
  return { root, passDir, failDir, fakeId, connection };
}

function writeNegativeFixture(failDir) {
  const fakeId = 'AKIA' + randomBytes(8).toString('hex').toUpperCase();
  const connection = new URL('postgres://db.invalid:5432/test');
  connection.username = 'mock';
  connection.password = randomBytes(16).toString('hex');
  fs.writeFileSync(path.join(failDir, 'src/config.js'),
    'export const fixture = ' + JSON.stringify({ fakeId, databaseUri: connection.href }) + ';');
  return { fakeId, connection };
}

function registerSyntaxTest(root) {
  it('checks ESM syntax without executing project JavaScript', () => {
    const syntax = path.join(root, 'syntax');
    fs.mkdirSync(syntax);
    const file = path.join(syntax, 'example.mjs');
    fs.writeFileSync(file, 'export const valid = true; throw Error("not executed");');
    assert.equal(evaluateCodeQuality(syntax).status, 'PASS');
    fs.writeFileSync(file, 'export const broken = ;');
    assert.equal(evaluateCodeQuality(syntax).status, 'FAIL');
  });
}

function registerPassingTest(passDir) {
  it('1. PASS Fixture: Successfully passes C1/C2 policy with zero Gate Breakers', async () => {
    const res = await runCastleGate(passDir, { level: 'C1', skipAudit: true });
    assert.strictEqual(res.exitCode, 0, 'Exit code must be 0 for clean project');
    assert.strictEqual(res.evaluation.status, 'PASS');
    assert.strictEqual(res.evaluation.gateBreakersActive, 0);
    assert.strictEqual(res.evaluation.secretsDetected, 0);
    assert.ok(res.evaluation.score >= 60.0, 'Score must meet C1 threshold');
    assert.ok(fs.existsSync(res.artifacts.certPath), 'Certificate file must be written');
    assert.ok(fs.existsSync(res.artifacts.htmlPath), 'HTML compliance report must be written');
  });
}

function registerBlockedTest(failDir, fakeId, connection) {
  it('2. FAIL Fixture: Correctly blocks release on active Gate Breakers (Secrets)', async () => {
    const res = await runCastleGate(failDir, { level: 'C1', skipAudit: true });
    assert.strictEqual(res.exitCode, 1, 'Exit code must be 1 when Gate Breakers active');
    assert.strictEqual(res.evaluation.status, 'FAIL');
    assert.ok(res.evaluation.gateBreakersActive >= 2, 'Must detect at least 2 gate breakers');
    assert.ok(res.evaluation.secretsDetected >= 2, 'Must detect at least 2 secrets');
    for (const file of fs.readdirSync(path.join(failDir, '.castle'))) {
      const result = fs.readFileSync(path.join(failDir, '.castle', file), 'utf8');
      assert.ok(!result.includes(fakeId) && !result.includes(connection.password));
    }
  });
}

function registerCertificateTest(passDir) {
  it('3. Cryptographic Certificate: Verifies valid digest and detects tampering', async () => {
    const res = await runCastleGate(passDir, { level: 'C1', skipAudit: true });
    const verifyRes = verifyCertificate(res.artifacts.certPath);
    assert.strictEqual(verifyRes.valid, true, 'Certificate signature must verify against payload');

    // Test tampering
    const certData = JSON.parse(fs.readFileSync(res.artifacts.certPath, 'utf8'));
    certData.score = 99.99; // Malicious modification
    const tamperedPath = path.join(path.dirname(res.artifacts.certPath), 'tampered-cert.json');
    fs.writeFileSync(tamperedPath, JSON.stringify(certData), 'utf8');

    const tamperRes = verifyCertificate(tamperedPath);
    assert.strictEqual(tamperRes.valid, false, 'Tampered certificate must fail verification');
  });
}

function registerCliEvaluation(passDir, failDir) {
  it('5. CLI Execution: Exits 0 on clean target and 1 on defective target', () => {
    const cliPath = path.resolve('bin/castle-gate.js');
    
    // Test PASS on fixture
    const passCmd = `node "${cliPath}" scan --dir "${passDir}" --level C1 --skip-audit --json`;
    const passOutput = execSync(passCmd, { encoding: 'utf8' });
    const passJson = JSON.parse(passOutput);
    assert.strictEqual(passJson.exitCode, 0);

    // Test FAIL on fixture (expect non-zero exit code)
    let failThrew = false;
    try {
      const failCmd = `node "${cliPath}" scan --dir "${failDir}" --level C1 --skip-audit --json`;
      execSync(failCmd, { encoding: 'utf8' });
    } catch (e) {
      failThrew = true;
      assert.strictEqual(e.status, 1, 'CLI must exit with code 1 on failed evaluation');
    }
    assert.ok(failThrew, 'CLI execution on fail fixture must exit with error');
  });
}

function registerCliError() {
  it('6. CLI Error Handling: Returns exit code 2 on invalid policy level', () => {
    const cliPath = path.resolve('bin/castle-gate.js');
    let errorThrew = false;
    try {
      execSync(`node "${cliPath}" scan --level C99`, { encoding: 'utf8', stdio: 'pipe' });
    } catch (e) {
      errorThrew = true;
      assert.strictEqual(e.status, 2, 'CLI must exit with code 2 on config error');
    }
    assert.ok(errorThrew, 'Invalid config must exit with code 2');
  });
}

function registerDeterminismTest(passDir) {
  it('7. Determinism: Successive evaluations produce identical control scores', async () => {
    const run1 = await runCastleGate(passDir, { level: 'C1', skipAudit: true });
    const run2 = await runCastleGate(passDir, { level: 'C1', skipAudit: true });

    assert.strictEqual(run1.evaluation.score, run2.evaluation.score, 'Scores must be identical');
    assert.strictEqual(run1.evaluation.status, run2.evaluation.status, 'Status must be identical');
    assert.strictEqual(run1.evaluation.gateBreakersActive, run2.evaluation.gateBreakersActive);
  });
}
