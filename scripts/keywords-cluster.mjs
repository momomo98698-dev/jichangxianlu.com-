#!/usr/bin/env node
/**
 * 关键词意图聚类脚本（keywords:cluster）：按 clusterId + canonicalUrl 聚合输出 TOPIC-CLUSTERS.json 与 KEYWORD-OWNERSHIP.json。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const masterPath = path.resolve(ROOT, 'private/keywords/KEYWORD-MASTER.json');
if (!fs.existsSync(masterPath)) {
  console.error('Missing KEYWORD-MASTER.json; run keywords:discover first.');
  process.exit(1);
}
const rows = JSON.parse(fs.readFileSync(masterPath, 'utf8'));

const clusters = new Map();
for (const r of rows) {
  if (!clusters.has(r.clusterId)) {
    clusters.set(r.clusterId, {
      clusterId: r.clusterId,
      siteId: r.siteId,
      pageId: r.pageId,
      canonicalUrl: r.canonicalUrl,
      status: r.status,
      keywordCount: 0,
      p0Count: 0,
      directions: new Set(),
      sampleTerms: [],
    });
  }
  const c = clusters.get(r.clusterId);
  c.keywordCount += 1;
  if (r.priority === 'P0') c.p0Count += 1;
  c.directions.add(r.direction);
  if (c.sampleTerms.length < 10) c.sampleTerms.push(r.rawTerm);
}

const clusterList = [...clusters.values()]
  .map((c) => ({ ...c, directions: [...c.directions] }))
  .sort((a, b) => b.keywordCount - a.keywordCount);

fs.writeFileSync(path.resolve(ROOT, 'private/keywords/TOPIC-CLUSTERS.json'), JSON.stringify(clusterList, null, 2) + '\n', 'utf8');
fs.writeFileSync(
  path.resolve(ROOT, 'private/reports/KEYWORD-OWNERSHIP.json'),
  JSON.stringify({
    generatedAt: '2026-12-31',
    siteId: 'jichangxianlu',
    totalClusters: clusterList.length,
    totalKeywords: rows.length,
    ownership: clusterList.map((c) => ({
      clusterId: c.clusterId,
      canonicalUrl: c.canonicalUrl,
      ownerSiteId: c.siteId,
      keywordCount: c.keywordCount,
      p0Count: c.p0Count,
    })),
  }, null, 2) + '\n',
  'utf8'
);

console.log(JSON.stringify({ status: 'PASS', totalClusters: clusterList.length, totalKeywords: rows.length }, null, 2));
