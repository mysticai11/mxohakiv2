#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const mobileDir = path.join(repoRoot, 'mobile');
const baselinePath = path.join(mobileDir, 'eslint-baseline.json');
const updateMode = process.argv.includes('--update-baseline');

const res = spawnSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['eslint', '.', '--format', 'json'],
  {
    cwd: mobileDir,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    shell: process.platform === 'win32',
  }
);

if (!res.stdout || !res.stdout.trim().startsWith('[')) {
  console.error('Failed to run ESLint JSON output:', res.stderr || res.error || 'empty stdout');
  process.exit(2);
}

const results = JSON.parse(res.stdout);
const errorCounts = {};
const warningCounts = {};
let totalErrors = 0;
let totalWarnings = 0;

for (const fileResult of results) {
  const rel = path.relative(mobileDir, fileResult.filePath).replace(/\\/g, '/');
  totalErrors += fileResult.errorCount || 0;
  totalWarnings += fileResult.warningCount || 0;
  for (const msg of fileResult.messages || []) {
    const rule = msg.ruleId || 'unknown';
    const key = `${rel}::${rule}`;
    if (msg.severity === 2) {
      errorCounts[key] = (errorCounts[key] || 0) + 1;
    } else if (msg.severity === 1) {
      warningCounts[key] = (warningCounts[key] || 0) + 1;
    }
  }
}

const sortObj = (obj) =>
  Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));

const sortedErrors = sortObj(errorCounts);
const sortedWarnings = sortObj(warningCounts);

if (updateMode) {
  const payload = {
    generatedAt: new Date().toISOString(),
    totalErrors,
    totalWarnings,
    errorsByFileRule: sortedErrors,
    warningsByFileRule: sortedWarnings,
  };
  fs.writeFileSync(baselinePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Updated ${path.relative(repoRoot, baselinePath)}: ${totalErrors} errors, ${totalWarnings} warnings.`);
  process.exit(0);
}

if (!fs.existsSync(baselinePath)) {
  console.error('Missing mobile/eslint-baseline.json. Run with --update-baseline first.');
  process.exit(1);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
const baseErrors = baseline.errorsByFileRule || {};
const baseWarnings = baseline.warningsByFileRule || {};
const regressions = [];

for (const [key, count] of Object.entries(sortedErrors)) {
  const allowed = baseErrors[key] || 0;
  if (count > allowed) {
    regressions.push({ kind: 'error', key, count, allowed });
  }
}

for (const [key, count] of Object.entries(sortedWarnings)) {
  const allowed = baseWarnings[key] || 0;
  if (count > allowed) {
    regressions.push({ kind: 'warning', key, count, allowed });
  }
}

if (regressions.length > 0) {
  console.error(`ESLint ratchet FAILED: ${regressions.length} new regression(s) above baseline:`);
  for (const r of regressions) {
    console.error(`  - [${r.kind}] ${r.key}: ${r.count} (baseline ${r.allowed})`);
  }
  process.exit(1);
}

console.log(
  `ESLint ratchet PASSED: ${totalErrors} errors (baseline ${baseline.totalErrors}), ${totalWarnings} warnings (baseline ${baseline.totalWarnings}).`
);
