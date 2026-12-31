#!/usr/bin/env node
/**
 * 原创研究独立复算脚本（research:recalculate）：
 * - 研究一：79家机场品牌资料（第13区）的线路类型与技术术语分布复算 + 证据层级分类
 * - 研究二：同付款周期的线路资料与套餐成本分组统计（含资料不足结论边界）
 * - 研究三：晚高峰与非高峰对照研究复算模板（未授权实测状态下公开结果为未测试）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const readJson = (rel) => JSON.parse(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'));

const routeMatrix = readJson('private/evidence/route-mentions-matrix.json');
const brands = readJson('data/approved/brands.json');
const plans = readJson('data/approved/plans.json');
const offers = readJson('data/approved/offers.json');

// Research 1: Route Mentions Recalculation
const denom = routeMatrix.length;
const count = (fn) => routeMatrix.filter(fn).length;
const idsOf = (fn) => routeMatrix.filter(fn).map((r) => r.brandId);

const r1Metrics = {
  denominator: denom,
  iepl: { count: count((r) => r.hasIEPL), expected: 28, pct: Number(((count((r) => r.hasIEPL) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasIEPL) },
  iplc: { count: count((r) => r.hasIPLC), expected: 27, pct: Number(((count((r) => r.hasIPLC) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasIPLC) },
  bgp: { count: count((r) => r.hasBGP), expected: 11, pct: Number(((count((r) => r.hasBGP) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasBGP) },
  ieplOrIplc: { count: count((r) => r.hasIEPLorIPLC), expected: 40, pct: Number(((count((r) => r.hasIEPLorIPLC) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasIEPLorIPLC) },
  ieplIplcOrBgp: { count: count((r) => r.hasIEPL_IPLC_BGP), expected: 41, pct: Number(((count((r) => r.hasIEPL_IPLC_BGP) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasIEPL_IPLC_BGP) },
  allRouteTerms: { count: count((r) => r.hasAnyRouteTerm), expected: 42, pct: Number(((count((r) => r.hasAnyRouteTerm) / denom) * 100).toFixed(2)), brandIds: idsOf((r) => r.hasAnyRouteTerm) },
  directOnlyCount: count((r) => r.hasDirect),
  relayOnlyCount: count((r) => r.hasRelay),
  ieplAndIplcOverlap: count((r) => r.hasIEPL && r.hasIPLC),
  noMention: count((r) => !r.hasAnyRouteTerm),
};

const r1Diffs = [];
for (const key of ['iepl', 'iplc', 'bgp', 'ieplOrIplc', 'ieplIplcOrBgp', 'allRouteTerms']) {
  if (r1Metrics[key].count !== r1Metrics[key].expected) {
    r1Diffs.push({ metric: key, actual: r1Metrics[key].count, expected: r1Metrics[key].expected });
  }
}

const tierCounts = {};
for (const row of routeMatrix) {
  tierCounts[row.evidenceTier] = (tierCounts[row.evidenceTier] || 0) + 1;
}

// Research 2: Same Billing-Cycle & Currency Cost Grouping (avoiding fabricated dedicated-line premium claims)
const brandMap = new Map(brands.map((b) => [b.brandId, b]));
const planMap = new Map(plans.map((p) => [p.planRowId, p]));
const rmMap = new Map(routeMatrix.map((r) => [r.brandId, r]));

const periodGroups = {};
for (const o of offers) {
  if (o.priceStatus === 'display_only' || o.priceStatus === 'conflict') continue;
  const plan = planMap.get(o.planRowId);
  if (!plan) continue;
  const brand = brandMap.get(plan.brandId);
  if (!brand || brand.brandId === 'JC-034') continue; // Exclude JC-034 historical-only rows
  const rm = rmMap.get(plan.brandId);
  const amount = Number(o.amount);
  if (Number.isNaN(amount) || amount <= 0) continue;

  const routeGroup = rm?.hasIEPLorIPLC ? '提及IEPL或IPLC' : rm?.hasAnyRouteTerm ? '提及BGP/直连/中转' : '资料未提及线路术语';
  const key = `${o.unitRaw}|${o.period}|${routeGroup}`;
  if (!periodGroups[key]) {
    periodGroups[key] = { currency: o.unitRaw, period: o.period, routeGroup, count: 0, amounts: [] };
  }
  periodGroups[key].count += 1;
  periodGroups[key].amounts.push(amount);
}

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? Number(s[mid].toFixed(2)) : Number(((s[mid - 1] + s[mid]) / 2).toFixed(2));
}

const r2Summary = Object.values(periodGroups)
  .map((g) => ({
    currency: g.currency,
    period: g.period,
    routeGroup: g.routeGroup,
    offerCount: g.count,
    minAmount: Number(Math.min(...g.amounts).toFixed(2)),
    medianAmount: median(g.amounts),
    maxAmount: Number(Math.max(...g.amounts).toFixed(2)),
  }))
  .sort((a, b) => a.currency.localeCompare(b.currency) || a.period.localeCompare(b.period) || a.routeGroup.localeCompare(b.routeGroup));

// Research 3: Peak vs Off-Peak baseline status (zero unauthorized live measurements)
const r3Summary = {
  status: '未测试',
  authorizationState: '未取得自有或明确授权网络环境实测样本',
  plannedSamples: 0,
  validExecuted: 0,
  success: 0,
  fail: 0,
  notExecuted: 0,
  successRatePct: null,
  note: '按工程授权边界，本期交付完整测试方法、本地输入模板、复算程序与隔离测试用例；公开结果显示未测试，严禁虚构历史与晚高峰监测记录。',
};

const publicResearchSummary = {
  generatedAt: '2026-12-31',
  sourceConfirmedOn: '2026-12-27',
  research1: {
    title: '79家机场品牌资料中的线路类型与技术术语分布',
    methodology: '基于项目方核实通过版 V5.0 第13区，按行首【JC-三位数字】切分 79 个品牌原件，不区分大小写匹配，单品牌单分类仅计一次，保留交集不加总。仅反映原文文本提及，不代表真实采用率、市场份额或质量排行。',
    metrics: {
      denominator: r1Metrics.denominator,
      iepl: r1Metrics.iepl.count,
      iplc: r1Metrics.iplc.count,
      bgp: r1Metrics.bgp.count,
      ieplOrIplc: r1Metrics.ieplOrIplc.count,
      ieplIplcOrBgp: r1Metrics.ieplIplcOrBgp.count,
      allRouteTerms: r1Metrics.allRouteTerms.count,
      ieplAndIplcOverlap: r1Metrics.ieplAndIplcOverlap,
      directMention: r1Metrics.directOnlyCount,
      relayMention: r1Metrics.relayOnlyCount,
      noMention: r1Metrics.noMention,
    },
    diffsFromExpected: r1Diffs,
    recalculationMatched: r1Diffs.length === 0,
    evidenceTierDistribution: tierCounts,
  },
  research2: {
    title: '同付款周期与同币种的线路资料与套餐成本分布',
    conclusionBoundary: '不同品牌套餐的流量额度、重置规则、节点倍率、速率限制与地区覆盖口径差异较大，资料中亦无统一独立实测验证；因此本分组仅提供报价分布参考，资料不足以推导出统一的「专线溢价系数」。',
    excludedFromStats: ['JC-034 全部 18 条历史记录', '14 条双值冲突未拆价记录', '1 条补差记录与 1 条免费资格记录', 'display_only 定制展示价'],
    groups: r2Summary,
  },
  research3: r3Summary,
};

fs.writeFileSync(path.resolve(ROOT, 'data/approved/research-summary.json'), JSON.stringify(publicResearchSummary, null, 2) + '\n', 'utf8');
fs.writeFileSync(
  path.resolve(ROOT, 'private/reports/research-recalculation.json'),
  JSON.stringify({ ...publicResearchSummary, research1DetailedBrandIds: r1Metrics }, null, 2) + '\n',
  'utf8'
);

console.log(JSON.stringify(publicResearchSummary.research1, null, 2));
if (r1Diffs.length > 0) {
  console.error('WARNING: Recalculation diffs found:', r1Diffs);
  process.exit(1);
}
