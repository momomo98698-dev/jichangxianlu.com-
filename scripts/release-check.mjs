#!/usr/bin/env node
/**
 * 综合验收总控脚本（release:check）：顺序运行全部静态校验并写入总验收报告。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const steps = [
  ['check', {}],
  ['test', {}],
  ['data:validate', {}],
  ['research:recalculate', {}],
  ['keywords:audit', {}],
  ['pages:matrix', {}],
  ['pages:upgrade-plan', {}],
  ['content:count', {}],
  ['content:audit', {}],
  ['links:graph', {}],
  ['links:audit', {}],
  ['links:recommend', {}],
  ['seo:audit', { INDEXABLE: process.env.INDEXABLE ?? 'false' }],
  ['privacy:audit', {}],
];

const results = [];
let failed = false;

for (const [scriptName, extraEnv] of steps) {
  const started = Date.now();
  try {
    execFileSync(npmCmd, ['run', scriptName], {
      cwd: ROOT,
      env: { ...process.env, ...extraEnv },
      stdio: 'pipe',
      encoding: 'utf8',
    });
    results.push({ command: `npm run ${scriptName}`, status: 'PASS', exitCode: 0, durationMs: Date.now() - started });
  } catch (err) {
    failed = true;
    results.push({
      command: `npm run ${scriptName}`,
      status: 'FAIL',
      exitCode: err.status ?? 1,
      durationMs: Date.now() - started,
      stderr: String(err.stderr || err.stdout || err.message).slice(-600),
    });
  }
}

const summary = {
  generatedAt: '2026-12-31',
  overallStatus: failed ? 'FAIL' : 'PASS',
  passed: results.filter((r) => r.status === 'PASS').length,
  failed: results.filter((r) => r.status === 'FAIL').length,
  results,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/release-check.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(summary, null, 2));
if (failed) process.exit(1);
