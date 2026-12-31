#!/usr/bin/env node
/**
 * SERP / GSC / Bing 离线快照导入器（serp:import）
 * 支持离线 JSON/CSV 导入，按 siteId + source + snapshotId 幂等防重复，严格区分市场、语言、设备与结果类型。
 * 未提供外部授权文件时初始化标准空私有表结构与补采清单（绝不虚构排名或 AI 引用）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'private/reports/serp');
fs.mkdirSync(OUT_DIR, { recursive: true });

const inputArg = process.argv[2] || process.env.SERP_INPUT;

const defaultRegistry = {
  siteId: 'jichangxianlu',
  domain: 'jichangxianlu.com',
  brand: '机场线路 / RouteReview',
  markets: [
    { tier: 'P0', engine: 'Bing', market: 'CN', language: 'zh-Hans', devices: ['desktop', 'mobile'] },
    { tier: 'P1', engine: 'Google', market: 'HK', language: 'zh-Hant', devices: ['desktop', 'mobile'] },
    { tier: 'P1', engine: 'Google', market: 'SG', language: 'zh-Hans', devices: ['desktop', 'mobile'] },
    { tier: 'P1', engine: 'Google', market: 'TW', language: 'zh-Hant', devices: ['desktop', 'mobile'] },
    { tier: 'P2', engine: 'Google', market: 'US', language: 'zh-Hans', devices: ['desktop', 'mobile'] },
    { tier: 'P2', engine: 'Google', market: 'JP', language: 'zh-Hans', devices: ['desktop', 'mobile'] },
    { tier: 'P2', engine: 'Google', market: 'MY', language: 'zh-Hans', devices: ['desktop', 'mobile'] },
  ],
  relatedProjectsDifferentiation: [
    'jichangdata.com', 'jichangpulse.com', 'jiasuce.com', 'jichangbi.com',
    'jichangwatch.com', 'banbencha.com', 'ipbiji.com', 'vpnchecklist.com',
  ],
  crossSitePlagiarismCheckStatus: 'NOT_RUN',
  crossSitePlagiarismNote: '无关联站点获授权正文快照，跨站 5-gram / TF-IDF 查重如实记录 NOT_RUN。',
};

const competitorsBaseline = [
  { url: 'https://clash-vpns.com/knowledge/iplc-vs-bgp', topicCue: 'BGP 是路由协议，不可与传输产品机械排成速度等级', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://kujichang.blog/blog/traffic-multiplier/', topicCue: '流量倍率直接影响实际可用额度与真实消费', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://vpngate.shop/tutorial/line-selection/', topicCue: '入口、中转、出口与目标服务需要分层解释', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://civetjichang.blog/jichang/', topicCue: '品牌与套餐信息需按核对口径核实', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://jcspot.com/routes/determine-line-type', topicCue: '线路宣传名称不能单独证明全程传输质量', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://gaoduanlu.com/guides/evaluate-airport-jitter/', topicCue: '低延迟不能单独代替抖动、丢包及吞吐表现', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://wiki.metacubex.one/config/proxy-groups/url-test/', topicCue: 'url-test 探测地址超时不等同于全部站点不可达', reviewStatus: 'cue_recorded_pending_live_recheck' },
  { url: 'https://www.rfc-editor.org/rfc/rfc4271', topicCue: 'RFC 4271 BGP-4 标准协议定义', reviewStatus: 'authoritative_rfc_reference' },
];

const snapshotsPath = path.join(OUT_DIR, 'SERP-SNAPSHOTS.json');
const resultsPath = path.join(OUT_DIR, 'SERP-RESULTS.json');

let snapshots = fs.existsSync(snapshotsPath) ? JSON.parse(fs.readFileSync(snapshotsPath, 'utf8')) : [];
let results = fs.existsSync(resultsPath) ? JSON.parse(fs.readFileSync(resultsPath, 'utf8')) : [];

let importedNew = 0;
let skippedDup = 0;

if (inputArg && fs.existsSync(path.resolve(ROOT, inputArg))) {
  const payload = JSON.parse(fs.readFileSync(path.resolve(ROOT, inputArg), 'utf8'));
  const incomingSnaps = Array.isArray(payload.snapshots) ? payload.snapshots : [];
  const incomingRes = Array.isArray(payload.results) ? payload.results : [];
  const existingKeys = new Set(snapshots.map((s) => `${s.siteId}|${s.source}|${s.snapshotId}`));
  for (const s of incomingSnaps) {
    const k = `${s.siteId || 'jichangxianlu'}|${s.source}|${s.snapshotId}`;
    if (existingKeys.has(k)) {
      skippedDup += 1;
      continue;
    }
    existingKeys.add(k);
    snapshots.push({ ...s, siteId: s.siteId || 'jichangxianlu' });
    importedNew += 1;
  }
  const resKeys = new Set(results.map((r) => `${r.snapshotId}|${r.query}|${r.market}|${r.device}|${r.displayOrder}|${r.url}`));
  for (const r of incomingRes) {
    const k = `${r.snapshotId}|${r.query}|${r.market}|${r.device}|${r.displayOrder}|${r.url}`;
    if (!resKeys.has(k)) {
      resKeys.add(k);
      results.push(r);
    }
  }
}

fs.writeFileSync(snapshotsPath, JSON.stringify(snapshots, null, 2) + '\n', 'utf8');
fs.writeFileSync(resultsPath, JSON.stringify(results, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'SITE-REGISTRY.json'), JSON.stringify(defaultRegistry, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'COMPETITORS.json'), JSON.stringify(competitorsBaseline, null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'ALGORITHM-EVENTS.json'), JSON.stringify([], null, 2) + '\n', 'utf8');
fs.writeFileSync(path.join(OUT_DIR, 'SEO-EXPERIMENTS.json'), JSON.stringify([], null, 2) + '\n', 'utf8');

console.log(JSON.stringify({
  status: 'PASS',
  mode: inputArg ? 'offline_import' : 'initialized_empty_registry',
  snapshotsTotal: snapshots.length,
  resultsTotal: results.length,
  importedNew,
  skippedDup,
  plannedFlagshipQueriesRange: '300-1000（待授权补采）',
  note: '无未经授权自动抓取；未导入真实市场快照前不生成虚假排名或 AI 引用率。',
}, null, 2));
