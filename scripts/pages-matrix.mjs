#!/usr/bin/env node
/**
 * 页面矩阵盘点（pages:matrix）与升级规划（pages:upgrade-plan）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const docsDir = path.resolve(ROOT, 'docs');

function walkMd(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === '.vitepress' || ent.name === 'public') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkMd(full, out);
    else if (ent.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function parseFrontmatter(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(raw);
  if (!m) return {};
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([a-zA-Z0-9_]+):\s*(.*)$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].replace(/^['"]|['"]$/g, '').trim();
  }
  return fm;
}

const files = walkMd(docsDir).sort();
const matrix = files.map((f) => {
  const rel = path.relative(docsDir, f).replace(/\\/g, '/');
  const url = rel === 'index.md' ? '/' : rel === '404.md' ? '/404.html' : '/' + rel.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '/');
  const raw = fs.readFileSync(f, 'utf8');
  const fm = parseFrontmatter(raw);
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
  const hanCount = (body.match(/\p{Script=Han}/gu) || []).length;
  return {
    url,
    file: `docs/${rel}`,
    title: fm.title || '',
    category: fm.category || '',
    grade: fm.grade || 'standard',
    dateModified: fm.dateModified || '',
    noindex: fm.noindex === 'true' || rel === '404.md',
    rawHanApprox: hanCount,
  };
});

fs.writeFileSync(path.resolve(ROOT, 'private/reports/pages-matrix.json'), JSON.stringify({ generatedAt: '2026-12-31', totalPages: matrix.length, pages: matrix }, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ status: 'PASS', totalPages: matrix.length }, null, 2));
