#!/usr/bin/env node
/**
 * 隐私与静态产物隔离安全审计（privacy:audit）：
 * 扫描 dist/、docs/、data/approved/，断言零原始第13区泄漏、零原始推广参数总表、零本机绝对路径、零源映射、零私有测试标记。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const SCAN_TARGETS = [
  path.resolve(ROOT, 'docs/.vitepress/dist'),
  path.resolve(ROOT, 'data/approved'),
  path.resolve(ROOT, 'docs/public'),
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

const FORBIDDEN_PATTERNS = [
  { id: 'LOCAL_ABS_PATH', rx: /\/Users\/[a-zA-Z0-9._-]+\/|C:\\Users\\/i },
  { id: 'RAW_SEC13_MARKER', rx: /上传原件完整备份|@@BEGIN PROMO_REFS|@@BEGIN KEYWORDS/ },
  { id: 'PRIVATE_TEST_TOKEN', rx: /PRIVATE_TEST_MARKER_DO_NOT_SHIP|私有测试哨兵标记ZXQ|__BENCH_SYNTHETIC__/ },
  { id: 'SUBSCRIPTION_CREDENTIAL', rx: /(?:ss|vmess|vless|trojan):\/\/[A-Za-z0-9+/=@:._-]{16,}/ },
  { id: 'RAW_REFERENCE_IMAGE', rx: /reference\/desktop\.png|reference\/mobile\.png/ },
];

const findings = [];
let filesScanned = 0;

for (const rootDir of SCAN_TARGETS) {
  const files = walkFiles(rootDir);
  for (const f of files) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    if (f.endsWith('.map')) {
      findings.push({ file: rel, id: 'SOURCEMAP_IN_PUBLIC', detail: '禁止在静态产物中发布 .map 源映射文件' });
      continue;
    }
    if (!/\.(html|js|mjs|css|json|xml|txt|svg|md)$/i.test(f)) continue;
    filesScanned += 1;
    const text = fs.readFileSync(f, 'utf8');
    for (const pat of FORBIDDEN_PATTERNS) {
      if (pat.rx.test(text)) {
        findings.push({ file: rel, id: pat.id, detail: `命中敏感隔离规则 ${pat.id}` });
      }
    }
  }
}

// Ensure no non-promotional brand (JC-035..JC-079) has promoEnabled=true or appears in promo-entries.json
const brands = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'data/approved/brands.json'), 'utf8'));
const nonPromoIds = new Set(brands.filter((b) => b.nonPromotional).map((b) => b.brandId));
for (const b of brands) {
  if (b.nonPromotional && (b.promoEligible || b.promoEnabled)) {
    findings.push({ file: 'data/approved/brands.json', id: 'NON_PROMO_BRAND_VIOLATION', detail: b.brandId });
  }
}
const promoEntriesPath = path.resolve(ROOT, 'data/approved/promo-entries.json');
if (fs.existsSync(promoEntriesPath)) {
  const promoEntries = JSON.parse(fs.readFileSync(promoEntriesPath, 'utf8'));
  for (const bid of Object.keys(promoEntries.entries || {})) {
    if (nonPromoIds.has(bid)) {
      findings.push({ file: 'data/approved/promo-entries.json', id: 'NON_PROMO_URL_LEAK', detail: bid });
    }
  }
}

// Scan repo source/docs/scripts/root markdown (excluding private/) for local absolute paths & sentinel tokens
for (const dirName of ['docs', 'scripts', 'src', 'tests', 'deploy']) {
  for (const f of walkFiles(path.resolve(ROOT, dirName))) {
    if (f.includes('/dist/') || f.includes('/cache/') || !/\.(md|ts|mts|vue|mjs|js|css|json|txt|htaccess)$/i.test(f)) continue;
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    if (rel === 'scripts/privacy-audit.mjs' || rel === 'scripts/data-validate.mjs') continue;
    const text = fs.readFileSync(f, 'utf8');
    if (/\/Users\/[a-zA-Z0-9._-]+\//.test(text)) {
      findings.push({ file: rel, id: 'REPO_LOCAL_ABS_PATH', detail: '源码或文档中存在本机绝对路径' });
    }
    if (rel !== 'tests/domain.test.ts' && rel !== 'scripts/test-e2e.mjs' && /PRIVATE_TEST_MARKER_DO_NOT_SHIP/.test(text)) {
      findings.push({ file: rel, id: 'SENTINEL_LEAK_IN_SOURCE', detail: '私有哨兵标记泄露至公开源码或文档' });
    }
  }
}
for (const ent of fs.readdirSync(ROOT, { withFileTypes: true })) {
  if (!ent.isFile() || !ent.name.endsWith('.md')) continue;
  const text = fs.readFileSync(path.join(ROOT, ent.name), 'utf8');
  if (/\/Users\/[a-zA-Z0-9._-]+\//.test(text)) {
    findings.push({ file: ent.name, id: 'REPO_LOCAL_ABS_PATH', detail: '根目录文档存在本机绝对路径' });
  }
  if (/PRIVATE_TEST_MARKER_DO_NOT_SHIP/.test(text)) {
    findings.push({ file: ent.name, id: 'SENTINEL_LEAK_IN_ROOT_DOC', detail: '根目录文档泄露私有哨兵标记' });
  }
}

const report = {
  generatedAt: '2026-12-31',
  status: findings.length === 0 ? 'PASS' : 'FAIL',
  filesScanned,
  findingCount: findings.length,
  findings,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/privacy-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (findings.length > 0) process.exit(1);
