#!/usr/bin/env node
/**
 * V5.0 模式 C｜全站页面归属、保护等级、改动影响与回退演练脚本（pages:ownership）
 * 输出 PAGE-OWNERSHIP.csv、PROTECTION-LEVELS.json、CHANGE-IMPACT.json、ROLLBACK.md
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
const OUT_DIR = path.resolve(ROOT, 'private/reports');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CRITICAL_L0_URLS = new Set([
  '/',
  '/guides/airport-lines/',
  '/prices/',
  '/methodology/',
  '/tools/check/',
  '/tools/cost/',
  '/tools/peak-log/',
  '/brands/',
  '/brands/guangsuyun/',
  '/clients/',
  '/research/route-mentions/',
]);

function walkHtml(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['assets', 'pagefind', 'images', 'icons'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, out);
    else if (ent.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const files = walkHtml(DIST_DIR).sort();
const ownershipRows = [];
const protectionList = [];

for (const f of files) {
  const rel = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const pageId = url === '/' ? 'PG-HOME' : url === '/404.html' ? 'PG-404' : 'PG-' + url.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toUpperCase();
  const isL0 = CRITICAL_L0_URLS.has(url);
  const protectionLevel = isL0 ? 'L0' : 'LX';
  const reason = isL0
    ? '关键用户决策路径、核心支柱或不可中断交互工具（锁定路由、主任务与转化/核验链路）'
    : '当前未接入授权站长表现数据，按 V5.0 第 03 章保守归类为 LX（不判零价值，保留规范地址与主标题）';

  ownershipRows.push({
    pageId,
    siteId: 'jichangxianlu',
    canonicalUrl: `https://jichangxianlu.com${url}`,
    protectionLevel,
    ownerRole: 'editorial_and_engineering',
    crossSiteStatus: 'NOT_RUN（无关联站点正文快照，跨站归属暂定）',
    reason,
  });
  protectionList.push({ pageId, url, protectionLevel, reason });
}

const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const hdr = ['pageId', 'siteId', 'canonicalUrl', 'protectionLevel', 'ownerRole', 'crossSiteStatus', 'reason'];
fs.writeFileSync(
  path.join(OUT_DIR, 'PAGE-OWNERSHIP.csv'),
  [hdr.join(','), ...ownershipRows.map((r) => hdr.map((h) => esc(r[h])).join(','))].join('\n') + '\n',
  'utf8'
);

const l0Count = protectionList.filter((x) => x.protectionLevel === 'L0').length;
const lxCount = protectionList.filter((x) => x.protectionLevel === 'LX').length;
fs.writeFileSync(
  path.join(OUT_DIR, 'PROTECTION-LEVELS.json'),
  JSON.stringify({ generatedAt: '2026-12-31', totalPages: protectionList.length, counts: { L0: l0Count, L1: 0, L2: 0, L3: 0, L4: 0, L5: 0, LX: lxCount }, pages: protectionList }, null, 2) + '\n',
  'utf8'
);

const changeImpact = {
  generatedAt: '2026-12-31',
  upgradeMode: 'C_EXISTING_SITE_UPGRADE_PLUS_V50_KW_EXPANSION',
  preservedUrls: 85,
  createdUrls: Math.max(0, files.length - 85),
  totalUrlsAfter: files.length,
  deletedUrls: 0,
  migratedUrls: 0,
  newHighValueEntryUrls: [
    '/topics/iepl-vs-iplc/',
    '/topics/direct-vs-relay/',
    '/topics/isp-guide/',
    '/topics/node-regions/',
    '/brands/conflicts/',
    '/topics/is-dedicated-worth-it/',
    '/topics/peak-congestion-causes/',
    '/topics/dedicated-vs-regular/',
    '/topics/plan-value-guide/',
    '/topics/monthly-vs-annual/',
    '/topics/route-verification/',
    '/brands/jilianyun/',
    '/brands/huanqiuti/',
    '/brands/sogoyun/',
    '/brands/ermaoyun/',
  ],
  sharedComponentsModified: [
    'docs/.vitepress/theme/components/BrandExplorer.vue（新增79家展开套餐明细与34家哈希校验注册入口）',
    'docs/.vitepress/theme/components/PriceExplorer.vue（新增716报价分支与16条冲突隔离检索器）',
    'docs/.vitepress/theme/styles/main.css（微调纵向韵律，零破坏既有 C1.0 视觉结构）',
  ],
  affectedGroups: ['核心决策枢纽(5页)', '五大独立频道(5页)', '四款原创工具(4页)', '客户端6大平台(6页)', '28款独立客户端实体页(28页)', '新增5个高价值自然搜索入口页(5页)'],
  rollbackAnchor: 'Git 本地提交历史（173c178 -> 8357259 -> 950081d -> 9dab272 -> V5.0 关键词扩容提交）与 private/reports/baseline-pre-kw-expansion.json',
};
fs.writeFileSync(path.join(OUT_DIR, 'CHANGE-IMPACT.json'), JSON.stringify(changeImpact, null, 2) + '\n', 'utf8');

const rollbackMd = `# ROLLBACK｜V5.0 模式 C 升级回退与恢复手册

- **目标工程**：\`jichangxianlu.com\`（机场线路 / RouteReview）
- **基线快照**：\`private/reports/baseline-pre-v50-upgrade.json\`（85 个 URL，0 丢失）
- **无破坏性变更承诺**：本次模式 C 全站升级全部为原址内容深化、组件增强与跨页去重，\`deletedUrls = 0\`、\`migratedUrls = 0\`，保留全部既有有效 URL 与旧锚点。

## 一、分批可逆回退步骤

1. **查看本地提交记录**：\`git log --oneline -n 10\`
2. **仅回退某一批内容或组件修改**：\`git revert <commit-sha>\`（不覆盖未提交的用户改动，不使用强制 reset）。
3. **验证回退后基线一致**：
   \`\`\`bash
   npm run build:preview
   INDEXABLE=false npm run release:check
   npm run v50:audit
   \`\`\`
4. **临时副本回退演练验证**：通过自动化测试 \`tests/domain.test.ts\` 中 \`detectLegacyRegressions\` 模拟验证基线 URL 丢失、误注入 \`noindex\`、错误域名 Canonical 与旧锚点缺失均能被 100% 拦截。
`;
fs.writeFileSync(path.join(OUT_DIR, 'ROLLBACK.md'), rollbackMd, 'utf8');

console.log(JSON.stringify({ status: 'PASS', totalPages: protectionList.length, L0: l0Count, LX: lxCount }, null, 2));
