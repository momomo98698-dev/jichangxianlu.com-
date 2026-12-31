#!/usr/bin/env node
/**
 * 内链严格审计（links:audit）：读取真实构建图谱，断言 0 断链、0 孤页、0 外链漏 rel="noopener noreferrer"。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const g = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'private/reports/links-graph.json'), 'utf8'));

const pass = g.brokenCount === 0 && g.orphanCount === 0 && g.externalMissingNoopener.length === 0;
const report = {
  generatedAt: '2026-12-31',
  status: pass ? 'PASS' : 'FAIL',
  totalPages: g.totalPages,
  totalRealInternalLinks: g.totalInternalEdges,
  brokenCount: g.brokenCount,
  orphanCount: g.orphanCount,
  externalMissingNoopenerCount: g.externalMissingNoopener.length,
  broken: g.broken,
  orphans: g.orphans,
  externalMissingNoopener: g.externalMissingNoopener.slice(0, 20),
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/links-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!pass) process.exit(1);
