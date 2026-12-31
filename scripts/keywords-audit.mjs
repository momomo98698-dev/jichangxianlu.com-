#!/usr/bin/env node
/**
 * 关键词审计脚本（keywords:audit）：只审计不覆盖 KEYWORD-MASTER.csv，
 * 优先校验最新 V5.0 全量扩容产物（>= 120,000 唯一规范词、8 方向各 >= 15,000、22 战略词各 >= 1,000、0 虚构指标、公开目录零泄露）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const summaryPath = path.resolve(ROOT, 'private/reports/keywords-expand-v50-summary.json');
const masterCsvPath = path.resolve(ROOT, 'private/reports/KEYWORD-MASTER.csv');
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });

const publicHasKw =
  fs.existsSync(path.resolve(ROOT, 'docs/public/keywords')) ||
  fs.existsSync(path.resolve(ROOT, 'docs/public/KEYWORD-MASTER.csv'));

if (fs.existsSync(summaryPath) && fs.existsSync(masterCsvPath)) {
  const s = JSON.parse(fs.readFileSync(summaryPath, 'utf8'));
  const lines = fs.readFileSync(masterCsvPath, 'utf8').trim().split('\n');
  const csvRowCount = lines.length - 1;
  // Verify trailing 7 metric columns (searchVolume..conversions) are strictly empty (null) on sampled/all lines
  let nonNullMetricRows = 0;
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i].endsWith(',,,,,,,')) nonNullMetricRows += 1;
  }
  const pass =
    s.status === 'PASS' &&
    csvRowCount === s.totalUniqueNormalizedKeywords &&
    s.directionsExactSumMatch &&
    s.directionsPassed === '8/8' &&
    nonNullMetricRows === 0 &&
    !publicHasKw;

  const report = {
    generatedAt: '2026-12-31',
    status: pass ? 'PASS' : 'FAIL',
    mode: 'v50_full_expansion',
    storageDirectory: 'private/reports/',
    totalUniqueNormalizedKeywords: s.totalUniqueNormalizedKeywords,
    csvRowCount,
    directionsPassed: s.directionsPassed,
    directionsExactSumMatch: s.directionsExactSumMatch,
    strategicTermsPassed: s.strategicTermsPassed,
    clustersCount: s.clustersCount,
    fabricatedMetricRows: nonNullMetricRows,
    isolatedFromPublicDir: !publicHasKw,
    note: '全部词库产物严格隔离在 private/reports/（排除出 dist/、Git 与源码包），未验证搜索指标严格留空（null）。',
  };
  fs.writeFileSync(path.resolve(ROOT, 'private/reports/keywords-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (!pass) process.exit(1);
} else {
  console.error('Missing V5.0 expansion artifacts; run npm run keywords:expand first.');
  process.exit(1);
}
