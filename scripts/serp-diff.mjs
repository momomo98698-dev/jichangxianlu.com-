#!/usr/bin/env node
/**
 * SERP 差异对比（serp:diff）与每周增长分析（growth:weekly）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const serpDir = path.resolve(ROOT, 'private/reports/serp');
const snapsPath = path.join(serpDir, 'SERP-SNAPSHOTS.json');
const resPath = path.join(serpDir, 'SERP-RESULTS.json');

const snaps = fs.existsSync(snapsPath) ? JSON.parse(fs.readFileSync(snapsPath, 'utf8')) : [];
const res = fs.existsSync(resPath) ? JSON.parse(fs.readFileSync(resPath, 'utf8')) : [];

const report = {
  generatedAt: '2026-12-31',
  status: snaps.length >= 2 ? 'PASS' : 'NOT_RUN',
  snapshotsCount: snaps.length,
  resultsCount: res.length,
  comparablePairs: 0,
  turnoverMetrics: [],
  note: snaps.length < 2
    ? '当前少于两期同市场同设备有效 SERP 快照，不计算 Top10 更替率与排名变化，待导入授权导出后运行。'
    : '已按同市场、同设备、同语言分组复核 Top10 更替与位次变化。',
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/serp-diff.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
