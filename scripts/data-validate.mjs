#!/usr/bin/env node
/**
 * 数据校验脚本（data:validate）：核对所有基线数量、14条双值冲突、9条特殊规则与推广隔离。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const readJson = (rel) => JSON.parse(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'));

const brands = readJson('data/approved/brands.json');
const plans = readJson('data/approved/plans.json');
const offers = readJson('data/approved/offers.json');
const issues = readJson('data/approved/issues.json');
const clients = readJson('data/approved/clients.json');
const freeResources = readJson('data/approved/free-resources.json');
const softwareTutorials = readJson('data/approved/software-tutorials.json');
const aiTools = readJson('data/approved/ai-tools.json');
const topics = readJson('data/approved/topics.json');
const kw = readJson('private/keywords/brand-db-keywords.json');
const promoAudit = readJson('private/evidence/promo-refs-audit.json');
const inv = readJson('private/evidence/source-inventory.json');

const EXPECTED_DUAL_VALUE_IDS = [
  'JC-007-P02', 'JC-007-P03', 'JC-007-P04', 'JC-007-P05', 'JC-007-P07',
  'JC-008-P03', 'JC-008-P04', 'JC-022-P09', 'JC-022-P10', 'JC-023-P04',
  'JC-025-P01', 'JC-030-P02', 'JC-030-P04', 'JC-030-P11',
];

const checks = [];
const assertCheck = (id, pass, detail) => {
  checks.push({ id, status: pass ? 'PASS' : 'FAIL', detail });
};

assertCheck('V01-brands-total', brands.length === 79, `brands=${brands.length} (expected 79)`);
assertCheck('V02-brands-promo-split', brands.filter((b) => b.promoEligible).length === 34 && brands.filter((b) => b.nonPromotional).length === 45, `promoEligible=${brands.filter((b) => b.promoEligible).length}, nonPromo=${brands.filter((b) => b.nonPromotional).length}`);
assertCheck('V03-plans-total', plans.length === 560, `plans=${plans.length} (expected 560)`);
assertCheck('V04-plans-priced', plans.filter((p) => p.offerCount > 0).length === 544, `pricedPlans=${plans.filter((p) => p.offerCount > 0).length} (expected 544)`);
assertCheck('V05-offers-total', offers.length === 716, `offers=${offers.length} (expected 716)`);
assertCheck('V06-keywords-total', kw.length === 6836, `keywords=${kw.length} (expected 6836)`);
assertCheck('V07-internal-qa', inv.brandDbInternalQaCount === 876, `internalQa=${inv.brandDbInternalQaCount} (expected 876)`);
assertCheck('V08-issues-total', issues.length === 23, `issues=${issues.length} (expected 23)`);

const planById = new Map(plans.map((p) => [p.planRowId, p]));
const offerPlanIds = new Set(offers.map((o) => o.planRowId));
const dualMissing = EXPECTED_DUAL_VALUE_IDS.filter((id) => {
  const p = planById.get(id);
  return !p || p.offerCount !== 0 || offerPlanIds.has(id);
});
assertCheck('V09-dual-value-isolated', dualMissing.length === 0, dualMissing.length === 0 ? '全部14条双值冲突已隔离且未拆价' : `未隔离: ${dualMissing.join(',')}`);

// Supplement JC-017-P07 and Free Eligibility JC-015-P07 must have 0 offers
assertCheck('V10-supplement-and-free', planById.get('JC-017-P07')?.offerCount === 0 && planById.get('JC-015-P07')?.offerCount === 0, 'JC-017-P07(补差) 与 JC-015-P07(免费资格) 均不拆入独立报价');

// Special issue subjects present
const issueSubjects = new Set(issues.map((i) => i.subject));
const requiredSubjects = ['JC-014', 'JC-013-P06', 'JC-017-P07', 'JC-015-P07', 'JC-034', 'JC-054', 'JC-055'];
const missingSubjects = requiredSubjects.filter((s) => !issueSubjects.has(s));
assertCheck('V11-special-rules-logged', missingSubjects.length === 0, missingSubjects.length === 0 ? '全部7项特殊规则完整登记' : `缺失: ${missingSubjects.join(',')}`);

// JC-034 has 18 historical rows
const jc034Plans = plans.filter((p) => p.brandId === 'JC-034');
assertCheck('V12-jc034-18-rows', jc034Plans.length === 18, `JC-034 rows=${jc034Plans.length} (expected 18)`);

// Promo refs all matched and promo-entries.json strictly limited to 34 promoEligible brands (0 non-promotional brands!)
const promoEntriesFile = readJson('data/approved/promo-entries.json');
const nonPromoIds = new Set(brands.filter((b) => b.nonPromotional).map((b) => b.brandId));
const leakedNonPromo = Object.keys(promoEntriesFile.entries || {}).filter((id) => nonPromoIds.has(id));
assertCheck('V13-promo-refs-hashes', promoAudit.totalPromoRefs === 34 && promoAudit.allHashesMatched && promoEntriesFile.count === 34 && leakedNonPromo.length === 0, `promoRefs=${promoAudit.totalPromoRefs}, matched=${promoAudit.allHashesMatched}, entries=${promoEntriesFile.count}, nonPromoLeaks=${leakedNonPromo.length}`);
const approvedRawText = fs.readdirSync(path.resolve(ROOT, 'data/approved')).map((f) => fs.readFileSync(path.resolve(ROOT, 'data/approved', f), 'utf8')).join('\n');
assertCheck('V14-no-local-abs-path', !/\/Users\/|C:\\Users\\/i.test(approvedRawText), '公开批准数据中零本机绝对路径');
assertCheck('V15-test-status-honest', brands.every((b) => b.testStatus === 'not_tested'), '全部79家品牌未编造独立实测结论');
assertCheck('V16-kbs-loaded', clients.length === 28 && freeResources.length === 48 && softwareTutorials.length === 50 && aiTools.length === 45 && topics.length === 24, `clients=${clients.length}, free=${freeResources.length}, sw=${softwareTutorials.length}, ai=${aiTools.length}, topics=${topics.length}`);
assertCheck('V17-c1-assets-sha256', inv.c1AssetsVerified && inv.c1AssetsCount === 19, `c1Assets=${inv.c1AssetsCount}, verified=${inv.c1AssetsVerified}`);

const failed = checks.filter((c) => c.status !== 'PASS');
const report = {
  generatedAt: '2026-12-31',
  overallStatus: failed.length === 0 ? 'PASS' : 'FAIL',
  passed: checks.length - failed.length,
  failed: failed.length,
  checks,
};
fs.writeFileSync(path.resolve(ROOT, 'private/reports/data-validate.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (failed.length > 0) process.exit(1);
