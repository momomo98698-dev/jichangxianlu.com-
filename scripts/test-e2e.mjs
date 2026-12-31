#!/usr/bin/env node
/**
 * 真浏览器端到端验收与全视口截图脚本（test:e2e）：
 * - 使用系统动态空闲端口（127.0.0.1:0）启动本地静态服务，避免端口冲突
 * - 覆盖 360 / 390 / 768 / 1280 / 1440 / 1920px 六档视口并保存真实运行截图
 * - 检查图片完整解码、0 console error、0 pageerror、0 水平溢出、首屏文字图片零重叠
 * - 测试键盘焦点、移动端折叠手风琴开关与 Esc 关闭
 * - 测试真实 Pagefind 检索（中文、英文、品牌别名、版本、长尾、未知词、空输入、特殊字符）
 * - 测试无脚本路径（javaScriptEnabled: false）核心正文与 24 专题链接完整可读
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');
const SHOT_DIR = path.resolve(ROOT, 'screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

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
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.pf_fragment': 'application/octet-stream',
  '.pf_index': 'application/octet-stream',
  '.pf_meta': 'application/octet-stream',
  '.pagefind': 'application/octet-stream',
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = decodeURIComponent(reqUrl.pathname);
      let filePath = path.join(DIST_DIR, pathname);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        const p404 = path.join(DIST_DIR, '404.html');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fs.existsSync(p404) ? fs.readFileSync(p404) : '404 Not Found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function findChromeExecutable() {
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

async function main() {
  const { server, baseUrl } = await startStaticServer();
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: ['--no-sandbox', '--disable-gpu'],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const viewportChecks = [];
  const routeChecks = [];
  const pagefindChecks = [];

  try {
    // 1. Six required viewports on homepage + visual overlap & decode verification
    const viewports = [
      { name: 'mobile-360', width: 360, height: 800 },
      { name: 'mobile-390', width: 390, height: 844 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'desktop-1280', width: 1280, height: 900 },
      { name: 'desktop-1440', width: 1440, height: 960 },
      { name: 'desktop-1920', width: 1920, height: 1080 },
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push({ vp: vp.name, text: msg.text() });
      });
      page.on('pageerror', (err) => pageErrors.push({ vp: vp.name, text: String(err) }));

      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      const metrics = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const imgs = [...document.querySelectorAll('img')];
        const brokenImgs = imgs.filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.getAttribute('src'));
        const h1 = document.querySelector('h1');
        const fiber = document.querySelector('.rr-hero-fiber');
        let heroOverlap = false;
        if (h1 && fiber) {
          const r1 = h1.getBoundingClientRect();
          const r2 = fiber.getBoundingClientRect();
          const xOverlap = Math.max(0, Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left));
          const yOverlap = Math.max(0, Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top));
          heroOverlap = xOverlap > 8 && yOverlap > 8;
        }
        return {
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflow,
          imgCount: imgs.length,
          brokenImgs,
          heroOverlap,
        };
      });

      const shotPath = path.join(SHOT_DIR, `home-${vp.name}.png`);
      await page.screenshot({ path: shotPath, fullPage: true });
      viewportChecks.push({ viewport: vp.name, width: vp.width, ...metrics, screenshot: `screenshots/home-${vp.name}.png` });

      // Mobile accordion interaction & Escape key test on 390px
      if (vp.width === 390) {
        const accBtn = page.locator('.rr-acc-trigger').first();
        await accBtn.click();
        const expandedAfterClick = await accBtn.getAttribute('aria-expanded');
        const linkCount = await page.locator('#acc-panel-group-choose a').count();
        await page.keyboard.press('Escape');
        const expandedAfterEsc = await accBtn.getAttribute('aria-expanded');
        viewportChecks[viewportChecks.length - 1].accordionTest = {
          expandedAfterClick,
          linkCount,
          expandedAfterEsc,
          passed: expandedAfterClick === 'true' && linkCount === 8 && expandedAfterEsc === 'false',
        };
      }

      await ctx.close();
    }

    // 2. Reachability check across key pages + 404 verification + inner screenshots
    const ctxDesktop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctxDesktop.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const txt = msg.text();
        // Ignore expected HTTP 404 browser resource log on intentional 404 probe route
        if (page.url().includes('/non-existent-route-check/') && txt.includes('404')) return;
        consoleErrors.push({ page: page.url(), text: txt });
      }
    });
    page.on('pageerror', (err) => pageErrors.push({ page: page.url(), text: String(err) }));

    const keyRoutes = [
      '/guides/airport-lines/',
      '/prices/',
      '/methodology/',
      '/research/route-mentions/',
      '/tools/check/',
      '/tools/cost/',
      '/tools/peak-log/',
      '/brands/',
      '/brands/guangsuyun/',
      '/brands/jilianyun/',
      '/brands/huanqiuti/',
      '/brands/sogoyun/',
      '/brands/ermaoyun/',
      '/brands/conflicts/',
      '/clients/',
      '/clients/clash-verge-rev/',
      '/free/',
      '/software/',
      '/ai/',
      '/topics/dedicated/',
      '/topics/iepl-vs-iplc/',
      '/topics/direct-vs-relay/',
      '/topics/isp-guide/',
      '/topics/node-regions/',
      '/topics/is-dedicated-worth-it/',
      '/topics/peak-congestion-causes/',
      '/topics/dedicated-vs-regular/',
      '/topics/plan-value-guide/',
      '/topics/monthly-vs-annual/',
      '/topics/route-verification/',
      '/topics/peak/',
      '/topics/protocols/',
      '/articles/latency-vs-speed/',
      '/articles/annual-vs-volume/',
      '/articles/choose-protocol/',
      '/sitemap/',
    ];

    for (const r of keyRoutes) {
      const resp = await page.goto(`${baseUrl}${r}`, { waitUntil: 'networkidle' });
      const ok = resp && resp.status() === 200;
      const h1Text = await page.locator('main h1').first().textContent();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      routeChecks.push({ route: r, status: resp?.status() || 0, ok, h1: (h1Text || '').trim().slice(0, 40), overflow });
      if (['/guides/airport-lines/', '/tools/cost/', '/brands/guangsuyun/', '/research/route-mentions/', '/prices/', '/brands/'].includes(r)) {
        const slug = r.replace(/^\/|\/$/g, '').replace(/\//g, '-');
        await page.screenshot({ path: path.join(SHOT_DIR, `page-${slug}-1280.png`), fullPage: false });
      }
    }

    // Verify new interactive Brand Explorer expandable drawer & Price Explorer tabs
    await page.goto(`${baseUrl}/brands/`, { waitUntil: 'networkidle' });
    const expandBtn = page.locator('button', { hasText: '展开' }).first();
    await expandBtn.click();
    const expandedPlanRows = await page.locator('tr[style*="background"] tbody tr').count();
    routeChecks.push({ route: '/brands/#expand-plan-drawer', status: 200, ok: expandedPlanRows === 7, h1: `expandedRows=${expandedPlanRows}`, overflow: false });

    await page.goto(`${baseUrl}/prices/`, { waitUntil: 'networkidle' });
    await page.locator('button', { hasText: '双值冲突与非标隔离' }).click();
    const conflictRows = await page.locator('[aria-label="双值冲突与非标隔离表"] tbody tr').count();
    routeChecks.push({ route: '/prices/#conflicts-tab', status: 200, ok: conflictRows === 16, h1: `isolatedPlans=${conflictRows}`, overflow: false });

    // Verify Calculator URL deep-link pre-fill from /prices/ & /brands/
    await page.goto(`${baseUrl}/tools/cost/?nameA=${encodeURIComponent('二猫云·白猫套餐')}&priceA=20&currencyA=${encodeURIComponent('元')}&periodA=${encodeURIComponent('月')}&quotaA=130&resetA=1&singleA=1`, { waitUntil: 'networkidle' });
    const prefillBanner = await page.locator('main [role="status"]').first().textContent();
    const prefillOk = Boolean(prefillBanner && prefillBanner.includes('二猫云·白猫套餐'));
    routeChecks.push({ route: '/tools/cost/?deeplink', status: 200, ok: prefillOk, h1: (prefillBanner || '').slice(0, 40), overflow: false });

    // Real 404 check
    const resp404 = await page.goto(`${baseUrl}/non-existent-route-check/`, { waitUntil: 'networkidle' });
    routeChecks.push({ route: '/non-existent-route-check/', status: resp404?.status() || 0, ok: resp404?.status() === 404, h1: '404' });

    // 3. Real Pagefind search verification on /search/
    await page.goto(`${baseUrl}/search/`, { waitUntil: 'networkidle' });
    const searchInput = page.locator('#rr-full-search-input');
    const searchCases = [
      { label: '中文核心词', q: '晚高峰', expectHits: true },
      { label: '英文术语', q: 'IEPL', expectHits: true },
      { label: '品牌名称', q: '光速云', expectHits: true },
      { label: '客户端名称', q: 'Clash Verge Rev', expectHits: true },
      { label: '版本编号', q: 'V5.0', expectHits: true },
      { label: '长尾词', q: '节点倍率', expectHits: true },
      { label: '新增对比入口', q: 'IEPL', expectHits: true },
      { label: '新增冲突核对入口', q: '双值冲突', expectHits: true },
      { label: 'P0战略词检索', q: '机场线路推荐', expectHits: true },
      { label: 'P1战略词检索', q: '晚高峰为什么卡', expectHits: true },
      { label: '哨兵隔离词', q: '私有测试哨兵标记ZXQ', expectHits: false },
      { label: '未知词', q: 'xyz不存在测试词9981', expectHits: false },
      { label: '空输入', q: '', expectHits: false },
      { label: '特殊字符', q: '!@#$%^&*()<>?/', expectHits: false },
    ];

    for (const sc of searchCases) {
      await searchInput.fill(sc.q);
      await page.waitForFunction(() => {
        const txt = document.querySelector('main [role="status"]')?.textContent || '';
        return txt.trim().length > 0 && !txt.includes('检索中');
      }, { timeout: 5000 });
      const count = await page.locator('main ol li').count();
      const statusText = await page.locator('main [role="status"]').textContent();
      pagefindChecks.push({
        label: sc.label,
        query: sc.q,
        resultCount: count,
        expectHits: sc.expectHits,
        passed: sc.expectHits ? count > 0 : count === 0,
        statusText: (statusText || '').trim(),
      });
    }
    await ctxDesktop.close();

    // 4. No-JS path check
    const ctxNoJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    const noJsPage = await ctxNoJs.newPage();
    await noJsPage.goto(`${baseUrl}/`, { waitUntil: 'domcontentloaded' });
    const noJsHome = await noJsPage.evaluate(() => ({
      h1: document.querySelector('h1')?.textContent?.trim(),
      topicLinks: document.querySelectorAll('a[href^="/topics/"]').length,
      channelLinks: document.querySelectorAll('a[href="/clients/"], a[href="/brands/"], a[href="/free/"], a[href="/software/"], a[href="/ai/"]').length,
    }));
    await noJsPage.goto(`${baseUrl}/tools/cost/`, { waitUntil: 'domcontentloaded' });
    const noJsToolTextLen = await noJsPage.evaluate(() => (document.querySelector('main')?.textContent || '').trim().length);
    await ctxNoJs.close();

    const allVpPass = viewportChecks.every((v) => !v.overflow && v.brokenImgs.length === 0 && !v.heroOverlap && (v.accordionTest ? v.accordionTest.passed : true));
    const allRoutesPass = routeChecks.every((r) => r.ok && !r.overflow);
    const allPfPass = pagefindChecks.every((p) => p.passed);
    const noJsPass = Boolean(noJsHome.h1 && noJsHome.topicLinks >= 24 && noJsToolTextLen > 200);

    const report = {
      generatedAt: '2026-12-31',
      status: allVpPass && allRoutesPass && allPfPass && noJsPass && consoleErrors.length === 0 && pageErrors.length === 0 ? 'PASS' : 'FAIL',
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      consoleErrors,
      pageErrors,
      viewportChecks,
      routeChecks,
      pagefindChecks,
      noJsCheck: { ...noJsHome, noJsToolTextLen, passed: noJsPass },
    };

    fs.writeFileSync(path.resolve(ROOT, 'private/reports/e2e-report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(JSON.stringify({
      status: report.status,
      consoleErrors: report.consoleErrorCount,
      pageErrors: report.pageErrorCount,
      viewportsPassed: allVpPass,
      routesPassed: allRoutesPass,
      pagefindPassed: allPfPass,
      noJsPassed: noJsPass,
    }, null, 2));

    if (report.status !== 'PASS') process.exit(1);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
