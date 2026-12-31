#!/usr/bin/env node
/**
 * SEO/GEO/AEO 关键词引擎（keywords:discover）：
 * 从全部授权资产提取真实候选词，NFKC 归一化、去重、识别航空机场歧义排除项，
 * 为每条词绑定规范 URL、方向、用户任务与意图。无可靠搜索表现数据时严格填 null！
 * 输出仅保存在 private/keywords/，绝不进入公开目录或 Pagefind 索引。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const readJson = (rel) => JSON.parse(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'));

const SITE_ID = 'jichangxianlu';
const SITE_URL = 'https://jichangxianlu.com';

const brandKeywords = readJson('private/keywords/brand-db-keywords.json');
const brands = readJson('data/approved/brands.json');
const clients = readJson('data/approved/clients.json');
const freeRes = readJson('data/approved/free-resources.json');
const swTasks = readJson('data/approved/software-tutorials.json');
const aiTools = readJson('data/approved/ai-tools.json');
const topics = readJson('data/approved/topics.json');

const P0_SEEDS = [
  ['机场线路', '/guides/airport-lines/', '核心行业词', '理解四段代理线路结构并选型'],
  ['机场线路推荐', '/topics/choose/', '商业选购词', '按预算与运营商筛短名单'],
  ['机场线路怎么选', '/guides/airport-lines/', '核心行业词', '系统比较直连中转与专线'],
  ['线路机场', '/guides/airport-lines/', '核心行业词', '辨析互联网代理线路机场概念'],
  ['直连机场', '/topics/direct/', '技术知识词', '理解直连路径与晚高峰边界'],
  ['中转机场', '/topics/relay/', '技术知识词', '理解国内入口与转发段差异'],
  ['专线机场', '/topics/dedicated/', '商业选购词', '核实专线覆盖区段与证据'],
  ['IEPL机场', '/topics/dedicated/', '技术知识词', '核对IEPL以太网专线宣传范围'],
  ['IPLC机场', '/topics/dedicated/', '技术知识词', '核对IPLC物理电路宣传范围'],
  ['稳定机场', '/topics/stability/', '商业选购词', '按失败率与复测窗口评估稳定性'],
  ['机场线路对比', '/topics/compare/', '价格比较词', '同条件比较线路覆盖与支出'],
  ['机场线路评测', '/topics/reviews/', '商业选购词', '查阅带证据边界的评测覆盖矩阵'],
  ['机场测速', '/topics/speed/', '技术知识词', '建立同条件可复现测速基线'],
  ['晚高峰测速', '/topics/peak/', '技术知识词', '晚高峰与非高峰配对对照测量'],
  ['机场节点倍率', '/topics/multiplier/', '套餐数据词', '换算倍率与实际可用流量'],
  ['专线机场推荐', '/topics/dedicated/', '商业选购词', '判断是否值得为专线付额外费用'],
  ['机场套餐价格', '/prices/', '价格比较词', '核对首付、月均折算与单月资格'],
  ['机场流量倍率怎么算', '/tools/cost/', '自然语言问答词', '使用倍率模块核算真实扣量'],
];

const AUX_SEEDS = [
  ['IEPL和IPLC的区别', '/guides/airport-lines/', '自然语言问答词', '区分二层以太网与一层电路专线'],
  ['直连机场和中转机场哪个好', '/topics/direct/', '自然语言问答词', '比较直连与中转适用场景'],
  ['专线机场值得买吗', '/topics/dedicated/', '自然语言问答词', '评估专线溢价与使用需求'],
  ['节点延迟怎么看', '/articles/latency-vs-speed/', '自然语言问答词', '辨析测试延迟与真实吞吐差异'],
  ['机场晚高峰为什么卡', '/topics/peak/', '自然语言问答词', '定位晚高峰入口与出口拥塞原因'],
  ['流量重置是什么意思', '/topics/reset/', '自然语言问答词', '区分自然月与滚动30天刷新'],
  ['机场线路怎么测试', '/topics/speed/', '自然语言问答词', '执行标准化多变量控制测速'],
  ['机场线路怎么判断', '/tools/check/', '自然语言问答词', '逐项核对线路宣传证据'],
  ['BGP是什么', '/topics/protocols/', '技术知识词', '理解RFC4271边界网关路由协议'],
  ['节点地区怎么选', '/guides/airport-lines/', '自然语言问答词', '结合目标服务与物理跳数选节点'],
  ['月付和年付有什么区别', '/topics/monthly/', '价格比较词', '区分单月购买资格与年付折算'],
  ['不限时流量是什么意思', '/topics/volume/', '套餐数据词', '核对一次性总量有效期与损耗'],
  ['低延迟为什么仍然卡顿', '/articles/latency-vs-speed/', '自然语言问答词', '分析丢包、抖动与BDP吞吐瓶颈'],
  ['视频会议网络抖动', '/topics/meeting/', '自然语言问答词', '排查实时音视频抖动与丢包'],
  ['多设备机场限制', '/topics/devices/', '套餐数据词', '区分设备、在线数与IP限制'],
  ['备用线路怎么选择', '/topics/backup/', '商业选购词', '规避共享故障点设计备用方案'],
];

// Explicit aviation disambiguation exclusion log (retained as excluded candidates, never published as pages)
const AVIATION_AMBIGUITY_EXCLUDED = [
  '机场大巴线路查询',
  '首都机场地铁线路图',
  '浦东机场航线时刻表',
  '白云机场航班线路',
  '天府机场高铁专线机票',
];

function normTerm(str) {
  return String(str || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function makeId(norm) {
  return 'KW-' + crypto.createHash('sha1').update(norm).digest('hex').slice(0, 10).toUpperCase();
}

function routeKeywordTarget(term) {
  const t = term.toLowerCase();
  if (/光速云/.test(term)) return { url: '/brands/guangsuyun/', dir: '品牌实体词', intent: 'brand_archive', task: '核对光速云套餐与条款' };
  if (/倍率/.test(term)) return { url: '/topics/multiplier/', dir: '套餐数据词', intent: 'calculation', task: '核算流量倍率与可用额度' };
  if (/重置|刷新/.test(term)) return { url: '/topics/reset/', dir: '套餐数据词', intent: 'informational', task: '核对流量重置周期' };
  if (/晚高峰/.test(term)) return { url: '/topics/peak/', dir: '技术知识词', intent: 'diagnostic', task: '对比晚高峰与非高峰网络表现' };
  if (/测速|速度/.test(term)) return { url: '/topics/speed/', dir: '技术知识词', intent: 'diagnostic', task: '建立标准化测速记录' };
  if (/延迟|丢包|抖动|卡顿/.test(term)) return { url: '/topics/latency/', dir: '技术知识词', intent: 'diagnostic', task: '诊断延迟抖动与丢包问题' };
  if (/超时|连接失败/.test(term)) return { url: '/topics/timeout/', dir: '自然语言问答词', intent: 'troubleshooting', task: '排查节点超时与分流异常' };
  if (/iepl|iplc|专线/.test(t)) return { url: '/topics/dedicated/', dir: '商业选购词', intent: 'commercial_research', task: '核实专线覆盖与溢价合理性' };
  if (/bgp|协议|vless|vmess|trojan|hysteria/.test(t)) return { url: '/topics/protocols/', dir: '技术知识词', intent: 'informational', task: '理解传输产品与协议层级' };
  if (/不限时|永久|按量|总量/.test(term)) return { url: '/topics/volume/', dir: '套餐数据词', intent: 'commercial_research', task: '核算一次性总量包成本与风险' };
  if (/月付/.test(term)) return { url: '/topics/monthly/', dir: '价格比较词', intent: 'commercial_research', task: '筛选支持真实单月付费方案' };
  if (/设备|同时在线|共享/.test(term)) return { url: '/topics/devices/', dir: '套餐数据词', intent: 'informational', task: '核对设备并发与IP限制' };
  if (/价格|套餐|便宜|性价比|优惠/.test(term)) return { url: '/prices/', dir: '价格比较词', intent: 'commercial_research', task: '核对套餐首付与实际支出' };
  if (/客户端|clash|shadowrocket|v2ray|sing-box|mihomo|surge|stash|openwrt/.test(t)) return { url: '/clients/', dir: '技术知识词', intent: 'software_guide', task: '选择并核验合规代理客户端' };
  return { url: '/brands/', dir: '品牌实体词', intent: 'brand_directory', task: '在品牌库中核对对应品牌资料状态' };
}

const masterMap = new Map();

function addCandidate(rec) {
  const norm = normTerm(rec.rawTerm);
  if (!norm) return;
  if (masterMap.has(norm)) return;
  const keywordId = makeId(norm);
  const canonicalUrl = rec.canonicalPath ? `${SITE_URL}${rec.canonicalPath}` : '';
  const clusterId = rec.excluded
    ? 'CL-EXCLUDED-AVIATION'
    : 'CL-' + (rec.canonicalPath || '/').replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-').toUpperCase() || 'CL-HOME';

  masterMap.set(norm, {
    keywordId,
    siteId: SITE_ID,
    rawTerm: rec.rawTerm.trim(),
    normTerm: norm,
    source: rec.source,
    evidenceId: rec.evidenceId,
    market: rec.market || 'CN-Bing-zh-Hans',
    device: rec.device || 'desktop+mobile',
    entity: rec.entity || 'airport-route',
    intent: rec.intent || 'informational',
    userTask: rec.userTask || '',
    direction: rec.direction || '核心行业词',
    clusterId,
    pageId: (rec.canonicalPath || '/').replace(/^\/|\/$/g, '') || 'home',
    canonicalUrl,
    commercialRationale: rec.commercialRationale || '候选待真实搜索数据验证',
    priority: rec.priority || 'P1',
    status: rec.excluded ? 'excluded_ambiguity' : 'candidate_unverified_demand',
    reviewCondition: '获得授权 GSC/Bing 导出或市场快照后复核真实搜索需求',
    searchVolume: null,
    cpc: null,
    kd: null,
    impressions: null,
    clicks: null,
    position: null,
    conversions: null,
  });
}

// 1. P0 seeds & auxiliary seeds
for (const [term, p, dir, task] of P0_SEEDS) {
  addCandidate({ rawTerm: term, canonicalPath: p, direction: dir, userTask: task, source: 'seed_p0', evidenceId: 'EV-SEED-P0', priority: 'P0', intent: 'core_research' });
}
for (const [term, p, dir, task] of AUX_SEEDS) {
  addCandidate({ rawTerm: term, canonicalPath: p, direction: dir, userTask: task, source: 'seed_aux', evidenceId: 'EV-SEED-AUX', priority: 'P0', intent: 'qa_research' });
}
// 2. Excluded aviation ambiguity records
for (const term of AVIATION_AMBIGUITY_EXCLUDED) {
  addCandidate({ rawTerm: term, canonicalPath: '', direction: '歧义排除', userTask: '民航航空机场非本站范围，明确排除', source: 'ambiguity_guard', evidenceId: 'EV-AMBIGUITY', priority: 'P2', intent: 'excluded', excluded: true });
}
// 3. 24 topics
for (const t of topics) {
  for (const part of t.keywords.split('/')) {
    addCandidate({ rawTerm: part.trim(), canonicalPath: t.path, direction: '核心行业词', userTask: t.task, source: 'topics_csv', evidenceId: `EV-${t.topicId}`, priority: t.priority, entity: t.topicId });
  }
}
// 4. Clients KB (28 clients × ~12 keywords)
for (const c of clients) {
  for (const kw of c.keywords || []) {
    addCandidate({ rawTerm: kw, canonicalPath: c.canonicalPath, direction: '技术知识词', userTask: `核验 ${c.name} 官方入口、系统架构与配置兼容性`, source: 'kb_clients_v41', evidenceId: `EV-${c.clientId}`, priority: 'P1', entity: c.clientId, intent: 'software_guide' });
  }
}
// 5. Free Resources KB (48 resources)
for (const f of freeRes) {
  for (const kw of f.keywords || []) {
    addCandidate({ rawTerm: kw, canonicalPath: '/free/', direction: '技术知识词', userTask: `了解 ${f.name} 免费条件与适用限制`, source: 'kb_free_v41', evidenceId: `EV-${f.resourceId}`, priority: 'P1', entity: f.resourceId, intent: 'resource_lookup' });
  }
}
// 6. Software KB (50 tasks)
for (const s of swTasks) {
  for (const kw of s.keywords || []) {
    addCandidate({ rawTerm: kw, canonicalPath: '/software/', direction: '自然语言问答词', userTask: s.h1 || s.summary, source: 'kb_software_v41', evidenceId: `EV-${s.taskId}`, priority: 'P1', entity: s.taskId, intent: 'how_to' });
  }
}
// 7. AI Tools KB (45 tools)
for (const a of aiTools) {
  for (const kw of a.keywords || []) {
    addCandidate({ rawTerm: kw, canonicalPath: '/ai/', direction: '动态增长词', userTask: a.researchTask || `核对 ${a.name} 使用条件`, source: 'kb_ai_v41', evidenceId: `EV-${a.aiId}`, priority: 'P1', entity: a.aiId, intent: 'ai_tool_lookup' });
  }
}
// 8. Brand DB V5.0 KEYWORDS (6,836 rows)
const brandMap = new Map(brands.map((b) => [b.brandId, b]));
for (const bk of brandKeywords) {
  const b = brandMap.get(bk.brandId);
  const routed = routeKeywordTarget(bk.term);
  addCandidate({
    rawTerm: bk.term,
    canonicalPath: b?.brandId === 'JC-001' ? '/brands/guangsuyun/' : routed.url,
    direction: routed.dir,
    userTask: routed.task,
    source: `brand_db_v50:${bk.origin}`,
    evidenceId: bk.keywordId,
    priority: b?.brandId === 'JC-001' ? 'P0' : 'P1',
    entity: bk.brandId,
    intent: routed.intent,
  });
}

const rows = [...masterMap.values()];
const outDir = path.resolve(ROOT, 'private/keywords');
fs.mkdirSync(outDir, { recursive: true });

// Write CSV safely
const headers = [
  'keywordId', 'siteId', 'rawTerm', 'normTerm', 'source', 'evidenceId', 'market', 'device',
  'entity', 'intent', 'userTask', 'direction', 'clusterId', 'pageId', 'canonicalUrl',
  'commercialRationale', 'priority', 'status', 'reviewCondition',
  'searchVolume', 'cpc', 'kd', 'impressions', 'clicks', 'position', 'conversions',
];
const esc = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
fs.writeFileSync(path.join(outDir, 'KEYWORD-MASTER.csv'), csv, 'utf8');
fs.writeFileSync(path.join(outDir, 'KEYWORD-MASTER.json'), JSON.stringify(rows, null, 2) + '\n', 'utf8');

// Opportunities subset (P0 + high-intent unverified candidates mapped to active pages)
const opps = rows.filter((r) => r.priority === 'P0' && r.status !== 'excluded_ambiguity');
const oppCsv = [headers.join(','), ...opps.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
fs.writeFileSync(path.join(outDir, 'KEYWORD-OPPORTUNITIES.csv'), oppCsv, 'utf8');

const dirCounts = {};
for (const r of rows) dirCounts[r.direction] = (dirCounts[r.direction] || 0) + 1;

console.log(JSON.stringify({
  status: 'PASS',
  totalUniqueCandidates: rows.length,
  p0Opportunities: opps.length,
  excludedAmbiguity: rows.filter((r) => r.status === 'excluded_ambiguity').length,
  directions: dirCounts,
  allMetricsNull: rows.every((r) => r.searchVolume === null && r.cpc === null && r.kd === null && r.impressions === null),
}, null, 2));
