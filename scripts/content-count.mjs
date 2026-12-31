#!/usr/bin/env node
/**
 * 真实 HTML 汉字统计脚本（content:count）：
 * 直接从 docs/.vitepress/dist/**\/*.html 剔除导航、页脚、目录、表格、广告、代码、隐藏文字与重复段落后，
 * 统计每页去重有效 Unicode Han 字符，并硬校验 S++ 核心支柱 /guides/airport-lines/ >= 10,000 字！
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');

function walkHtml(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['assets', 'pagefind', 'images', 'icons'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, out);
    else if (ent.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function countEffectiveHan(html) {
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  let body = mainMatch ? mainMatch[1] : html;

  // Strip excluded structural tags
  for (const tag of ['script', 'style', 'noscript', 'template', 'nav', 'header', 'footer', 'aside', 'table', 'figure', 'pre', 'code', 'svg', 'form', 'button']) {
    body = body.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), ' ');
  }
  // Strip hidden / ad / toc / faq-section duplicate check
  body = body.replace(/<([a-z0-9]+)\b[^>]*(?:\bhidden\b|aria-hidden=["']true["']|data-ad=["']true["']|data-toc=["']true["'])[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const blocks = body
    .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .split(/\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  const seen = new Set();
  let totalHan = 0;
  let dedupHan = 0;
  let dupSkipped = 0;
  for (const blk of blocks) {
    const han = blk.match(/\p{Script=Han}/gu) || [];
    if (!han.length) continue;
    totalHan += han.length;
    const key = han.join('');
    if (seen.has(key)) {
      dupSkipped += 1;
      continue;
    }
    seen.add(key);
    dedupHan += han.length;
  }
  return { totalHan, dedupHan, dupSkipped };
}

const files = walkHtml(DIST_DIR).sort();
const rows = files.map((f) => {
  const rel = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const stats = countEffectiveHan(fs.readFileSync(f, 'utf8'));
  return { url, ...stats };
});

const pillar = rows.find((r) => r.url === '/guides/airport-lines/');
const pillarPass = Boolean(pillar && pillar.dedupHan >= 10000);

const report = {
  generatedAt: '2026-12-31',
  status: pillarPass ? 'PASS' : 'FAIL',
  totalPagesCounted: rows.length,
  pillarUrl: '/guides/airport-lines/',
  pillarDedupHan: pillar ? pillar.dedupHan : 0,
  pillarThreshold: 10000,
  pillarPassed: pillarPass,
  top15ByHan: [...rows].sort((a, b) => b.dedupHan - a.dedupHan).slice(0, 15),
  allPages: rows,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/content-count.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  status: report.status,
  totalPagesCounted: report.totalPagesCounted,
  pillarDedupHan: report.pillarDedupHan,
  pillarPassed: report.pillarPassed,
  top10: report.top15ByHan.slice(0, 10),
}, null, 2));
if (!pillarPass) process.exit(1);
