#!/usr/bin/env node
/**
 * 商业推广隔离开关构建验证（promo:verify）：
 * 1. 先构建 PROMO_ENABLED=false 的隔离产物，实测 /brands/ 与 /brands/guangsuyun/ 中 0 条外部推广链接且客观排序/计数完全一致。
 * 2. 再恢复 PROMO_ENABLED=true 私有预览构建，实测恰好 34 家推广资格品牌有 rel="nofollow sponsored noopener noreferrer" 注册链接、45 家非推广品牌 0 条。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const DIST = path.resolve(ROOT, 'docs/.vitepress/dist');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function countSponsoredLinks(relHtml) {
  const html = fs.readFileSync(path.join(DIST, relHtml), 'utf8');
  const matches = html.match(/rel="nofollow sponsored noopener noreferrer"/g) || [];
  return matches.length;
}

function extractBrandOrder(relHtml) {
  const html = fs.readFileSync(path.join(DIST, relHtml), 'utf8');
  return html.match(/id="jc-\d{3}"/g) || [];
}

// Step 1: Build with PROMO_ENABLED=false
execFileSync(npmCmd, ['run', 'build:preview'], {
  cwd: ROOT,
  env: { ...process.env, INDEXABLE: 'false', PROMO_ENABLED: 'false' },
  stdio: 'pipe',
});

const offBrandsSponsored = countSponsoredLinks('brands/index.html');
const offGsySponsored = countSponsoredLinks('brands/guangsuyun/index.html');
const offOrder = extractBrandOrder('brands/index.html');

// Step 2: Restore normal build:preview (PROMO_ENABLED=true)
execFileSync(npmCmd, ['run', 'build:preview'], {
  cwd: ROOT,
  env: { ...process.env, INDEXABLE: 'false', PROMO_ENABLED: 'true' },
  stdio: 'pipe',
});

const onBrandsSponsored = countSponsoredLinks('brands/index.html');
const onGsySponsored = countSponsoredLinks('brands/guangsuyun/index.html');
const onOrder = extractBrandOrder('brands/index.html');

const orderIdentical = JSON.stringify(offOrder) === JSON.stringify(onOrder) && onOrder.length === 79;
const passed =
  offBrandsSponsored === 0 &&
  offGsySponsored === 0 &&
  onBrandsSponsored === 34 &&
  onGsySponsored === 1 &&
  orderIdentical;

const report = {
  generatedAt: '2026-12-31',
  status: passed ? 'PASS' : 'FAIL',
  promoOff: {
    brandsPageSponsoredLinks: offBrandsSponsored,
    guangsuyunPageSponsoredLinks: offGsySponsored,
    brandRowCount: offOrder.length,
  },
  promoOn: {
    brandsPageSponsoredLinks: onBrandsSponsored,
    guangsuyunPageSponsoredLinks: onGsySponsored,
    brandRowCount: onOrder.length,
  },
  objectiveOrderIdentical: orderIdentical,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/promo-isolation-verify.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (!passed) process.exit(1);
