#!/usr/bin/env node
/**
 * 内容排版与质量审计（content:audit）：
 * - 0 未解析 `**` 字符
 * - 0 同页重复 `<h2>` 标题
 * - 0 紧贴中文标点的裸 URL
 * - 0 禁止话术（如首页第二篇摘要“年付通常更划算”未改）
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

const files = walkHtml(DIST_DIR).sort();
const issues = [];

for (const f of files) {
  const rel = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const html = fs.readFileSync(f, 'utf8');
  const mainMatch = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  const mainHtml = mainMatch ? mainMatch[1] : html;
  const visibleText = mainHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<pre[\s\S]*?<\/pre>/gi, ' ')
    .replace(/<code[\s\S]*?<\/code>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  if (/\*\*/.test(visibleText)) {
    issues.push({ url, type: 'UNPARSED_BOLD_ASTERISKS', detail: '可见正文中残留未解析的 ** 符号' });
  }
  if (/https?:\/\/[^\s<>"']+[。，、；：！？）】》]/.test(visibleText)) {
    issues.push({ url, type: 'BARE_URL_NEXT_TO_CJK_PUNCT', detail: '发现紧贴中文标点的裸 URL' });
  }

  // Check duplicate h2 text within main
  const h2s = [];
  const h2Re = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = h2Re.exec(mainHtml)) !== null) {
    const txt = m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (txt) h2s.push(txt);
  }
  const seenH2 = new Set();
  for (const h of h2s) {
    if (seenH2.has(h)) {
      issues.push({ url, type: 'DUPLICATE_H2', detail: `同页重复 <h2>: ${h}` });
    }
    seenH2.add(h);
  }

  // Homepage forbidden copy check
  if (url === '/' && visibleText.includes('年付通常更划算')) {
    issues.push({ url, type: 'FORBIDDEN_HOME_COPY', detail: '首页仍包含禁用笼统表述“年付通常更划算”' });
  }
}

const report = {
  generatedAt: '2026-12-31',
  status: issues.length === 0 ? 'PASS' : 'FAIL',
  pagesAudited: files.length,
  issueCount: issues.length,
  issues,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/content-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (issues.length > 0) process.exit(1);
