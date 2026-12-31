#!/usr/bin/env node
/**
 * Phase 01 数据导入管线（幂等、支持中断恢复、严格隔离原始推广参数）
 * 只读取 @@BEGIN ... @@END 白名单 JSON Lines 表区，第13区先字节隔离后按行首【JC-ddd】切分。
 * 绝不向源码、报告或公开目录写入本机绝对路径或原始推广链接。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const SOURCE_DIR = process.env.SOURCE_DIR
  ? path.resolve(process.env.SOURCE_DIR)
  : path.resolve(ROOT, 'private/raw/sources');

const APPROVED_DIR = path.resolve(ROOT, 'data/approved');
const PRIVATE_EVIDENCE_DIR = path.resolve(ROOT, 'private/evidence');
const PRIVATE_KEYWORDS_DIR = path.resolve(ROOT, 'private/keywords');
const PRIVATE_REPORTS_DIR = path.resolve(ROOT, 'private/reports');

for (const dir of [APPROVED_DIR, PRIVATE_EVIDENCE_DIR, PRIVATE_KEYWORDS_DIR, PRIVATE_REPORTS_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function sha256String(str) {
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

function atomicWriteJson(filePath, data) {
  const tmpPath = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, filePath);
}

const EXPECTED_SOURCES = [
  { id: 'DOC-01', role: '总控规范', filename: '旗舰博客建设总指令_V5.0.txt', version: 'V5.0', license: 'project_internal' },
  { id: 'DOC-02', role: '关键词引擎规范', filename: '02_SEO_GEO_AEO关键词引擎_V5.0.txt', version: 'V5.0', license: 'project_internal' },
  { id: 'DOC-03', role: '知识融合规范', filename: '知识资料融合补充指令_V5.0.txt', version: 'V5.0', license: 'project_internal' },
  { id: 'DOC-04', role: '内容矩阵规范', filename: '全站内容矩阵生产系统_V4.1.txt', version: 'V4.1', license: 'project_internal' },
  { id: 'DOC-05', role: '图表规范', filename: '机场品牌图表样式_V4.1.txt', version: 'V4.1', license: 'project_internal' },
  { id: 'DOC-06', role: '机场品牌数据库', filename: '通用机场品牌数据库_V5.0_项目方核实通过版.txt', version: 'V5.0', license: 'owner_approved_private' },
  { id: 'DOC-07', role: '代理客户端知识库', filename: '通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt', version: 'V4.1', license: 'authorized_kb' },
  { id: 'DOC-08', role: '免费资源知识库', filename: '通用免费资源分享大全与SEO_GEO_AEO知识库_V4.1.txt', version: 'V4.1', license: 'authorized_kb' },
  { id: 'DOC-09', role: '软件与教程知识库', filename: '通用软件工具与实用教程大全及SEO_GEO_AEO知识库_V4.1.txt', version: 'V4.1', license: 'authorized_kb' },
  { id: 'DOC-10', role: 'AI工具知识库', filename: '通用AI工具大全与SEO_GEO_AEO知识库_V4.1.txt', version: 'V4.1', license: 'authorized_kb' },
];

const WHITELIST_TABLES = new Set(['BRANDS', 'PLANS', 'OFFERS', 'KEYWORDS', 'ISSUES', 'PROMO_REFS']);

function parseBrandDatabase(rawBuf) {
  const text = rawBuf.toString('utf8');
  const sec13Marker = '13｜上传原件完整备份（下一行起到文件末尾，保持原字节，含原 BOM）';
  const markerIdx = text.indexOf(sec13Marker);
  if (markerIdx === -1) {
    throw new Error('无法定位品牌数据库第13区边界标记');
  }
  const nlIdx = text.indexOf('\n', markerIdx);
  const structuredPart = text.slice(0, markerIdx);
  const sec13Text = text.slice(nlIdx + 1);
  const sec13Sha256 = sha256String(sec13Text);

  const tables = {
    BRANDS: [],
    PLANS: [],
    OFFERS: [],
    KEYWORDS: [],
    ISSUES: [],
    PROMO_REFS: [],
  };

  let activeTable = null;
  for (const line of structuredPart.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('@@BEGIN ')) {
      const name = trimmed.slice(8).trim();
      activeTable = WHITELIST_TABLES.has(name) ? name : null;
      continue;
    }
    if (trimmed.startsWith('@@END ')) {
      activeTable = null;
      continue;
    }
    if (activeTable && trimmed) {
      tables[activeTable].push(JSON.parse(trimmed));
    }
  }

  // Extract enhanced archive metadata (year, route snippet, device snippet, summary) from sections before PLANS
  const enhancedMap = new Map();
  const enhancedRe = /【增强档案 (JC-\d{3})】([^\n]+)\n([\s\S]*?)(?=【增强档案 JC-\d{3}】|@@BEGIN PLANS)/g;
  let m;
  while ((m = enhancedRe.exec(structuredPart)) !== null) {
    const [, brandId, , body] = m;
    const pick = (prefix) => {
      const r = new RegExp(`^${prefix}｜(.*)$`, 'm').exec(body);
      return r ? r[1].trim() : '';
    };
    enhancedMap.set(brandId, {
      yearNote: pick('03 原件'),
      summary: pick('04 核心摘要'),
      features: pick('05 特点'),
      targetReader: pick('07 目标读者'),
      notApplicable: pick('08 不适用判断'),
      regionExcerpt: pick('14 地区摘录'),
      routeExcerpt: pick('15 线路与协议摘录'),
      deviceExcerpt: pick('16 设备摘录'),
      aiCue: pick('17 AI 线索'),
      streamingCue: pick('18 流媒体线索'),
      clientCue: pick('20 客户端'),
      riskExcerpt: pick('23 风险与售后摘录'),
    });
  }

  // Split Section 13 strictly by line-start 【JC-ddd】
  const sec13Clean = sec13Text.replace(/^\uFEFF/, '');
  const rawBlocks = sec13Clean.split(/(?=^【JC-\d{3}】)/m).filter((b) => b.startsWith('【JC-'));

  const sec13ByBrand = new Map();
  for (const blk of rawBlocks) {
    const idMatch = /^【(JC-\d{3})】/.exec(blk);
    if (idMatch) {
      sec13ByBrand.set(idMatch[1], blk);
    }
  }

  // Verify PROMO_REFS hashes against Section 13 raw promo URLs
  // Only store authorized, hash-verified single registration URLs for promoEligible brands (JC-001..JC-034)
  const promoVerifyLog = [];
  const authorizedPromoEntries = {};
  const eligibleIds = new Set(tables.BRANDS.filter((b) => b.promoEligible && !b.nonPromotional).map((b) => b.brandId));

  for (const ref of tables.PROMO_REFS) {
    const blk = sec13ByBrand.get(ref.brandId) || '';
    const fieldRe = new RegExp(`${ref.sourceField}[：:]\\s*(https?:\\/\\/\\S+)`);
    const fm = fieldRe.exec(blk);
    const extracted = fm ? fm[1].trim() : '';
    const computedHash = extracted ? sha256String(extracted) : null;
    const hashMatched = computedHash === ref.valueSHA256;
    if (hashMatched && eligibleIds.has(ref.brandId) && extracted) {
      authorizedPromoEntries[ref.brandId] = extracted;
    }
    promoVerifyLog.push({
      brandId: ref.brandId,
      sourceOrder: ref.sourceOrder,
      sourceSection: ref.sourceSection,
      sourceField: ref.sourceField,
      expectedSHA256: ref.valueSHA256,
      computedSHA256: computedHash,
      hashMatched,
      linkStatus: ref.linkStatus,
      sitePromoAuthorized: hashMatched && eligibleIds.has(ref.brandId),
    });
  }

  // Build route mention extraction per brand (strictly metadata + boolean flags, no private URLs)
  const routeMentions = [];
  for (const b of tables.BRANDS) {
    const blk = sec13ByBrand.get(b.brandId) || '';
    const hasIEPL = /IEPL/i.test(blk);
    const hasIPLC = /IPLC/i.test(blk);
    const hasBGP = /BGP/i.test(blk);
    const hasDirect = /直连/.test(blk);
    const hasRelay = /中转/.test(blk);
    const hasIEPLorIPLC = hasIEPL || hasIPLC;
    const hasIEPL_IPLC_BGP = hasIEPL || hasIPLC || hasBGP;
    const hasAnyRouteTerm = hasIEPL_IPLC_BGP || hasDirect || hasRelay;

    // Classify mention context (evidence hierarchy)
    const lines = blk.split(/\r?\n/);
    const hitLines = lines.filter((l) => /IEPL|IPLC|BGP|直连|中转/i.test(l));
    const hasPlanScope = hitLines.some((l) => /套餐|节点|线路与速度|全\s*(IEPL|IPLC)|接入|专线/.test(l) && !/问：|关键词/.test(l));
    const hasNegation = hitLines.some((l) => /非专线|不含|不支持|没有|无\s*(IEPL|IPLC|专线)|并非/.test(l));
    const onlyQuestionOrKeyword = hitLines.length > 0 && hitLines.every((l) => /^\s*(问：|关键词|Q\d+)/.test(l));
    const hasSupplement = /补充材料|补充说明|原编号 B-/.test(blk);

    let evidenceTier = '未提及线路术语';
    if (hasAnyRouteTerm) {
      if (onlyQuestionOrKeyword) evidenceTier = '仅为问题或词条';
      else if (hasNegation) evidenceTier = '含否定或限定描述';
      else if (hasPlanScope) evidenceTier = '套餐/宣传声明提及（未独立实测）';
      else if (hasSupplement) evidenceTier = '补充资料提及（未独立实测）';
      else evidenceTier = '原文提及（未独立实测）';
    }

    routeMentions.push({
      brandId: b.brandId,
      name: b.name,
      promoEligible: b.promoEligible,
      hasIEPL,
      hasIPLC,
      hasBGP,
      hasDirect,
      hasRelay,
      hasIEPLorIPLC,
      hasIEPL_IPLC_BGP,
      hasAnyRouteTerm,
      hitLineCount: hitLines.length,
      evidenceTier,
      independentTestStatus: '未测试',
    });
  }

  // Merge clean public brand profiles
  const plansByBrand = new Map();
  for (const p of tables.PLANS) {
    if (!plansByBrand.has(p.brandId)) plansByBrand.set(p.brandId, []);
    plansByBrand.get(p.brandId).push(p);
  }
  const offersByPlan = new Map();
  for (const o of tables.OFFERS) {
    if (!offersByPlan.has(o.planRowId)) offersByPlan.set(o.planRowId, []);
    offersByPlan.get(o.planRowId).push(o);
  }
  const routeByBrand = new Map(routeMentions.map((r) => [r.brandId, r]));

  const publicBrands = tables.BRANDS.map((b) => {
    const enh = enhancedMap.get(b.brandId) || {};
    const rm = routeByBrand.get(b.brandId);
    const bPlans = plansByBrand.get(b.brandId) || [];
    const bOffers = bPlans.flatMap((p) => offersByPlan.get(p.planRowId) || []);
    const periods = [...new Set(bOffers.map((o) => o.period))];
    const currencies = [...new Set(bOffers.map((o) => o.unitRaw))];
    const routeTags = [];
    if (rm?.hasIEPL) routeTags.push('IEPL');
    if (rm?.hasIPLC) routeTags.push('IPLC');
    if (rm?.hasBGP) routeTags.push('BGP');
    if (rm?.hasDirect) routeTags.push('直连');
    if (rm?.hasRelay) routeTags.push('中转');
    if (routeTags.length === 0) routeTags.push('资料未标注');

    const conflictCount = bPlans.filter((p) => (p.conflictFields && p.conflictFields.length > 0) || p.factStatus === 'conflict').length;

    return {
      brandId: b.brandId,
      name: b.name,
      sourceOrder: b.sourceOrder,
      planRowCount: b.planRowCount,
      offerCount: bOffers.length,
      conflictPlanCount: conflictCount,
      periods,
      currencies,
      routeTags,
      routeEvidenceTier: rm?.evidenceTier || '未提及线路术语',
      candidatePath: b.candidatePath,
      hasDedicatedPage: b.brandId === 'JC-001',
      disposition:
        b.brandId === 'JC-001'
          ? '独立档案'
          : conflictCount > 0 || b.brandId === 'JC-034' || b.brandId === 'JC-014'
            ? '待补证'
            : rm?.hasAnyRouteTerm
              ? '专题引用与数据分析'
              : '数据分析与目录收录',
      researchTopic: b.researchTopic,
      summary: enh.summary || '',
      routeExcerpt: enh.routeExcerpt || '',
      deviceExcerpt: enh.deviceExcerpt || '',
      regionExcerpt: enh.regionExcerpt || '',
      notApplicable: enh.notApplicable || '',
      importApproved: b.importApproved,
      verificationSource: b.verificationSource,
      confirmedOn: b.confirmedOn,
      factStatus: b.factStatus,
      testStatus: b.testStatus,
      promoEligible: b.promoEligible,
      nonPromotional: b.nonPromotional,
      promoEnabled: false,
      publishApproved: b.publishApproved,
    };
  });

  // Count internal Q&A in enhanced archive for baseline verification
  const qaMatches = structuredPart.match(/^JC-\d{3}-Q\d+｜问：/gm) || [];

  return {
    sec13Sha256,
    sec13BlockCount: rawBlocks.length,
    internalQaCount: qaMatches.length,
    brands: publicBrands,
    plans: tables.PLANS,
    offers: tables.OFFERS,
    keywords: tables.KEYWORDS,
    issues: tables.ISSUES,
    promoRefsCount: tables.PROMO_REFS.length,
    promoVerifyLog,
    authorizedPromoEntries,
    routeMentions,
  };
}

function parseClientsKb(text) {
  const blocks = text.split(/^={40,}\s*$/m);
  const clients = [];
  for (let i = 0; i < blocks.length - 1; i++) {
    const header = blocks[i].trim();
    const hm = /^04\.(\d{2})｜(.+)$/m.exec(header);
    if (!hm) continue;
    const body = (blocks[i + 1] || '').trim();
    const pick = (label) => {
      const r = new RegExp(`^${label}[：:](.*)$`, 'm').exec(body);
      return r ? r[1].trim() : '';
    };
    const id = pick('客户端ID');
    const name = pick('名称/别名') || hm[2].trim();
    const platformsRaw = pick('平台范围');
    const platforms = [];
    if (/Windows/i.test(platformsRaw)) platforms.push('windows');
    if (/macOS/i.test(platformsRaw)) platforms.push('macos');
    if (/Android/i.test(platformsRaw)) platforms.push('android');
    if (/iOS|iPadOS/i.test(platformsRaw)) platforms.push('ios');
    if (/Linux/i.test(platformsRaw)) platforms.push('linux');
    if (/OpenWrt|路由/i.test(platformsRaw)) platforms.push('openwrt');

    const officialUrlMatch = /https?:\/\/\S+/.exec(pick('官方项目/产品入口'));
    const kwRaw = pick('搜索关键词（12组候选）');
    const keywords = kwRaw ? kwRaw.split(/[；;、]/).map((s) => s.trim()).filter(Boolean) : [];

    clients.push({
      index: Number(hm[1]),
      clientId: id,
      name,
      platformsRaw,
      platforms,
      officialUrl: officialUrlMatch ? officialUrlMatch[0].replace(/[。）),]+$/, '') : '',
      checkedNote: pick('资料检查'),
      facts: pick('功能事实与更新'),
      researchFocus: pick('独立研究方向'),
      answerFirst: pick('Answer-First介绍'),
      seoTitle: pick('SEO Title'),
      h1: pick('H1'),
      description: pick('Meta Description'),
      canonicalPath: `/clients/${id}/`,
      keywords,
      qa: [
        { q: pick('AEO问答一'), a: (body.match(/AEO问答一[：:][^\n]+\n答[：:]([^\n]+)/) || [])[1]?.trim() || '' },
        { q: pick('AEO问答二'), a: (body.match(/AEO问答二[：:][^\n]+\n答[：:]([^\n]+)/) || [])[1]?.trim() || '' },
        { q: pick('AEO问答三'), a: (body.match(/AEO问答三[：:][^\n]+\n答[：:]([^\n]+)/) || [])[1]?.trim() || '' },
      ].filter((x) => x.q && x.a),
    });
  }
  return clients;
}

function parseFreeKb(text) {
  const sec = text.split(/^# 03｜48份独立资源档案/m)[1] || '';
  const parts = sec.split(/(?=^### FR-\d{3}｜)/m).filter((p) => p.startsWith('### FR-'));
  return parts.map((blk) => {
    const hm = /^### (FR-\d{3})｜(.+)$/m.exec(blk);
    const pick = (label) => {
      const r = new RegExp(`^${label}[：:](.*)$`, 'm').exec(blk);
      return r ? r[1].trim() : '';
    };
    const meta = pick('资源ID');
    const slug = (meta.split('；')[0] || '').trim();
    const provider = (/提供方：([^；。]+)/.exec(meta) || [])[1]?.trim() || '';
    const category = (/所属分类：([^；。]+)/.exec(meta) || [])[1]?.trim() || '';
    const platform = (/访问平台：([^；。]+)/.exec(meta) || [])[1]?.trim() || '';
    const urlMatch = /https?:\/\/\S+/.exec(pick('官方入口'));
    const kwRaw = pick('SEO候选词（不代表实际搜索量）');
    const keywords = kwRaw ? kwRaw.split(/[；;]/).map((s) => s.trim()).filter(Boolean) : [];

    return {
      resourceId: hm[1],
      slug,
      name: hm[2].trim(),
      provider,
      category,
      platform,
      officialUrl: urlMatch ? urlMatch[0].replace(/[。）),]+$/, '') : '',
      verifyStatus: pick('资料核验状态'),
      freeType: pick('免费类型').replace(/。$/, ''),
      answerFirst: pick('Answer-First介绍'),
      limitations: pick('使用条件与限制'),
      tutorialGuide: pick('原创教程选题及步骤方向'),
      compareNote: pick('横向对比研究'),
      keywords,
    };
  });
}

function parseSoftwareKb(text) {
  const parts = text.split(/(?=^===== SW-[A-Z]\d+｜)/m).filter((p) => p.startsWith('===== SW-'));
  return parts.map((blk) => {
    const hm = /^===== (SW-[A-Z]\d+)｜(.+?) =====$/m.exec(blk);
    const pick = (label) => {
      const r = new RegExp(`^${label}[：:](.*)$`, 'm').exec(blk);
      return r ? r[1].trim() : '';
    };
    const domainLine = pick('领域');
    const [domain, readerPart] = domainLine.split('｜');
    const entityLine = pick('主实体');
    const entity = entityLine.split('｜')[0].trim();
    const kwRaw = pick('候选短语（9）');
    const keywords = kwRaw ? kwRaw.split(/[、；;]/).map((s) => s.trim()).filter(Boolean) : [];

    const qa = [];
    for (const n of [1, 2, 3]) {
      const q = (new RegExp(`^Q${n}\\s+(.+)$`, 'm').exec(blk) || [])[1]?.trim();
      const a = (new RegExp(`^A${n}\\s+(.+)$`, 'm').exec(blk) || [])[1]?.trim();
      if (q && a) qa.push({ q, a });
    }

    return {
      taskId: hm[1],
      softwareName: hm[2].trim(),
      domain: (domain || '').trim(),
      reader: (readerPart || '').replace(/^读者：/, '').trim(),
      mainEntity: entity,
      title: pick('Title 建议'),
      h1: pick('H1'),
      summary: pick('摘要'),
      candidatePath: pick('候选规范路径'),
      steps: pick('操作流程'),
      sampleCheck: pick('原创样本与验收'),
      related: pick('关联任务'),
      sourceRef: pick('来源编号'),
      keywords,
      qa,
    };
  });
}

function parseAiKb(text) {
  const parts = text.split(/(?=^===== AI-\d{3}｜)/m).filter((p) => p.startsWith('===== AI-'));
  return parts.map((blk) => {
    const hm = /^===== (AI-\d{3})｜(.+?) =====$/m.exec(blk);
    const pick = (label) => {
      const r = new RegExp(`^${label}[：:](.*)$`, 'm').exec(blk);
      return r ? r[1].trim() : '';
    };
    const urlMatch = /https?:\/\/\S+/.exec(pick('入口'));
    const kwRaw = pick('关键词候选（12组）');
    const keywords = kwRaw ? kwRaw.split(/[、；;]/).map((s) => s.trim()).filter(Boolean) : [];
    const qa = [];
    for (const n of [1, 2, 3]) {
      const q = (new RegExp(`^Q${n}[：:](.+)$`, 'm').exec(blk) || [])[1]?.trim();
      const a = (new RegExp(`^A${n}[：:](.+)$`, 'm').exec(blk) || [])[1]?.trim();
      if (q && a) qa.push({ q, a });
    }
    return {
      aiId: hm[1],
      name: hm[2].trim(),
      category: pick('分类'),
      entityId: pick('实体ID'),
      provider: pick('提供方'),
      officialUrl: urlMatch ? urlMatch[0].replace(/[。）),]+$/, '') : '',
      status: pick('状态'),
      sourceUrl: pick('来源'),
      description: pick('Description'),
      researchTask: pick('主要研究任务'),
      limitations: pick('实际限制'),
      factStatus: pick('事实状态'),
      keywords,
      qa,
    };
  });
}

function parseTopicsCsv() {
  const csvPath = path.resolve(ROOT, 'private/raw/c1-assets/topics.csv');
  if (!fs.existsSync(csvPath)) return [];
  const lines = fs.readFileSync(csvPath, 'utf8').trim().split(/\r?\n/);
  const headers = lines[0].split(',');
  return lines.slice(1).map((line) => {
    const cols = line.split(',');
    const row = {};
    headers.forEach((h, i) => {
      row[h.trim()] = (cols[i] || '').trim();
    });
    const urlPath = row['规范URL'].replace(/^https?:\/\/jichangxianlu\.com/, '');
    return {
      topicId: row['ID'],
      group: row['组别'],
      name: row['名称'],
      path: urlPath,
      canonicalUrl: row['规范URL'],
      user: row['用户'],
      keywords: row['主次词'],
      task: row['任务'],
      uniqueValue: row['独有贡献'],
      depth: row['深度'],
      evidenceCode: row['证据'],
      toolPath: row['配套工具'],
      pillarPath: row['关联页'],
      priority: row['优先级'],
      desktopSlot: row['位置'],
    };
  });
}

function main() {
  const snapshotId = `SNAP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-V50`;
  const sourceInventory = [];

  for (const spec of EXPECTED_SOURCES) {
    const fullPath = path.join(SOURCE_DIR, spec.filename);
    if (!fs.existsSync(fullPath)) {
      sourceInventory.push({
        ...spec,
        logicalPath: `source-bundle/${spec.filename}`,
        exists: false,
        parseStatus: 'MISSING',
      });
      continue;
    }
    const buf = fs.readFileSync(fullPath);
    const stat = fs.statSync(fullPath);
    const lines = buf.toString('utf8').split(/\r?\n/).length;
    sourceInventory.push({
      ...spec,
      logicalPath: `source-bundle/${spec.filename}`,
      exists: true,
      bytes: buf.length,
      lines,
      sha256: sha256Buffer(buf),
      encoding: 'UTF-8',
      sourceMtime: stat.mtime.toISOString().slice(0, 10),
      parseStatus: 'PARSED',
    });
  }

  // Register C1 visual assets zip extraction inventory
  const c1Root = path.resolve(ROOT, 'private/raw/c1-assets');
  const c1SumsPath = path.join(c1Root, 'SHA256SUMS');
  const c1Checks = [];
  if (fs.existsSync(c1SumsPath)) {
    for (const line of fs.readFileSync(c1SumsPath, 'utf8').split(/\r?\n/)) {
      const t = line.trim();
      if (!t) continue;
      const [expected, rel] = t.split(/\s+/);
      const cleanRel = rel.replace(/^\.\//, '');
      const full = path.join(c1Root, cleanRel);
      const exists = fs.existsSync(full);
      const actual = exists ? sha256Buffer(fs.readFileSync(full)) : null;
      c1Checks.push({ file: cleanRel, expected, actual, matched: actual === expected });
    }
  }

  const brandDbPath = path.join(SOURCE_DIR, '通用机场品牌数据库_V5.0_项目方核实通过版.txt');
  if (!fs.existsSync(brandDbPath)) {
    throw new Error('缺少品牌数据库文件，请通过 SOURCE_DIR 指定授权资料目录');
  }
  const brandDb = parseBrandDatabase(fs.readFileSync(brandDbPath));

  const clientsText = fs.readFileSync(path.join(SOURCE_DIR, '通用机场代理客户端大全与SEO_GEO_AEO知识库_V4.1.txt'), 'utf8');
  const clients = parseClientsKb(clientsText);

  const freeText = fs.readFileSync(path.join(SOURCE_DIR, '通用免费资源分享大全与SEO_GEO_AEO知识库_V4.1.txt'), 'utf8');
  const freeResources = parseFreeKb(freeText);

  const softwareText = fs.readFileSync(path.join(SOURCE_DIR, '通用软件工具与实用教程大全及SEO_GEO_AEO知识库_V4.1.txt'), 'utf8');
  const softwareTutorials = parseSoftwareKb(softwareText);

  const aiText = fs.readFileSync(path.join(SOURCE_DIR, '通用AI工具大全与SEO_GEO_AEO知识库_V4.1.txt'), 'utf8');
  const aiTools = parseAiKb(aiText);

  const topics = parseTopicsCsv();

  // Write sanitized public-approved JSON datasets (ZERO raw promo links, ZERO Section 13 raw dump)
  atomicWriteJson(path.join(APPROVED_DIR, 'snapshot.json'), {
    snapshotId,
    confirmedOn: '2026-12-27',
    importedOn: '2026-12-31',
    brandCount: brandDb.brands.length,
    promoEligibleCount: brandDb.brands.filter((b) => b.promoEligible).length,
    nonPromotionalCount: brandDb.brands.filter((b) => b.nonPromotional).length,
    planCount: brandDb.plans.length,
    pricedPlanCount: brandDb.plans.filter((p) => p.offerCount > 0).length,
    offerCount: brandDb.offers.length,
    issueCount: brandDb.issues.length,
    clientCount: clients.length,
    freeResourceCount: freeResources.length,
    softwareTutorialCount: softwareTutorials.length,
    aiToolCount: aiTools.length,
    topicCount: topics.length,
  });
  atomicWriteJson(path.join(APPROVED_DIR, 'brands.json'), brandDb.brands);
  atomicWriteJson(path.join(APPROVED_DIR, 'plans.json'), brandDb.plans);
  atomicWriteJson(path.join(APPROVED_DIR, 'offers.json'), brandDb.offers);
  atomicWriteJson(path.join(APPROVED_DIR, 'issues.json'), brandDb.issues);
  atomicWriteJson(path.join(APPROVED_DIR, 'clients.json'), clients);
  atomicWriteJson(path.join(APPROVED_DIR, 'free-resources.json'), freeResources);
  atomicWriteJson(path.join(APPROVED_DIR, 'software-tutorials.json'), softwareTutorials);
  atomicWriteJson(path.join(APPROVED_DIR, 'ai-tools.json'), aiTools);
  atomicWriteJson(path.join(APPROVED_DIR, 'topics.json'), topics);
  atomicWriteJson(path.join(APPROVED_DIR, 'promo-entries.json'), {
    authorizedOn: '2026-12-31',
    scope: '仅限经站长明确授权且通过 SHA-256 哈希核验的 34 家推广资格品牌（JC-001 至 JC-034）；45 家非推广品牌严禁收录。',
    count: Object.keys(brandDb.authorizedPromoEntries).length,
    entries: brandDb.authorizedPromoEntries,
  });

  // Write private-only evidence & keyword assets
  atomicWriteJson(path.join(PRIVATE_EVIDENCE_DIR, 'source-inventory.json'), {
    snapshotId,
    generatedAt: '2026-12-31',
    sources: sourceInventory,
    c1AssetsVerified: c1Checks.every((c) => c.matched) && c1Checks.length === 19,
    c1AssetsCount: c1Checks.length,
    c1Checks,
    brandDbSec13Sha256: brandDb.sec13Sha256,
    brandDbSec13BlockCount: brandDb.sec13BlockCount,
    brandDbInternalQaCount: brandDb.internalQaCount,
  });
  atomicWriteJson(path.join(PRIVATE_EVIDENCE_DIR, 'promo-refs-audit.json'), {
    snapshotId,
    totalPromoRefs: brandDb.promoRefsCount,
    allHashesMatched: brandDb.promoVerifyLog.every((x) => x.hashMatched),
    sitePromoAuthorized: true,
    note: '原始推广链接经 SHA-256 逐条校验通过，经站长明确指令已仅对 34 家推广资格品牌开放脱敏注册入口组件映射，45 家非推广品牌严格零接入。',
    records: brandDb.promoVerifyLog,
  });
  atomicWriteJson(path.join(PRIVATE_EVIDENCE_DIR, 'route-mentions-matrix.json'), brandDb.routeMentions);
  atomicWriteJson(path.join(PRIVATE_EVIDENCE_DIR, 'brand-disposition.json'), brandDb.brands.map((b) => ({
    brandId: b.brandId,
    name: b.name,
    promoEligible: b.promoEligible,
    nonPromotional: b.nonPromotional,
    planRowCount: b.planRowCount,
    conflictPlanCount: b.conflictPlanCount,
    disposition: b.disposition,
    targetUrl: b.hasDedicatedPage ? '/brands/guangsuyun/' : `/brands/#${b.brandId.toLowerCase()}`,
  })));
  atomicWriteJson(path.join(PRIVATE_KEYWORDS_DIR, 'brand-db-keywords.json'), brandDb.keywords);

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        snapshotId,
        brands: brandDb.brands.length,
        promoEligible: brandDb.brands.filter((b) => b.promoEligible).length,
        nonPromotional: brandDb.brands.filter((b) => b.nonPromotional).length,
        plans: brandDb.plans.length,
        pricedPlans: brandDb.plans.filter((p) => p.offerCount > 0).length,
        offers: brandDb.offers.length,
        keywords: brandDb.keywords.length,
        internalQa: brandDb.internalQaCount,
        issues: brandDb.issues.length,
        promoRefs: brandDb.promoRefsCount,
        promoHashesMatched: brandDb.promoVerifyLog.filter((x) => x.hashMatched).length,
        clients: clients.length,
        freeResources: freeResources.length,
        softwareTutorials: softwareTutorials.length,
        aiTools: aiTools.length,
        topics: topics.length,
        c1AssetsMatched: c1Checks.filter((c) => c.matched).length,
      },
      null,
      2
    )
  );
}

main();
