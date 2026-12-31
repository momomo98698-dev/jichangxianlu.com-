#!/usr/bin/env node
/**
 * V5.0 模式 C｜站内查询与页面任务归属脚本（pages:queries）
 * 无需外部词库也可独立运行：从现有页面标题、H1、目录、FAQ与已授权资料提取页面任务；
 * 页面推导记录明确标注「编辑假设」，未知搜索指标严格留空（null），可选只读导入授权外部快照。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DOCS_DIR = path.resolve(ROOT, 'docs');
const OUT_DIR = path.resolve(ROOT, 'private/reports');
fs.mkdirSync(OUT_DIR, { recursive: true });

function walkMd(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === '.vitepress' || ent.name === 'public') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkMd(full, out);
    else if (ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function parseMeta(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!m) return { fm: {}, faqs: [] };
  const block = m[1];
  const fm = {};
  for (const line of block.split(/\r?\n/)) {
    const kv = /^([a-zA-Z0-9_]+):\s*(.*)$/.exec(line);
    if (kv && !line.startsWith(' ')) fm[kv[1]] = kv[2].replace(/^['"]|['"]$/g, '').trim();
  }
  const faqs = [];
  const qRe = /^\s+-\s*q:\s*['"]?(.+?)['"]?\s*$/gm;
  let qm;
  while ((qm = qRe.exec(block)) !== null) faqs.push(qm[1].trim());
  return { fm, faqs };
}

function esc(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const files = walkMd(DOCS_DIR).sort();
const rows = [];
const oppRows = [];

for (const f of files) {
  const rel = path.relative(DOCS_DIR, f).replace(/\\/g, '/');
  if (rel === '404.md' || rel === 'search/index.md') continue;
  const url = rel === 'index.md' ? '/' : '/' + rel.replace(/(^|\/)index\.md$/, '$1');
  const pageId = url === '/' ? 'PG-HOME' : 'PG-' + url.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toUpperCase();
  const { fm, faqs } = parseMeta(fs.readFileSync(f, 'utf8'));
  const primaryQuery = (fm.h1 || fm.title || url).split(/[｜|:：？?]/)[0].trim();

  rows.push({
    pageId,
    intentId: `INT-${pageId}`,
    rawQuery: primaryQuery,
    source: 'page_derived_title_h1',
    evidenceLevel: '编辑假设',
    canonicalUrl: `https://jichangxianlu.com${url}`,
    coverageSlot: 'H1 / 首屏 Answer-First',
    gap: '待接入授权 GSC/Bing 查询导出核实真实曝光点击',
    action: 'KEEP_AND_MONITOR',
    reviewCondition: '获得授权站长数据或核心条款变动时复核',
    impressions: null,
    clicks: null,
    ctr: null,
    avgPosition: null,
  });

  for (let i = 0; i < faqs.length; i++) {
    rows.push({
      pageId,
      intentId: `INT-${pageId}-Q${i + 1}`,
      rawQuery: faqs[i],
      source: 'page_derived_faq',
      evidenceLevel: '编辑假设',
      canonicalUrl: `https://jichangxianlu.com${url}#page-faq-heading`,
      coverageSlot: `FAQPage Q${i + 1}`,
      gap: '已在静态 HTML 与 JSON-LD 同步承接，待观测真实搜索点击',
      action: 'MONITOR',
      reviewCondition: '问答对应事实或条款变动时复核',
      impressions: null,
      clicks: null,
      ctr: null,
      avgPosition: null,
    });
  }

  if (['S++', 'S+', 'S', 'T'].includes(fm.grade || '')) {
    oppRows.push({
      pageId,
      canonicalUrl: `https://jichangxianlu.com${url}`,
      grade: fm.grade,
      opportunityType: '高决策价值核心承接页（待真实曝光验证）',
      nextEvidenceNeeded: '授权 GSC/Bing 市场导出 + 授权晚高峰实测样本',
    });
  }
}

const headers = ['pageId', 'intentId', 'rawQuery', 'source', 'evidenceLevel', 'canonicalUrl', 'coverageSlot', 'gap', 'action', 'reviewCondition', 'impressions', 'clicks', 'ctr', 'avgPosition'];
fs.writeFileSync(
  path.join(OUT_DIR, 'PAGE-QUERIES.csv'),
  [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n',
  'utf8'
);

const oppHeaders = ['pageId', 'canonicalUrl', 'grade', 'opportunityType', 'nextEvidenceNeeded'];
fs.writeFileSync(
  path.join(OUT_DIR, 'PAGE-OPPORTUNITIES.csv'),
  [oppHeaders.join(','), ...oppRows.map((r) => oppHeaders.map((h) => esc(r[h])).join(','))].join('\n') + '\n',
  'utf8'
);

console.log(JSON.stringify({ status: 'PASS', externalWordlistRequired: false, queryMappings: rows.length, highValueOpportunities: oppRows.length }, null, 2));
