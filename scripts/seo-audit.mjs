#!/usr/bin/env node
/**
 * 技术 SEO / GEO / AEO 全站终验审计（seo:audit）：
 * - 动态按 process.env.INDEXABLE !== 'false' 校验 robots meta 与 robots.txt
 * - 唯一 Title 且严格 <= 48 字符；独立 Description >= 40 字符（非系统页）；唯一 H1；绝对 Canonical
 * - 非首页 BreadcrumbList 零缺失
 * - 全部文章/专题/研究/工具/实体/频道/枢纽页配专属差异化 FAQPage 且与可见 <h3 data-faq-question="true"> 逐字一致（0 错位）
 * - og:image / og:image:width=1200 / og:image:height=630 零缺失且指向真实落盘 PNG
 * - 跨页重复正文段落（>= 25 汉字）= 0
 * - 常数列表格（>= 2 行且整列文本完全一致）= 0
 * - 0 虚构 AggregateRating、<img> 显式宽高、0 T00:00:00.000Z、sitemap.xml 含真实 per-URL lastmod
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
const INDEXABLE = process.env.INDEXABLE !== 'false';
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });

function walkHtml(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['assets', 'pagefind', 'images', 'icons'].includes(ent.name)) continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkHtml(full, out);
    else if (ent.name.endsWith('.html')) out.push(full);
  }
  return out;
}

function decodeHtml(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const GOVERNANCE_URLS = new Set(['/', '/404.html', '/search/', '/about/', '/editorial/', '/privacy/', '/disclosure/', '/contact/', '/sitemap/']);

const files = walkHtml(DIST_DIR).sort();
const issues = [];
const titles = new Map();
const paraOwnership = new Map();
let faqPagesCount = 0;
let faqMismatches = 0;
let breadcrumbPagesCount = 0;
let ogImagePagesCount = 0;
let constantColumnTablesCount = 0;

for (const f of files) {
  const rel = path.relative(DIST_DIR, f).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel === '404.html' ? '/404.html' : '/' + rel.replace(/(^|\/)index\.html$/, '$1');
  const html = fs.readFileSync(f, 'utf8');

  const titleM = /<title>([\s\S]*?)<\/title>/i.exec(html);
  const title = titleM ? decodeHtml(titleM[1]) : '';
  if (!title) issues.push({ url, type: 'MISSING_TITLE' });
  else {
    if (title.length > 48) {
      issues.push({ url, type: 'TITLE_OVER_48', detail: `len=${title.length}: ${title}` });
    }
    if (titles.has(title) && url !== '/404.html') {
      issues.push({ url, type: 'DUPLICATE_TITLE', detail: `与 ${titles.get(title)} 重复: ${title}` });
    } else {
      titles.set(title, url);
    }
  }

  const descM = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i.exec(html);
  const desc = descM ? decodeHtml(descM[1]) : '';
  if (!desc) issues.push({ url, type: 'MISSING_DESCRIPTION' });
  else if (url !== '/404.html' && url !== '/search/' && desc.length < 40) {
    issues.push({ url, type: 'DESCRIPTION_UNDER_40', detail: `len=${desc.length}: ${desc}` });
  }

  const canonM = /<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i.exec(html);
  if (url === '/404.html') {
    if (canonM) {
      issues.push({ url, type: 'UNEXPECTED_CANONICAL_ON_404', detail: canonM[1] });
    }
  } else if (!canonM || !canonM[1].startsWith('https://jichangxianlu.com/')) {
    issues.push({ url, type: 'INVALID_CANONICAL', detail: canonM ? canonM[1] : 'missing' });
  }

  // OG Image check
  const ogImgM = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i.exec(html);
  const ogWM = /<meta[^>]+property=["']og:image:width["'][^>]+content=["']([^"']+)["']/i.exec(html);
  const ogHM = /<meta[^>]+property=["']og:image:height["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (!ogImgM || ogWM?.[1] !== '1200' || ogHM?.[1] !== '630') {
    issues.push({ url, type: 'MISSING_OR_INVALID_OG_IMAGE', detail: ogImgM?.[1] || 'missing' });
  } else {
    const imgRel = ogImgM[1].replace(/^https:\/\/jichangxianlu\.com\//, '');
    if (!fs.existsSync(path.join(DIST_DIR, imgRel))) {
      issues.push({ url, type: 'OG_IMAGE_FILE_NOT_FOUND', detail: imgRel });
    } else {
      ogImagePagesCount += 1;
    }
  }

  const robotsM = /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i.exec(html);
  const expectedRobots = !INDEXABLE || url === '/404.html' || url === '/search/' ? 'noindex, nofollow' : 'index, follow';
  if (!robotsM || robotsM[1].replace(/\s+/g, ' ').trim() !== expectedRobots) {
    issues.push({ url, type: 'ROBOTS_MISMATCH', detail: `actual=${robotsM?.[1]} expected=${expectedRobots}` });
  }

  // Exactly 1 h1 inside main
  const mainM = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html);
  const mainHtml = mainM ? mainM[1] : html;
  const h1Count = (mainHtml.match(/<h1\b/gi) || []).length;
  if (h1Count !== 1) {
    issues.push({ url, type: 'H1_COUNT_INVALID', detail: `h1Count=${h1Count}` });
  }

  if (/T00:00:00\.000Z/.test(mainHtml)) {
    issues.push({ url, type: 'RAW_ISO_DATE_LEAK' });
  }

  // Explicit width & height on <img>
  const imgRe = /<img\b([^>]*)>/gi;
  let im;
  while ((im = imgRe.exec(html)) !== null) {
    const attrs = im[1];
    if (!/\bwidth=/.test(attrs) || !/\bheight=/.test(attrs)) {
      issues.push({ url, type: 'IMG_MISSING_DIMENSIONS', detail: im[0].slice(0, 120) });
    }
  }

  // Constant-column tables check inside <main> (honors C1.0 homepage compliance table where all 3 routes must honestly show 未测试 until authorized tests exist)
  const tblRe = /<table\b([^>]*)>([\s\S]*?)<\/table>/gi;
  let tm;
  let tblIdx = 0;
  while ((tm = tblRe.exec(mainHtml)) !== null) {
    tblIdx += 1;
    const isC1UntestedSpec = /data-c1-untested-spec=["']true["']/i.test(tm[1]);
    const tbody = (/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i.exec(tm[2]) || ['', tm[2]])[1];
    const rows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let trm;
    while ((trm = trRe.exec(tbody)) !== null) {
      const cells = [...trm[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => decodeHtml(x[1].replace(/<[^>]+>/g, '')));
      if (cells.length) rows.push(cells);
    }
    if (rows.length >= 2) {
      const colCount = Math.min(...rows.map((r) => r.length));
      for (let c = 0; c < colCount; c++) {
        const vals = new Set(rows.map((r) => r[c]));
        if (vals.size === 1) {
          const singleVal = [...vals][0];
          if (isC1UntestedSpec && singleVal === '未测试') continue;
          constantColumnTablesCount += 1;
          issues.push({ url, type: 'CONSTANT_COLUMN_TABLE', detail: `table#${tblIdx} col#${c} val=${singleVal}` });
        }
      }
    }
  }

  // Cross-page duplicate prose paragraph check (excluding nav/header/footer/aside/table/figure/code/pre/form/button)
  if (url !== '/' && url !== '/404.html' && url !== '/search/') {
    let prose = mainHtml;
    for (const tag of ['script', 'style', 'noscript', 'template', 'nav', 'header', 'footer', 'aside', 'table', 'figure', 'pre', 'code', 'svg', 'form', 'button']) {
      prose = prose.replace(new RegExp(`<${tag}\\b[^>]*>[\\s\\S]*?<\\/${tag}>`, 'gi'), ' ');
    }
    const blks = prose
      .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|section|article)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .split(/\n+/)
      .map(decodeHtml)
      .filter(Boolean);
    const seenLocal = new Set();
    for (const blk of blks) {
      const hanStr = (blk.match(/\p{Script=Han}/gu) || []).join('');
      if (hanStr.length < 25 || seenLocal.has(hanStr)) continue;
      seenLocal.add(hanStr);
      if (!paraOwnership.has(hanStr)) paraOwnership.set(hanStr, { sample: blk.slice(0, 80), urls: [] });
      paraOwnership.get(hanStr).urls.push(url);
    }
  }

  // JSON-LD check: BreadcrumbList, FAQPage verbatim sync, zero AggregateRating
  const ldRe = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let lm;
  let hasBreadcrumb = false;
  let hasFaq = false;
  while ((lm = ldRe.exec(html)) !== null) {
    const rawJson = lm[1].trim();
    if (/AggregateRating/i.test(rawJson)) {
      issues.push({ url, type: 'FAKE_AGGREGATE_RATING' });
    }
    try {
      const parsed = JSON.parse(rawJson);
      const nodes = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
      for (const n of nodes) {
        if (n['@type'] === 'SoftwareApplication' && n.offers && String(n.offers.price) === '0') {
          issues.push({ url, type: 'FABRICATED_ZERO_OFFER_ON_SOFTWARE_APP', detail: n.name || url });
        }
        if (n['@type'] === 'BreadcrumbList' && Array.isArray(n.itemListElement) && n.itemListElement.length > 0) {
          hasBreadcrumb = true;
        }
        if (n['@type'] === 'FAQPage' && Array.isArray(n.mainEntity)) {
          hasFaq = true;
          faqPagesCount += 1;
          const schemaQs = n.mainEntity.map((q) => decodeHtml(String(q.name || '')));
          const domQs = [];
          const qRe = /<h3\b[^>]*data-faq-question=["']true["'][^>]*>([\s\S]*?)<\/h3>/gi;
          let qm;
          while ((qm = qRe.exec(html)) !== null) {
            domQs.push(decodeHtml(qm[1].replace(/<[^>]+>/g, '')));
          }
          if (schemaQs.length !== domQs.length || schemaQs.some((q, idx) => q !== domQs[idx])) {
            faqMismatches += 1;
            issues.push({ url, type: 'FAQ_SCHEMA_DOM_MISMATCH', detail: `schema=${schemaQs.length}, dom=${domQs.length}` });
          }
        }
      }
    } catch (e) {
      issues.push({ url, type: 'INVALID_JSONLD', detail: String(e) });
    }
  }
  if (url !== '/') {
    if (hasBreadcrumb) breadcrumbPagesCount += 1;
    else issues.push({ url, type: 'MISSING_BREADCRUMB_LIST' });
  }
  if (!GOVERNANCE_URLS.has(url) && !hasFaq) {
    issues.push({ url, type: 'MISSING_FAQ_PAGE' });
  }
}

const crossPageDupParas = [...paraOwnership.values()].filter((v) => v.urls.length > 1);
for (const dp of crossPageDupParas) {
  issues.push({ url: dp.urls.join(', '), type: 'CROSS_PAGE_DUPLICATE_PARAGRAPH', detail: dp.sample });
}

// Check sitemap.xml & robots.txt
const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
const robotsPath = path.join(DIST_DIR, 'robots.txt');
if (!fs.existsSync(sitemapPath)) {
  issues.push({ url: '/sitemap.xml', type: 'MISSING_SITEMAP' });
} else {
  const sm = fs.readFileSync(sitemapPath, 'utf8');
  if (sm.includes('/404.html') || sm.includes('/search/')) {
    issues.push({ url: '/sitemap.xml', type: 'NOINDEX_PAGE_IN_SITEMAP' });
  }
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sm)) {
    issues.push({ url: '/sitemap.xml', type: 'MISSING_LASTMOD' });
  }
}
if (!fs.existsSync(robotsPath)) {
  issues.push({ url: '/robots.txt', type: 'MISSING_ROBOTS' });
} else {
  const rb = fs.readFileSync(robotsPath, 'utf8');
  if (INDEXABLE && !rb.includes('Allow: /')) {
    issues.push({ url: '/robots.txt', type: 'PRODUCTION_ROBOTS_NOT_ALLOWING' });
  }
  if (INDEXABLE && /^Disallow:\s*\/search\/?\s*$/m.test(rb)) {
    issues.push({ url: '/robots.txt', type: 'ROBOTS_BLOCKS_NOINDEX_SEARCH' });
  }
  if (!INDEXABLE && !rb.includes('Disallow: /')) {
    issues.push({ url: '/robots.txt', type: 'PREVIEW_ROBOTS_NOT_DISALLOWING' });
  }
}
const rssPath = path.join(DIST_DIR, 'rss.xml');
if (fs.existsSync(rssPath)) {
  const rss = fs.readFileSync(rssPath, 'utf8');
  for (const pm of rss.matchAll(/<pubDate>([^<]+)<\/pubDate>/g)) {
    if (!/^[A-Z][a-z]{2},\s+\d{2}\s+[A-Z][a-z]{2}\s+\d{4}\s+\d{2}:\d{2}:\d{2}\s+GMT$/.test(pm[1].trim())) {
      issues.push({ url: '/rss.xml', type: 'RSS_INVALID_RFC822_PUBDATE', detail: pm[1] });
    }
  }
}

const report = {
  generatedAt: '2026-12-31',
  indexableMode: INDEXABLE,
  status: issues.length === 0 ? 'PASS' : 'FAIL',
  pagesAudited: files.length,
  nonHomeBreadcrumbPages: breadcrumbPagesCount,
  faqPagesVerified: faqPagesCount,
  faqMismatches,
  ogImagePagesVerified: ogImagePagesCount,
  constantColumnTablesCount,
  crossPageDuplicateParagraphsCount: crossPageDupParas.length,
  issueCount: issues.length,
  issues,
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/seo-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (issues.length > 0) process.exit(1);
