import { domainReport } from './domain-report.js';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function findFiles(dir, exts, list = [], baseDir = dir) {
  if (!fs.existsSync(dir)) return list;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      if (!['node_modules', '.git', '.astro', 'dist', '.castle'].includes(entry.name)) {
        findFiles(fullPath, exts, list, baseDir);
      }
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (exts.includes(ext)) {
        list.push({ fullPath, relPath, size: fs.statSync(fullPath).size });
      }
    }
  }
  return list;
}

function checkDebug(content, relPath, findings) {
  let penalty = 0;
  // CODE-03: debugger statements in source
  if (content.includes('debugger;')) {
    findings.push({
      id: 'CODE-03-DEBUG',
      name: 'Debugger Statement in Source',
      file: relPath,
      rule: 'Avoid committing active `debugger;` breakpoints in release code',
      severity: 'MEDIUM',
      isGateBreaker: false
    });
    penalty += 10;
  }
  return penalty;
}

function checkSyntax(fullPath, relPath, findings) {
  let penalty = 0;
  // CODE-02: syntax / parse check for plain JS files
  if (relPath.endsWith('.js') || relPath.endsWith('.mjs') || relPath.endsWith('.cjs')) {
    // Check in Node's actual module mode without running target code or loading project hooks.
    const check = spawnSync(process.execPath, ['--check', path.resolve(fullPath)], {
      env: {}, stdio: 'ignore', timeout: 10000
    });
    if (check.error || check.signal || check.status !== 0) {
      findings.push({
        id: 'CODE-02-SYNTAX',
        name: 'JavaScript Syntax Error',
        file: relPath,
        rule: 'Node syntax validation failed or did not complete',
        severity: 'CRITICAL',
        isGateBreaker: true
      });
      penalty += 35;
    }
  }
  return penalty;
}

function checkAssets(assetFiles, findings) {
  let penalty = 0;
  for (const { relPath, size } of assetFiles) {
    // 5MB threshold
    if (size > 5 * 1024 * 1024) {
      findings.push({
        id: 'CODE-04-SIZE',
        name: 'Uncompressed Large Asset',
        file: relPath,
        rule: `Asset exceeds 5MB (${(size / 1024 / 1024).toFixed(2)} MB)`,
        severity: 'LOW',
        isGateBreaker: false
      });
      penalty += 5;
    }
  }
  return penalty;
}

export function evaluateCodeQuality(targetDir) {
  const findings = [];
  let score = 100;

  const srcFiles = findFiles(targetDir, ['.js', '.ts', '.astro', '.jsx', '.tsx', '.mjs', '.cjs'], [], targetDir);

  for (const { fullPath, relPath } of srcFiles) {
    if (relPath.includes('src/castle-gate/')) continue;

    let content = '';
    try {
      content = fs.readFileSync(fullPath, 'utf8');
    } catch {
      continue;
    }

    score -= checkDebug(content, relPath, findings);
    score -= checkSyntax(fullPath, relPath, findings);
  }

  // CODE-04: Asset size check
  const assetFiles = findFiles(targetDir, ['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.zip', '.pdf'], [], targetDir);
  score -= checkAssets(assetFiles, findings);

  return domainReport('DOM-03', 'Static Code Quality & Architecture', score, findings, {
    sourceFilesScanned: srcFiles.length,
    assetsScanned: assetFiles.length
  });
}
