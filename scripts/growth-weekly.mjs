#!/usr/bin/env node
/**
 * 每周手动运行增长分析任务（growth:weekly）：
 * 仅手动触发，不启用定时服务，不自动改标题、发文、删页或提交索引。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const readIfExists = (rel) => {
  const p = path.resolve(ROOT, rel);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
};

const kwAudit = readIfExists('private/reports/keywords-audit.json');
const serpDiff = readIfExists('private/reports/serp-diff.json');
const dataVal = readIfExists('private/reports/data-validate.json');

const weekly = {
  generatedAt: '2026-12-31',
  triggerMode: 'manual_cli_only',
  cronEnabled: false,
  autoPublishEnabled: false,
  inputsChecked: {
    dataValidation: dataVal?.overallStatus || 'NOT_RUN',
    keywordsAudit: kwAudit?.status || 'NOT_RUN',
    serpDiff: serpDiff?.status || 'NOT_RUN',
  },
  comparabilityCheck: serpDiff?.snapshotsCount >= 2 ? 'COMPARABLE' : 'INSUFFICIENT_SNAPSHOTS',
  anomalies: [],
  recommendations: [
    '获得授权 Google Search Console 与 Bing Webmaster Tools 导出后，使用 npm run serp:import <file> 导入并运行 npm run serp:diff。',
    '针对高曝光低点击页面（待真实数据到达）优先复核 Title/Description 与首屏 Answer-First 承诺。',
    '复核 14 条双值冲突套餐及 JC-034 历史条目，仅在取得同条件新证据后解除冻结。',
  ],
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/growth-weekly.json'), JSON.stringify(weekly, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(weekly, null, 2));
