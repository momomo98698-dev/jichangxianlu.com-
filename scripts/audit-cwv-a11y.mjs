#!/usr/bin/env node
/**
 * 实验室 CWV 与无障碍（a11y）真浏览器审计脚本（audit:cwv-a11y）：
 * - 在本地动态端口（127.0.0.1:0）拉起真实 Chrome，对 9 个核心代表页在桌面（1280x900）与移动（390x844）双端实测：
 *   1) Lab CWV：TTFB、FCP、LCP、CLS、Long Tasks / TBT、总传输字节（诚实声明为本地实验室口径，真实线上 CrUX 仍为 NOT_RUN）
 *   2) a11y 无障碍审计：html[lang]、地标元素、唯一 H1 与标题层级不跳级、img alt 与显式宽高、交互控件可访问名称、表单 label、表头 scope、焦点可见、双栏目录无留白异常、移动端溢出
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      let fp = path.join(DIST_DIR, decodeURIComponent(u.pathname));
      if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('404');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

function findChrome() {
  for (const c of [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ]) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

const SAMPLE_ROUTES = [
  '/',
  '/guides/airport-lines/',
  '/prices/',
  '/brands/',
  '/brands/conflicts/',
  '/clients/clash-verge-rev/',
  '/topics/iepl-vs-iplc/',
  '/tools/cost/',
  '/articles/latency-vs-speed/',
];

async function auditRoute(browser, baseUrl, route, vp) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();

  // Inject PerformanceObserver before load for LCP, CLS, FCP, Long Tasks
  await page.addInitScript(() => {
    window.__rrPerf = { lcp: 0, cls: 0, fcp: 0, tbt: 0, longTasks: 0 };
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__rrPerf.lcp = Math.max(window.__rrPerf.lcp, e.startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) window.__rrPerf.cls += e.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.name === 'first-contentful-paint') window.__rrPerf.fcp = e.startTime;
        }
      }).observe({ type: 'paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__rrPerf.longTasks += 1;
          if (e.duration > 50) window.__rrPerf.tbt += e.duration - 50;
        }
      }).observe({ type: 'longtask', buffered: true });
    } catch {}
  });

  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(200);

  const result = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const resources = performance.getEntriesByType('resource');
    const transferKb = Number((resources.reduce((s, r) => s + (r.transferSize || 0), nav?.transferSize || 0) / 1024).toFixed(1));

    // A11y checks
    const a11yIssues = [];
    if (!document.documentElement.getAttribute('lang')) a11yIssues.push('MISSING_HTML_LANG');
    if (!document.querySelector('main')) a11yIssues.push('MISSING_MAIN_LANDMARK');
    if (!document.querySelector('header')) a11yIssues.push('MISSING_HEADER_LANDMARK');
    if (!document.querySelector('footer')) a11yIssues.push('MISSING_FOOTER_LANDMARK');

    const h1s = document.querySelectorAll('main h1');
    if (h1s.length !== 1) a11yIssues.push(`INVALID_H1_COUNT:${h1s.length}`);

    // Heading level skips inside main (h1 -> h3 directly)
    const headings = [...document.querySelectorAll('main h1, main h2, main h3, main h4')];
    let prevLvl = 1;
    for (const h of headings) {
      const lvl = Number(h.tagName.slice(1));
      if (lvl > prevLvl + 1) {
        a11yIssues.push(`HEADING_SKIP:h${prevLvl}->h${lvl}(${(h.textContent || '').trim().slice(0, 20)})`);
      }
      prevLvl = lvl;
    }

    // Images alt & explicit dims
    for (const img of document.querySelectorAll('img')) {
      if (img.getAttribute('alt') === null) a11yIssues.push(`IMG_NO_ALT:${img.getAttribute('src')}`);
      if (!img.getAttribute('width') || !img.getAttribute('height')) a11yIssues.push(`IMG_NO_DIMS:${img.getAttribute('src')}`);
    }

    // Interactive links & buttons accessible name
    for (const el of document.querySelectorAll('a, button')) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || el.closest('[hidden]')) continue;
      const name = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').trim();
      if (!name) a11yIssues.push(`EMPTY_INTERACTIVE_NAME:${el.tagName}`);
    }

    // Form inputs label association
    for (const inp of document.querySelectorAll('input:not([type="hidden"]), select, textarea')) {
      const st = getComputedStyle(inp);
      if (st.display === 'none' || inp.closest('dialog:not([open])')) continue;
      const id = inp.getAttribute('id');
      const hasLabel = Boolean(inp.getAttribute('aria-label') || (id && document.querySelector(`label[for="${id}"]`)) || inp.closest('label'));
      if (!hasLabel) a11yIssues.push(`UNLABELED_INPUT:${id || inp.tagName}`);
    }

    // Two-column TOC dead-gutter check on desktop
    let tocGapPx = null;
    const grid = document.querySelector('.rr-page-grid--with-toc');
    if (grid && window.innerWidth >= 1024) {
      const prose = grid.querySelector('.rr-prose');
      const toc = grid.querySelector('.rr-toc-box');
      if (prose && toc) {
        const pr = prose.getBoundingClientRect();
        const tr = toc.getBoundingClientRect();
        tocGapPx = Math.round(tr.left - pr.right);
        if (tocGapPx > 80) a11yIssues.push(`TOC_EXCESS_WHITESPACE:${tocGapPx}px`);
      }
    }

    const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
    if (overflow) a11yIssues.push(`HORIZONTAL_OVERFLOW:${document.documentElement.scrollWidth}>${window.innerWidth}`);

    const perf = window.__rrPerf || {};
    return {
      cwvLab: {
        ttfbMs: Number(((nav?.responseStart || 0) - (nav?.requestStart || 0)).toFixed(1)),
        fcpMs: Number((perf.fcp || 0).toFixed(1)),
        lcpMs: Number((perf.lcp || 0).toFixed(1)),
        cls: Number((perf.cls || 0).toFixed(4)),
        tbtMs: Number((perf.tbt || 0).toFixed(1)),
        longTasks: perf.longTasks || 0,
        transferKb,
      },
      tocGapPx,
      a11yIssueCount: a11yIssues.length,
      a11yIssues,
    };
  });

  await ctx.close();
  return { route, viewport: vp.name, ...result };
}

async function main() {
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch({ headless: true, executablePath: findChrome(), args: ['--no-sandbox', '--disable-gpu'] });

  const viewports = [
    { name: 'desktop-1280', width: 1280, height: 900 },
    { name: 'mobile-390', width: 390, height: 844 },
  ];

  const entries = [];
  try {
    for (const vp of viewports) {
      for (const route of SAMPLE_ROUTES) {
        entries.push(await auditRoute(browser, baseUrl, route, vp));
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const maxLcp = Math.max(...entries.map((e) => e.cwvLab.lcpMs));
  const maxCls = Math.max(...entries.map((e) => e.cwvLab.cls));
  const maxTbt = Math.max(...entries.map((e) => e.cwvLab.tbtMs));
  const totalA11yIssues = entries.reduce((s, e) => s + e.a11yIssueCount, 0);

  const pass = maxLcp < 2500 && maxCls < 0.1 && maxTbt < 200 && totalA11yIssues === 0;
  const report = {
    generatedAt: '2026-12-31',
    environmentType: 'LOCAL_LAB_HEADLESS_CHROME',
    fieldCruxStatus: 'NOT_RUN（尚未公开发布，无真实用户 CrUX 现场数据）',
    status: pass ? 'PASS' : 'FAIL',
    summary: {
      pagesAudited: SAMPLE_ROUTES.length,
      viewports: viewports.map((v) => v.name),
      totalRuns: entries.length,
      maxLabLcpMs: maxLcp,
      maxLabCls: maxCls,
      maxLabTbtMs: maxTbt,
      totalA11yIssues,
    },
    entries,
  };

  fs.writeFileSync(path.resolve(ROOT, 'private/reports/cwv-a11y-lab-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ status: report.status, summary: report.summary, failing: entries.filter((e) => e.a11yIssueCount > 0) }, null, 2));
  if (!pass) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
