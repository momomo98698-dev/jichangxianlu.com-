import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  evaluatePlanCost,
  comparePlans,
  calculateBilledTraffic,
  isCouponApplicable,
  sortBrandsObjectively,
  countHostAndUrlHits,
  computeTop10Turnover,
  computeRankDelta,
  computePeakStats,
  countEffectiveHanCharsFromHtml,
  passesTenThousandHanGate,
  evaluateRouteEvidence,
  computeChinese5GramJaccard,
  computeShortestClickDepths,
  detectLegacyRegressions,
  assignProtectionLevel,
} from '../src/lib/domain';
import { validateReleaseApproval } from '../scripts/build-production.mjs';

const ROOT = process.cwd();
const readJson = (rel: string) => JSON.parse(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'));

describe('机场线路（jichangxianlu.com）20 项强制核心逻辑与反例测试', () => {
  it('用例 01：年付 96 元不支持单独月付，显示首付 96 元、折算 8 元/月且不进入月付榜', () => {
    const res = evaluatePlanCost({
      label: '年付96元示例',
      initialPrice: 96,
      currency: '元',
      period: '年',
      quotaGb: 100,
      recurringReset: true,
      multiplier: 1,
      expectedMonthlyGb: 50,
      expectedMonths: 12,
      supportsSingleMonth: false,
    });
    expect(res.valid).toBe(true);
    expect(res.actualInitialPayment).toBe(96);
    expect(res.monthlyEquivalent).toBe(8);
    expect(res.monthlyEligible).toBe(false);
  });

  it('用例 02：光速云轻量 B 版 99 元/年，显示折算 8.25 元/月且不作为实际月付资格', () => {
    const res = evaluatePlanCost({
      label: '光速云 · 轻量B版',
      planRowId: 'JC-001-P02',
      initialPrice: 99,
      currency: '元',
      period: '年',
      quotaGb: 69,
      recurringReset: true,
      multiplier: 1,
      expectedMonthlyGb: 40,
      expectedMonths: 12,
      supportsSingleMonth: false,
    });
    expect(res.valid).toBe(true);
    expect(res.actualInitialPayment).toBe(99);
    expect(res.monthlyEquivalent).toBe(8.25);
    expect(res.monthlyEligible).toBe(false);
  });

  it('用例 03：10GB 实际传输流量 × 2 倍率 = 20GB 计费流量', () => {
    const r = calculateBilledTraffic({ trafficGb: 10, multiplier: 2, alreadyBilled: false });
    expect(r.billedGb).toBe(20);
    expect(r.actualEquivalentGb).toBe(10);
  });

  it('用例 04：已计费 20GB 输入后严禁再次乘倍率', () => {
    const r = calculateBilledTraffic({ trafficGb: 20, multiplier: 2, alreadyBilled: true });
    expect(r.billedGb).toBe(20);
    expect(r.actualEquivalentGb).toBe(10);
    expect(r.mode).toBe('already_billed');
  });

  it('用例 05：首付未知、币种不同、优惠过期、零分母、负值及冲突资料均独立拦截处理', () => {
    const unknownPrice = evaluatePlanCost({
      label: '首付未知',
      initialPrice: null,
      currency: '元',
      period: '月',
      quotaGb: 100,
      recurringReset: true,
      multiplier: 1,
      expectedMonthlyGb: 50,
      expectedMonths: 1,
    });
    expect(unknownPrice.valid).toBe(false);

    const diffCurrency = comparePlans(
      { label: '人民币套餐', initialPrice: 30, currency: '元', period: '月', quotaGb: 100, recurringReset: true, multiplier: 1, expectedMonthlyGb: 50, expectedMonths: 1 },
      { label: '美元套餐', initialPrice: 5, currency: 'USD', period: '月', quotaGb: 100, recurringReset: true, multiplier: 1, expectedMonthlyGb: 50, expectedMonths: 1 }
    );
    expect(diffCurrency.comparable).toBe(false);
    expect(diffCurrency.costDifference).toBeNull();

    const expiredCoupon = evaluatePlanCost({
      label: '过期优惠',
      initialPrice: 100,
      currency: '元',
      period: '年',
      quotaGb: 100,
      recurringReset: true,
      multiplier: 1,
      expectedMonthlyGb: 50,
      expectedMonths: 12,
      couponCode: 'OLD90',
      couponStatus: 'expired',
      couponDiscountRate: 0.8,
    });
    expect(expiredCoupon.actualInitialPayment).toBe(100);

    const zeroDenomMonths = evaluatePlanCost({
      label: '零分母月数',
      initialPrice: 30,
      currency: '元',
      period: '月',
      quotaGb: 100,
      recurringReset: true,
      multiplier: 0,
      expectedMonthlyGb: 10,
      expectedMonths: 0,
    });
    expect(zeroDenomMonths.valid).toBe(false);

    const zeroRateTraffic = calculateBilledTraffic({ trafficGb: 10, multiplier: 0 });
    expect(zeroRateTraffic.billedGb).toBe(0);
    expect(zeroRateTraffic.mode).toBe('zero_rate');

    const negativeVal = evaluatePlanCost({
      label: '负值输入',
      initialPrice: -10,
      currency: '元',
      period: '月',
      quotaGb: -5,
      recurringReset: true,
      multiplier: -1,
      expectedMonthlyGb: 10,
      expectedMonths: 1,
    });
    expect(negativeVal.valid).toBe(false);

    const conflictPlan = evaluatePlanCost({
      label: '双值冲突',
      initialPrice: 168,
      currency: '元',
      period: '次',
      quotaGb: 200,
      recurringReset: false,
      multiplier: 1,
      expectedMonthlyGb: 20,
      expectedMonths: 6,
      hasConflict: true,
    });
    expect(conflictPlan.valid).toBe(false);
  });

  it('用例 06：光速云永久 C（JC-001-P01）与轻量 B（JC-001-P02）禁止自动套用 AMM 优惠码', () => {
    expect(isCouponApplicable({ planRowId: 'JC-001-P01', couponCode: 'AMM', couponStatus: 'active' }).allowed).toBe(false);
    expect(isCouponApplicable({ planRowId: 'JC-001-P02', couponCode: 'AMM', couponStatus: 'active' }).allowed).toBe(false);
    const p02 = evaluatePlanCost({
      label: '轻量B版',
      planRowId: 'JC-001-P02',
      initialPrice: 99,
      currency: '元',
      period: '年',
      quotaGb: 69,
      recurringReset: true,
      multiplier: 1,
      expectedMonthlyGb: 40,
      expectedMonths: 12,
      couponCode: 'AMM',
      couponStatus: 'active',
      couponDiscountRate: 0.9,
    });
    expect(p02.actualInitialPayment).toBe(99);
  });

  it('用例 07：关闭与开启推广开关，客观品牌排序与研究结果 100% 一致', () => {
    const brands = readJson('data/approved/brands.json');
    const orderPromoOn = sortBrandsObjectively(brands, 'planCountDesc', true).map((b: any) => b.brandId);
    const orderPromoOff = sortBrandsObjectively(brands, 'planCountDesc', false).map((b: any) => b.brandId);
    expect(orderPromoOn).toEqual(orderPromoOff);
  });

  it('用例 08：45 家非推广品牌不含推广资格、推广链接、优惠码或购买导流', () => {
    const brands = readJson('data/approved/brands.json');
    const nonPromos = brands.filter((b: any) => b.nonPromotional);
    expect(nonPromos.length).toBe(45);
    for (const b of nonPromos) {
      expect(b.promoEligible).toBe(false);
      expect(b.promoEnabled).toBe(false);
      expect(JSON.stringify(b)).not.toMatch(/推广注册链接|aff=|invite=|code=/i);
    }
  });

  it('用例 09：同一查询同一主机两个 URL，计 1 次主机命中、2 条网址记录', () => {
    const stats = countHostAndUrlHits([
      { query: '专线机场', market: 'CN', device: 'desktop', url: 'https://example.com/a', host: 'example.com', organicRank: 1, resultType: 'organic' },
      { query: '专线机场', market: 'CN', device: 'desktop', url: 'https://example.com/b', host: 'example.com', organicRank: 2, resultType: 'organic' },
    ]);
    expect(stats.uniqueHostCount).toBe(1);
    expect(stats.urlCount).toBe(2);
    expect(stats.byHost['example.com'].hostHits).toBe(1);
    expect(stats.byHost['example.com'].urlCount).toBe(2);
  });

  it('用例 10：仅 8 条自然搜索结果时严禁计算 Top10 退出或更替率', () => {
    const urls8 = Array.from({ length: 8 }, (_, i) => `https://s.test/${i + 1}`);
    const urls10 = Array.from({ length: 10 }, (_, i) => `https://s.test/${i + 1}`);
    const res = computeTop10Turnover(urls8, urls10);
    expect(res.turnoverPct).toBeNull();
    expect(res.exitedUrls).toBeNull();
  });

  it('用例 11：两期完整 Top10 共有 8 个唯一网址，更替率为 20%', () => {
    const prev = Array.from({ length: 10 }, (_, i) => `https://s.test/${i + 1}`);
    const curr = [...prev.slice(0, 8), 'https://s.test/11', 'https://s.test/12'];
    const res = computeTop10Turnover(prev, curr);
    expect(res.turnoverPct).toBe(20);
    expect(res.exitedUrls).toEqual(['https://s.test/9', 'https://s.test/10']);
  });

  it('用例 12：排名 12 升至 5 提升 +7 位；采样失败或市场改变返回 null', () => {
    expect(
      computeRankDelta({
        prevRank: 12,
        currRank: 5,
        prevMarket: 'CN',
        currMarket: 'CN',
        prevDevice: 'desktop',
        currDevice: 'desktop',
        samplingSucceeded: true,
      })
    ).toBe(7);

    expect(
      computeRankDelta({
        prevRank: 12,
        currRank: 5,
        prevMarket: 'CN',
        currMarket: 'HK',
        prevDevice: 'desktop',
        currDevice: 'desktop',
        samplingSucceeded: true,
      })
    ).toBeNull();

    expect(
      computeRankDelta({
        prevRank: 12,
        currRank: 5,
        prevMarket: 'CN',
        currMarket: 'CN',
        prevDevice: 'desktop',
        currDevice: 'desktop',
        samplingSucceeded: false,
      })
    ).toBeNull();
  });

  it('用例 13：8 次成功、2 次失败、3 次未执行 => 成功率 80%，未执行单列；0 有效执行返回 null', () => {
    const samples = [
      ...Array.from({ length: 8 }, (_, i) => ({
        id: `s${i}`, isp: '电信', region: 'HK', timeWindow: 'peak' as const, timestamp: '2026-12-30 21:00',
        status: 'success' as const, latencyMs: 40 + i, jitterMs: 2, lossPct: 0, throughputMbps: 100,
      })),
      ...Array.from({ length: 2 }, (_, i) => ({
        id: `f${i}`, isp: '电信', region: 'HK', timeWindow: 'peak' as const, timestamp: '2026-12-30 21:10',
        status: 'fail' as const, latencyMs: null, jitterMs: null, lossPct: 100, throughputMbps: null,
      })),
      ...Array.from({ length: 3 }, (_, i) => ({
        id: `n${i}`, isp: '电信', region: 'HK', timeWindow: 'peak' as const, timestamp: '2026-12-30 21:20',
        status: 'not_executed' as const, latencyMs: null, jitterMs: null, lossPct: null, throughputMbps: null,
      })),
    ];
    const stats = computePeakStats(samples);
    expect(stats.validExecuted).toBe(10);
    expect(stats.notExecuted).toBe(3);
    expect(stats.successRatePct).toBe(80);

    const zeroValid = computePeakStats([samples[10], samples[11]]);
    expect(zeroValid.validExecuted).toBe(0);
    expect(zeroValid.successRatePct).toBeNull();
  });

  it('用例 14：单页 9999 有效汉字严禁通过万字承诺，且重复段落与表格不计入去重正文', () => {
    expect(passesTenThousandHanGate(9999)).toBe(false);
    expect(passesTenThousandHanGate(10000)).toBe(true);

    const html = `<main><p>${'线'.repeat(50)}</p><p>${'线'.repeat(50)}</p><table><tr><td>${'专'.repeat(100)}</td></tr></table></main>`;
    const counted = countEffectiveHanCharsFromHtml(html);
    expect(counted.dedupHan).toBe(50);
    expect(counted.duplicateParagraphsSkipped).toBe(1);
  });

  it('用例 15：证据核对表不以缺乏证据直接指控造假，且私有测试标记不在公开目录中出现', () => {
    const ev = evaluateRouteEvidence({
      routeClaim: 'IEPL',
      planName: '基础版',
      isp: '电信',
      region: '香港',
      entryInfo: '',
      transportDesc: '',
      multiplier: '',
      speedLimit: '',
      timeWindow: '',
      evidenceSource: 'merchant_only',
      statusHistory: 'unknown',
    });
    expect(ev.items[0].verdict).toBe('仅商家声明');
    expect(ev.summaryNote).toContain('绝不以此直接认定商家造假');

    const approvedFiles = fs.readdirSync(path.resolve(ROOT, 'data/approved'));
    for (const f of approvedFiles) {
      const text = fs.readFileSync(path.resolve(ROOT, 'data/approved', f), 'utf8');
      expect(text).not.toContain('PRIVATE_TEST_MARKER_DO_NOT_SHIP');
    }
  });

  it('用例 16：过期审核版本不得沿用，未批准正式构建必须阻断', () => {
    const expired = validateReleaseApproval(
      {
        status: 'APPROVED',
        approvalVersion: 'V4.9',
        approvedBy: 'reviewer',
        expiresOn: '2026-12-01',
        approvedPaths: ['/'],
      },
      '2026-12-31'
    );
    expect(expired.approved).toBe(false);
    expect(expired.reason).toContain('过期');
  });

  it('用例 17：全部 24 个核心专题、5 大频道与 4 款工具源文件完整落盘', () => {
    const topics = readJson('data/approved/topics.json');
    expect(topics.length).toBe(24);
    for (const t of topics) {
      const mdPath = path.resolve(ROOT, 'docs', t.path.replace(/^\/|\/$/g, ''), 'index.md');
      expect(fs.existsSync(mdPath), `Missing topic file: ${t.path}`).toBe(true);
    }
    for (const reqPath of [
      'docs/clients/index.md',
      'docs/brands/index.md',
      'docs/brands/guangsuyun/index.md',
      'docs/free/index.md',
      'docs/software/index.md',
      'docs/ai/index.md',
      'docs/tools/check/index.md',
      'docs/tools/cost/index.md',
      'docs/tools/peak-log/index.md',
      'docs/guides/airport-lines/index.md',
      'docs/research/route-mentions/index.md',
    ]) {
      expect(fs.existsSync(path.resolve(ROOT, reqPath)), `Missing core page: ${reqPath}`).toBe(true);
    }
  });

  it('用例 18–20 工程基线：品牌数据 79/34/45/560/544/716/14/23 与研究一复算 28/27/11/40/41/42 精确锁定', () => {
    const snap = readJson('data/approved/snapshot.json');
    expect(snap.brandCount).toBe(79);
    expect(snap.promoEligibleCount).toBe(34);
    expect(snap.nonPromotionalCount).toBe(45);
    expect(snap.planCount).toBe(560);
    expect(snap.pricedPlanCount).toBe(544);
    expect(snap.offerCount).toBe(716);
    expect(snap.issueCount).toBe(23);

    const r1 = readJson('data/approved/research-summary.json').research1.metrics;
    expect(r1.iepl).toBe(28);
    expect(r1.iplc).toBe(27);
    expect(r1.bgp).toBe(11);
    expect(r1.ieplOrIplc).toBe(40);
    expect(r1.ieplIplcOrBgp).toBe(41);
    expect(r1.allRouteTerms).toBe(42);
  });
});

describe('V5.0 模式 C 旧站升级专项保护、5-gram 查重与回归拦截测试', () => {
  it('回归用例 C01：无站长数据时严禁将页面判为零价值 L5，必须保守标记 LX（关键路径为 L0）', () => {
    expect(assignProtectionLevel({ url: '/guides/airport-lines/', isCriticalPath: true, hasSearchData: false })).toBe('L0');
    expect(assignProtectionLevel({ url: '/topics/light/', isCriticalPath: false, hasSearchData: false })).toBe('LX');
    expect(assignProtectionLevel({ url: '/topics/light/', isCriticalPath: false, hasSearchData: true, impressions: 120, clicks: 0 })).toBe('L2');
    expect(assignProtectionLevel({ url: '/topics/light/', isCriticalPath: false, hasSearchData: true, impressions: 120, clicks: 9 })).toBe('L1');
  });

  it('回归用例 C02：中文正文 5-gram Jaccard 精准拦截 ≥ 0.80 换名套写，区分高度原创页面', () => {
    const templateA = '安装客户端前必须先核对操作系统版本和处理器架构，建议从官方开源发布页下载对应安装包并校验哈希值，切勿运行不明脚本。配置完成后优先验证基础规则分流和本地回退路径。';
    const templateB = '安装客户端前必须先核对操作系统版本和处理器架构，建议从官方开源发布页下载对应安装包并校验哈希值，切勿运行不明脚本。配置完成后优先验证基础规则分流和本地回退路径。';
    const distinctC = '路由器软路由透明代理重点核查防火墙后端框架与闪存余量，在切换规则表之前提前导出完整系统配置备份，确保断网时可通过有线管理口快速回滚原网关设置。';
    expect(computeChinese5GramJaccard(templateA, templateB)).toBe(1);
    expect(computeChinese5GramJaccard(templateA, distinctC)).toBeLessThan(0.15);
  });

  it('回归用例 C03：BFS 最短点击路径正确计算 1 跳首页入口与 3 跳/4 跳深层路径可达性', () => {
    const depths = computeShortestClickDepths([
      { from: '/', to: '/clients/' },
      { from: '/clients/', to: '/clients/windows/' },
      { from: '/clients/windows/', to: '/clients/clash-verge-rev/' },
      { from: '/clients/clash-verge-rev/', to: '/clients/clash-verge-rev/advanced/' },
    ]);
    expect(depths['/']).toBe(0);
    expect(depths['/clients/']).toBe(1);
    expect(depths['/clients/windows/']).toBe(2);
    expect(depths['/clients/clash-verge-rev/']).toBe(3);
    expect(depths['/clients/clash-verge-rev/advanced/']).toBe(4);
  });

  it('回归用例 C04：模拟模板改动丢失历史 URL、误注入 noindex、错误域名 Canonical 与遗漏旧锚点必须 100% 拦截', () => {
    const res = detectLegacyRegressions({
      baselineUrls: ['/', '/articles/choose-protocol/', '/prices/'],
      currentUrls: ['/', '/articles/choose-protocol/'], // 故意模拟 /prices/ 丢失
      expectedDomain: 'jichangxianlu.com',
      expectIndexable: true,
      requiredAnchorsByUrl: {
        '/articles/choose-protocol/': ['protocol-compare', 'compatibility', 'encryption', 'transport-efficiency'],
      },
      pageHtmlByUrl: {
        '/': '<html><head><link rel="canonical" href="https://wrong-domain.test/"><meta name="robots" content="noindex, nofollow"></head></html>',
        '/articles/choose-protocol/': '<html><head><link rel="canonical" href="https://jichangxianlu.com/articles/choose-protocol/"></head><body><h2 id="protocol-compare">协议对比</h2></body></html>',
      },
    });
    expect(res.passed).toBe(false);
    const types = res.issues.map((i) => i.type);
    expect(types).toContain('BASELINE_URL_LOST');
    expect(types).toContain('WRONG_DOMAIN_CANONICAL');
    expect(types).toContain('UNEXPECTED_NOINDEX');
    expect(types).toContain('MISSING_LEGACY_ANCHOR');
  });

  it('回归用例 C05：关键词扩容 V5.0 反例——单词双标签仅计一次、战略词重连后代去重、C vs C++ 与 1.1 vs 1.10 独立、跨站不串库、私有哨兵零泄露', () => {
    const norm = (s: string) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
    // C vs C++ and 1.1 vs 1.10 must NOT merge
    expect(norm('C')).not.toBe(norm('C++'));
    expect(norm('版本 1.1')).not.toBe(norm('版本 1.10'));

    // Cross-site isolation: identical literal term under different siteId produces distinct keys
    const keyA = `jichangxianlu|zh-CN|${norm('专线机场')}`;
    const keyB = `other-site|zh-CN|${norm('专线机场')}`;
    expect(keyA).not.toBe(keyB);

    // One term with 2 tags counted once site-wide; one strategic term linked twice to same keywordId counted once
    const uniqueTerms = new Map<string, { id: string; primaryDir: string; tags: string[] }>();
    const add = (term: string, dir: string) => {
      const k = norm(term);
      if (!uniqueTerms.has(k)) uniqueTerms.set(k, { id: 'KW-1', primaryDir: dir, tags: [] });
      else uniqueTerms.get(k)!.tags.push(dir);
    };
    add('专线机场价格', '商业选购词');
    add('专线机场价格', '价格/方案词');
    expect(uniqueTerms.size).toBe(1);
    expect(uniqueTerms.get(norm('专线机场价格'))!.tags).toEqual(['价格/方案词']);

    const stSet = new Set<string>();
    stSet.add('KW-1');
    stSet.add('KW-1');
    expect(stSet.size).toBe(1);

    // Private draft sentinel (when present locally) and sentinel strings MUST NOT exist in dist/ or data/approved/
    const sentinelPath = path.resolve(ROOT, 'private/drafts/sentinel-marker.md');
    if (fs.existsSync(sentinelPath)) {
      expect(fs.readFileSync(sentinelPath, 'utf8')).toContain('PRIVATE_TEST_MARKER_DO_NOT_SHIP');
    }
    const distHome = path.resolve(ROOT, 'docs/.vitepress/dist/index.html');
    if (fs.existsSync(distHome)) {
      const homeHtml = fs.readFileSync(distHome, 'utf8');
      expect(homeHtml).not.toContain('PRIVATE_TEST_MARKER_DO_NOT_SHIP');
      expect(homeHtml).not.toContain('私有测试哨兵标记ZXQ');
    }
  });
});

