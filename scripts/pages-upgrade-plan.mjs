#!/usr/bin/env node
/**
 * 页面升级与后续扩展规划（pages:upgrade-plan）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const matrix = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'private/reports/pages-matrix.json'), 'utf8'));
const thinCandidates = matrix.pages.filter((p) => !p.noindex && p.url !== '/' && p.rawHanApprox < 800);

const plan = {
  generatedAt: '2026-12-31',
  totalBuiltPages: matrix.totalPages,
  thinPageAuditCount: thinCandidates.length,
  thinCandidates,
  nextAuthorizedPhases: [
    { item: '导入获授权 GSC / Bing 分市场搜索快照并运行 serp:diff', status: 'BLOCKED_PENDING_AUTH' },
    { item: '获得自有或授权网络环境后采集晚高峰与非高峰配对实测样本', status: 'BLOCKED_PENDING_AUTH' },
    { item: '人工复核 14 条双值冲突套餐及 JC-014/JC-054 原始条款', status: 'NEEDS_HUMAN_REVIEW' },
    { item: '在真实 Apache 2.4+ 主机复核 .htaccess、WASM MIME 与单跳 301', status: 'NOT_RUN' },
  ],
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/pages-upgrade-plan.json'), JSON.stringify(plan, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ status: 'PASS', totalBuiltPages: plan.totalBuiltPages, thinPageAuditCount: plan.thinPageAuditCount }, null, 2));
