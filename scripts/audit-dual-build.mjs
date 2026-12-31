#!/usr/bin/env node
/**
 * Production (INDEXABLE=true) + No-Promo (PROMO_ENABLED=false) 双构建隐私与 SEO 审计（audit:dual-build）：
 * 1. 构建 production（INDEXABLE=true, PROMO_ENABLED=true）并验证 robots/indexable/SEO/隐私 0 泄漏、34+1 条经核验注册入口
 * 2. 构建 no-promo（INDEXABLE=true, PROMO_ENABLED=false）并验证 0 条推广链接、79 家客观排序 100% 一致、隐私 0 泄漏
 * 3. 完成后自动恢复本地安全预览构建（npm run build:preview：INDEXABLE=false + Pagefind），防止本地预览意外暴露 indexable
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.resolve(ROOT, 'docs/.vitepress/dist');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });

function runStep(cmd, args, envExtra = {}) {
  return execFileSync(cmd, args, {
    cwd: ROOT,
    env: { ...process.env, ...envExtra },
    encoding: 'utf8',
    stdio: 'pipe',
  });
}

function inspectBuiltDist() {
  const robots = fs.readFileSync(path.join(DIST, 'robots.txt'), 'utf8');
  const homeHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const brandsHtml = fs.readFileSync(path.join(DIST, 'brands/index.html'), 'utf8');
  const pricesHtml = fs.readFileSync(path.join(DIST, 'prices/index.html'), 'utf8');
  const gsyHtml = fs.readFileSync(path.join(DIST, 'brands/guangsuyun/index.html'), 'utf8');
  const pfEntryPath = path.join(DIST, 'pagefind/pagefind-entry.json');
  const pfEntry = fs.existsSync(pfEntryPath) ? JSON.parse(fs.readFileSync(pfEntryPath, 'utf8')) : null;
  const pagefindPages = pfEntry?.languages?.['zh-cn']?.page_count ?? 0;

  const countSponsored = (html) => (html.match(/rel="[^"]*sponsored[^"]*"/gi) || []).length;
  const extractBrandIds = (html) => [...html.matchAll(/<tr\b[^>]*\bid=["'](jc-\d{3})["']/gi)].map((m) => m[1].toUpperCase());
  const dedicatedBrandSlugs = ['guangsuyun', 'jilianyun', 'huanqiuti', 'sogoyun', 'ermaoyun'];
  const dedicatedSponsoredTotal = dedicatedBrandSlugs.reduce((sum, slug) => {
    const p = path.join(DIST, `brands/${slug}/index.html`);
    return sum + (fs.existsSync(p) ? countSponsored(fs.readFileSync(p, 'utf8')) : 0);
  }, 0);

  return {
    robotsAllowAll: robots.includes('Allow: /') && !/^Disallow:\s*\/\s*$/m.test(robots) && !/^Disallow:\s*\/search\/?\s*$/m.test(robots),
    robotsDisallowAll: /^Disallow:\s*\/\s*$/m.test(robots),
    homeIndexFollow: /<meta[^>]+name=["']robots["'][^>]+content=["']index,\s*follow["']/i.test(homeHtml),
    homeNoIndex: /<meta[^>]+name=["']robots["'][^>]+content=["']noindex,\s*nofollow["']/i.test(homeHtml),
    homeHasPromoAside: homeHtml.includes('rr-promo-wrap'),
    brandsSponsoredLinks: countSponsored(brandsHtml),
    pricesSponsoredLinks: countSponsored(pricesHtml),
    pricesHasExactDisclosure: pricesHtml.includes('含推广链接，通过链接注册可能为本站带来佣金'),
    guangsuyunSponsoredLinks: countSponsored(gsyHtml),
    dedicatedBrandsSponsoredTotal: dedicatedSponsoredTotal,
    pagefindPages,
    brandIds: extractBrandIds(brandsHtml),
  };
}

// 1. Production build (INDEXABLE=true, PROMO_ENABLED=true + Pagefind)
runStep(npmCmd, ['run', 'build'], { INDEXABLE: 'true', PROMO_ENABLED: 'true' });
const prodSeo = JSON.parse(runStep('node', ['scripts/seo-audit.mjs'], { INDEXABLE: 'true' }));
const prodPrivacy = JSON.parse(runStep('node', ['scripts/privacy-audit.mjs'], { INDEXABLE: 'true' }));
const prodState = inspectBuiltDist();

// 2. No-Promo build (INDEXABLE=true, PROMO_ENABLED=false + independent Pagefind)
runStep(npmCmd, ['run', 'build'], { INDEXABLE: 'true', PROMO_ENABLED: 'false' });
const noPromoSeo = JSON.parse(runStep('node', ['scripts/seo-audit.mjs'], { INDEXABLE: 'true' }));
const noPromoPrivacy = JSON.parse(runStep('node', ['scripts/privacy-audit.mjs'], { INDEXABLE: 'true' }));
const noPromoState = inspectBuiltDist();

// 3. Restore build according to KEEP_PRODUCTION env (defaults to production INDEXABLE=true if requested, else safe preview)
const keepProd = process.env.KEEP_PRODUCTION === 'true';
if (keepProd) {
  runStep(npmCmd, ['run', 'build'], { INDEXABLE: 'true', PROMO_ENABLED: 'true' });
} else {
  runStep(npmCmd, ['run', 'build:preview'], { INDEXABLE: 'false', PROMO_ENABLED: 'true' });
}
const finalState = inspectBuiltDist();

const objectiveOrderIdentical =
  prodState.brandIds.length === 79 &&
  noPromoState.brandIds.length === 79 &&
  prodState.brandIds.every((id, i) => id === noPromoState.brandIds[i]);

const passed =
  prodState.robotsAllowAll &&
  prodState.homeIndexFollow &&
  prodState.homeHasPromoAside &&
  prodState.brandsSponsoredLinks === 34 &&
  prodState.pricesSponsoredLinks >= 1 &&
  prodState.pricesHasExactDisclosure &&
  prodState.guangsuyunSponsoredLinks === 1 &&
  prodState.pagefindPages === 98 &&
  prodSeo.status === 'PASS' &&
  prodPrivacy.status === 'PASS' &&
  noPromoState.robotsAllowAll &&
  noPromoState.homeIndexFollow &&
  !noPromoState.homeHasPromoAside &&
  noPromoState.brandsSponsoredLinks === 0 &&
  noPromoState.pricesSponsoredLinks === 0 &&
  noPromoState.guangsuyunSponsoredLinks === 0 &&
  noPromoState.dedicatedBrandsSponsoredTotal === 0 &&
  noPromoState.pagefindPages === 98 &&
  noPromoSeo.status === 'PASS' &&
  noPromoPrivacy.status === 'PASS' &&
  objectiveOrderIdentical &&
  (keepProd ? finalState.robotsAllowAll && finalState.homeIndexFollow : finalState.robotsDisallowAll && finalState.homeNoIndex);

const report = {
  generatedAt: '2026-12-31',
  status: passed ? 'PASS' : 'FAIL',
  productionBuild: {
    indexable: true,
    promoEnabled: true,
    robotsAllowAll: prodState.robotsAllowAll,
    homeIndexFollow: prodState.homeIndexFollow,
    homeHasPromoAside: prodState.homeHasPromoAside,
    brandsSponsoredLinks: prodState.brandsSponsoredLinks,
    pricesSponsoredLinks: prodState.pricesSponsoredLinks,
    pricesHasExactDisclosure: prodState.pricesHasExactDisclosure,
    guangsuyunSponsoredLinks: prodState.guangsuyunSponsoredLinks,
    pagefindPages: prodState.pagefindPages,
    seoStatus: prodSeo.status,
    privacyStatus: prodPrivacy.status,
    privacyFindings: prodPrivacy.findingCount,
  },
  noPromoBuild: {
    indexable: true,
    promoEnabled: false,
    robotsAllowAll: noPromoState.robotsAllowAll,
    homeIndexFollow: noPromoState.homeIndexFollow,
    homeHasPromoAside: noPromoState.homeHasPromoAside,
    brandsSponsoredLinks: noPromoState.brandsSponsoredLinks,
    pricesSponsoredLinks: noPromoState.pricesSponsoredLinks,
    guangsuyunSponsoredLinks: noPromoState.guangsuyunSponsoredLinks,
    pagefindPages: noPromoState.pagefindPages,
    seoStatus: noPromoSeo.status,
    privacyStatus: noPromoPrivacy.status,
    privacyFindings: noPromoPrivacy.findingCount,
  },
  objectiveOrderIdentical,
  finalRestoredMode: keepProd ? 'production_indexable_true' : 'safe_preview_indexable_false',
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/dual-build-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!passed) process.exit(1);
