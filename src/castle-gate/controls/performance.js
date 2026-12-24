import { domainReport } from './domain-report.js';
import fs from 'node:fs';
import path from 'node:path';

function checkViewport(targetDir, full, findings) {
  let penalty = 0;
  const html = fs.readFileSync(full, 'utf8');
  // PERF-01: Viewport tag
  if (!html.includes('<meta name="viewport"') && !html.includes("<meta name='viewport'")) {
    findings.push({
      id: 'PERF-01-VIEWPORT',
      name: 'Missing Responsive Viewport Meta Tag',
      file: path.relative(targetDir, full),
      rule: 'Missing `<meta name="viewport" content="width=device-width, initial-scale=1.0">`',
      severity: 'HIGH',
      isGateBreaker: false
    });
    penalty += 10;
  }
  return penalty;
}

function inspectOutput(targetDir, dir, findings) {
  let bytes = 0;
  let penalty = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = inspectOutput(targetDir, full, findings);
      bytes += nested.bytes;
      penalty += nested.penalty;
    } else if (entry.isFile()) {
      if (entry.name.endsWith('.js')) bytes += fs.statSync(full).size;
      if (entry.name.endsWith('.html')) penalty += checkViewport(targetDir, full, findings);
    }
  }
  return { bytes, penalty };
}

function checkAnimations(targetDir, findings) {
  let penalty = 0;
  // PERF-03: Canvas Lifecycle & Memory Safety
  const componentsDir = path.join(targetDir, 'src', 'components');
  if (fs.existsSync(componentsDir)) {
    const files = fs.readdirSync(componentsDir).filter(f => f.endsWith('.astro') || f.endsWith('.js'));
    for (const f of files) {
      const content = fs.readFileSync(path.join(componentsDir, f), 'utf8');
      if (content.includes('requestAnimationFrame') && !content.includes('cancelAnimationFrame')) {
        findings.push({
          id: 'PERF-03-RAF-LEAK',
          name: 'Uncanceled Animation Frame Loop',
          file: `src/components/${f}`,
          rule: 'Components using requestAnimationFrame must implement cancelAnimationFrame or observer unmount to prevent memory leaks',
          severity: 'HIGH',
          isGateBreaker: false
        });
        penalty += 10;
      }
    }
  }
  return penalty;
}

export function evaluatePerformance(targetDir) {
  const findings = [];
  let score = 100;

  const distDir = path.join(targetDir, 'dist');
  let jsBundleSizeTotal = 0;

  // Check dist output assets if available
  if (fs.existsSync(distDir)) {
    const { bytes, penalty } = inspectOutput(targetDir, distDir, findings);
    jsBundleSizeTotal = bytes;
    score -= penalty;
  }

  // PERF-02: Total client JS budget (< 300KB)
  if (jsBundleSizeTotal > 300 * 1024) {
    findings.push({
      id: 'PERF-02-BUNDLE',
      name: 'Client JavaScript Budget Exceeded',
      rule: `Total client JS (${(jsBundleSizeTotal / 1024).toFixed(1)} KB) exceeds 300KB budget`,
      severity: 'MEDIUM',
      isGateBreaker: false
    });
    score -= 15;
  }

  score -= checkAnimations(targetDir, findings);

  return domainReport('DOM-05', 'Web Performance & Core Web Vitals Hygiene', score, findings, {
    jsBundleSizeBytes: jsBundleSizeTotal
  });
}
