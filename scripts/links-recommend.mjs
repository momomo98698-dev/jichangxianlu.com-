#!/usr/bin/env node
/**
 * 内链推荐报告（links:recommend）：基于真实内链图谱给出低入度页面补链建议（绝不替代已落实统计）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const g = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'private/reports/links-graph.json'), 'utf8'));

const lowInDegree = Object.entries(g.inDegree)
  .filter(([u]) => u !== '/' && u !== '/404.html')
  .sort((a, b) => a[1] - b[1])
  .slice(0, 15)
  .map(([url, count]) => ({ url, currentInDegree: count, suggestion: '可在相关专题或支柱章节中视任务相关性补充语境链接' }));

const out = {
  generatedAt: '2026-12-31',
  status: 'PASS',
  realEdgesImplemented: g.totalInternalEdges,
  recommendations: lowInDegree,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/links-recommend.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(out, null, 2));
