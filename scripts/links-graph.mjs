#!/usr/bin/env node
/**
 * 真实 HTML 内链图谱提取（links:graph）：
 * 仅从构建产物 docs/.vitepress/dist/**\/*.html 提取真实 <a href="..."> 链接。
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
const existingPaths = new Set();
const htmlByUrl = new Map();

for (const f of files) {
  const rel = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  existingPaths.add(url);
  htmlByUrl.set(url, fs.readFileSync(f, 'utf8'));
}

const edges = [];
const inDegree = {};
const outDegree = {};
for (const u of existingPaths) {
  inDegree[u] = 0;
  outDegree[u] = 0;
}

const broken = [];
const externalLinks = [];

for (const [srcUrl, html] of htmlByUrl.entries()) {
  const aRe = /<a\b([^>]*)>/gi;
  let m;
  while ((m = aRe.exec(html)) !== null) {
    const attrs = m[1];
    const hrefMatch = /\bhref=["']([^"']+)["']/i.exec(attrs);
    if (!hrefMatch) continue;
    const rawHref = hrefMatch[1].trim();
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('javascript:')) continue;

    if (/^https?:\/\//i.test(rawHref)) {
      if (!rawHref.startsWith('https://jichangxianlu.com')) {
        const relMatch = /\brel=["']([^"']*)["']/i.exec(attrs);
        externalLinks.push({ from: srcUrl, href: rawHref, rel: relMatch ? relMatch[1] : '' });
      }
      continue;
    }

    // Internal link normalization
    const [pathOnly, hash] = rawHref.split('#');
    const cleanPath = pathOnly.split('?')[0];
    if (!cleanPath || cleanPath === '/sitemap.xml' || cleanPath === '/rss.xml' || cleanPath.startsWith('/images/') || cleanPath.startsWith('/icons/')) continue;
    const normalized = cleanPath.endsWith('/') || cleanPath.endsWith('.html') ? cleanPath : cleanPath + '/';

    if (!existingPaths.has(normalized)) {
      broken.push({ from: srcUrl, href: rawHref, resolved: normalized });
      continue;
    }

    // Check anchor target if hash present
    if (hash) {
      const targetHtml = htmlByUrl.get(normalized) || '';
      const idRx = new RegExp(`\\bid=["']${hash.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i');
      if (!idRx.test(targetHtml)) {
        broken.push({ from: srcUrl, href: rawHref, resolved: `${normalized}#${hash}`, reason: 'MISSING_ANCHOR_ID' });
      }
    }

    if (srcUrl !== normalized) {
      edges.push({ from: srcUrl, to: normalized });
      outDegree[srcUrl] = (outDegree[srcUrl] || 0) + 1;
      inDegree[normalized] = (inDegree[normalized] || 0) + 1;
    }
  }
}

const orphans = [...existingPaths].filter((u) => u !== '/' && u !== '/404.html' && (inDegree[u] || 0) === 0);

const graph = {
  generatedAt: '2026-12-31',
  totalPages: existingPaths.size,
  totalInternalEdges: edges.length,
  externalLinkCount: externalLinks.length,
  brokenCount: broken.length,
  orphanCount: orphans.length,
  broken,
  orphans,
  inDegree,
  outDegree,
  externalMissingNoopener: externalLinks.filter((e) => !e.rel.includes('noopener') || !e.rel.includes('noreferrer')),
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/links-graph.json'), JSON.stringify(graph, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({
  status: broken.length === 0 && orphans.length === 0 && graph.externalMissingNoopener.length === 0 ? 'PASS' : 'FAIL',
  totalPages: graph.totalPages,
  totalInternalEdges: graph.totalInternalEdges,
  brokenCount: graph.brokenCount,
  orphanCount: graph.orphanCount,
  externalMissingNoopenerCount: graph.externalMissingNoopener.length,
}, null, 2));
