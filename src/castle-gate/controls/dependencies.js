import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

function inspectManifest(pkgPath, record) {
  if (!fs.existsSync(pkgPath)) {
    record('DEP-01', 'Manifest Existence', 'package.json must exist in repository root', 'CRITICAL', 50);
    return;
  }
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) throw new TypeError();
  } catch {
    record('DEP-01-PARSE', 'Manifest JSON Syntax', 'package.json is unreadable or malformed', 'CRITICAL', 50);
    return;
  }
  if (!pkg.engines?.node) {
    record('DEP-05', 'Engine Runtime Pinning', 'engines.node is recommended for reproducible builds', 'LOW', 5);
  }
  for (const [name, version] of Object.entries({ ...pkg.dependencies, ...pkg.devDependencies })) {
    if (typeof version === 'string' && (/^(git:\/\/|github:)/.test(version) || (version.startsWith('git+') && !version.includes('#')))) {
      record('DEP-04', 'Unpinned Git Dependency', `Dependency "${name}" uses an unpinned git URI`, 'MEDIUM', 10);
    }
  }
}

export function parseAudit(result) {
  if (result.error || result.signal || ![0, 1].includes(result.status)) return null;
  try {
    const report = JSON.parse(result.stdout);
    const counts = report.metadata?.vulnerabilities;
    if (report.error || !counts) return null;
    const values = ['info', 'low', 'moderate', 'high', 'critical'].map(k => counts[k]);
    if (!values.every(n => Number.isSafeInteger(n) && n >= 0)) return null;
    if (values.reduce((sum, n) => sum + n, 0) !== counts.total) return null;
    if (result.status === 1 && counts.total === 0) return null;
    return counts;
  } catch {
    return null;
  }
}

function inspectAudit(targetDir, record) {
  const args = ['audit', '--json', '--ignore-scripts', '--package-lock-only', '--include=dev', '--include=optional', '--include=peer'];
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? 'cmd.exe' : 'npm', windows ? ['/d', '/c', 'npm', ...args] : args,
    { cwd: targetDir, encoding: 'utf8', timeout: 60000, maxBuffer: 16 * 1024 * 1024 });
  const counts = parseAudit(result);
  if (!counts) {
    record('DEP-03-INVALID', 'Audit unavailable', 'npm audit did not produce a valid report', 'CRITICAL', 100);
    return;
  }
  if (counts.critical) {
    record('DEP-03-CRIT', 'Critical CVE Vulnerabilities', `Found ${counts.critical} critical vulnerabilities in npm audit`, 'CRITICAL', counts.critical * 30);
  }
  if (counts.high) {
    record('DEP-03-HIGH', 'High Severity CVE Vulnerabilities', `Found ${counts.high} high severity vulnerabilities in npm audit`, 'HIGH', counts.high * 15);
  }
}

export function evaluateDependencies(targetDir, options = {}) {
  const findings = [];
  let score = 100;
  function record(id, name, rule, severity, penalty) {
    findings.push({ id, name, rule, severity, isGateBreaker: severity === 'CRITICAL' });
    score = Math.max(0, score - penalty);
  }
  const pkgPath = path.join(targetDir, 'package.json');
  const hasManifest = fs.existsSync(pkgPath);
  const hasLockfile = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'].some(file => fs.existsSync(path.join(targetDir, file)));
  inspectManifest(pkgPath, record);
  if (!hasLockfile) {
    record('DEP-02', 'Lockfile Integrity', 'Deterministic lockfile (package-lock.json / pnpm-lock.yaml / yarn.lock) is required', 'HIGH', 25);
  } else if (hasManifest && !options.skipAudit) {
    inspectAudit(targetDir, record);
  }
  return dependencyReport(findings, score, hasManifest, hasLockfile);
}

function dependencyReport(findings, score, hasManifest, hasLockfile) {
  const gateBreakersActive = findings.filter(finding => finding.isGateBreaker).length;
  return {
    domainId: 'DOM-02',
    domainName: 'Dependency & Supply Chain Health',
    score,
    status: gateBreakersActive === 0 && score >= 70 ? 'PASS' : 'FAIL',
    gateBreakersActive,
    findings,
    summary: { hasManifest, hasLockfile, issuesCount: findings.length }
  };
}
