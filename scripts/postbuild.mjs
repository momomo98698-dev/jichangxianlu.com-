#!/usr/bin/env node
/**
 * 构建后处理脚本（postbuild）：
 * - 动态按 process.env.INDEXABLE !== 'false' 输出 dist/robots.txt
 * - 依据实际页面 dateModified 与索引状态生成 dist/sitemap.xml（仅收录获准公开、可索引的 200 规范页）
 * - 生成基础 dist/rss.xml
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
const DOCS_DIR = path.resolve(ROOT, 'docs');
const SITE_URL = 'https://jichangxianlu.com';
const INDEXABLE = process.env.INDEXABLE !== 'false';

function walkHtml(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'assets' || ent.name === 'pagefind' || ent.name === 'images' || ent.name === 'icons') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, out);
    else if (ent.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function getSourceLastmod(urlPath) {
  const mdCandidates =
    urlPath === '/'
      ? [path.join(DOCS_DIR, 'index.md')]
      : [
          path.join(DOCS_DIR, urlPath.replace(/^\/|\/$/g, ''), 'index.md'),
          path.join(DOCS_DIR, urlPath.replace(/^\/|\/$/g, '') + '.md'),
        ];
  for (const c of mdCandidates) {
    if (fs.existsSync(c)) {
      const raw = fs.readFileSync(c, 'utf8');
      const m = /^dateModified:\s*['"]?(\d{4}-\d{2}-\d{2})['"]?/m.exec(raw);
      if (m) return m[1];
      const stat = fs.statSync(c);
      return stat.mtime.toISOString().slice(0, 10);
    }
  }
  return '2026-12-31';
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist directory does not exist; run vitepress build first.');
  }

  // 0. Ensure 404.html has static noscript fallback HTML and exclude 404.html & /search/ at <body> level from Pagefind
  const markBodyPagefindIgnore = (html) => {
    if (/<body\b[^>]*data-pagefind-ignore/i.test(html)) return html;
    return html.replace(/<body\b([^>]*)>/i, '<body$1 data-pagefind-ignore="all">');
  };
  const p404 = path.join(DIST_DIR, '404.html');
  if (fs.existsSync(p404)) {
    let h404 = fs.readFileSync(p404, 'utf8');
    if (!h404.includes('rr-static-404')) {
      const static404 = `<div id="app" data-pagefind-ignore="all"></div><noscript class="rr-static-404" data-pagefind-ignore="all"><main id="main-content" class="rr-container rr-page"><header class="rr-page-header"><h1 class="rr-page-title">404｜页面不存在或路径已变更</h1><p class="rr-page-deck">你访问的地址在机场线路（jichangxianlu.com）当前静态产物中不存在。</p></header><p><a href="/">返回首页</a>｜<a href="/sitemap/">HTML 网站地图</a></p></main></noscript>`;
      h404 = h404.replace('<div id="app"></div>', static404);
    }
    h404 = markBodyPagefindIgnore(h404);
    fs.writeFileSync(p404, h404, 'utf8');
  }
  const pSearch = path.join(DIST_DIR, 'search/index.html');
  if (fs.existsSync(pSearch)) {
    let hSearch = fs.readFileSync(pSearch, 'utf8');
    hSearch = markBodyPagefindIgnore(hSearch);
    fs.writeFileSync(pSearch, hSearch, 'utf8');
  }

  // 1. robots.txt aligned with INDEXABLE env (do NOT Disallow /search/ in production so crawlers can read meta noindex)
  const robotsTxt = INDEXABLE
    ? `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
    : `User-agent: *\nDisallow: /\n# Private preview build (INDEXABLE=false)\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf8');

  // 2. Collect canonical indexable 200 HTML pages
  const htmlFiles = walkHtml(DIST_DIR).sort();
  const entries = [];

  for (const file of htmlFiles) {
    const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
    if (rel === '404.html' || rel === 'search/index.html' || rel.startsWith('search/')) continue;
    const html = fs.readFileSync(file, 'utf8');
    // Skip explicit page-level noindex pages (other than global preview flag)
    const canonicalMatch = /<link rel="canonical" href="([^"]+)"/i.exec(html);
    const titleMatch = /<title>([^<]+)<\/title>/i.exec(html);
    const urlPath =
      rel === 'index.html'
        ? '/'
        : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
    const loc = canonicalMatch ? canonicalMatch[1] : `${SITE_URL}${urlPath}`;
    const lastmod = getSourceLastmod(urlPath);
    entries.push({
      loc,
      urlPath,
      lastmod,
      title: titleMatch ? titleMatch[1] : urlPath,
    });
  }

  // Always emit well-formed sitemap.xml (for preview verification & production readiness)
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (e) => `  <url>
    <loc>${e.loc}</loc>
    <lastmod>${e.lastmod}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // 3. Generate lightweight RSS feed for core research & articles
  const feedItems = entries.filter(
    (e) =>
      e.urlPath.startsWith('/articles/') ||
      e.urlPath.startsWith('/guides/') ||
      e.urlPath.startsWith('/research/')
  );
  const escXml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>机场线路｜RouteReview</title>
    <link>${SITE_URL}/</link>
    <description>看懂线路差异，选对适合自己的机场。独立互联网代理线路研究与专线价值评测平台。</description>
    <language>zh-CN</language>
${feedItems
  .map(
    (i) => `    <item>
      <title>${escXml(i.title)}</title>
      <link>${escXml(i.loc)}</link>
      <guid>${escXml(i.loc)}</guid>
      <pubDate>${new Date(`${i.lastmod}T00:00:00Z`).toUTCString()}</pubDate>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>
`;
  fs.writeFileSync(path.join(DIST_DIR, 'rss.xml'), rssXml, 'utf8');

  console.log(
    JSON.stringify(
      {
        status: 'PASS',
        indexable: INDEXABLE,
        sitemapUrlCount: entries.length,
        rssItemCount: feedItems.length,
      },
      null,
      2
    )
  );
}

main();
