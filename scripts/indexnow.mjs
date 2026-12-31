#!/usr/bin/env node
/**
 * IndexNow 批量提交脚本（默认安全 --dry-run 模式）。
 * 仅在显式传入 --live 且提供 INDEXNOW_KEY 且 INDEXABLE !== 'false' 时，向 api.indexnow.org 提交 sitemap.xml 全部规范 URL。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const HOST = 'jichangxianlu.com';
const INDEXABLE = process.env.INDEXABLE !== 'false';
const isLive = process.argv.includes('--live');
const key = (process.env.INDEXNOW_KEY || '').trim();
const sitemapPath = path.resolve(ROOT, 'docs/.vitepress/dist/sitemap.xml');

const urls = [];
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const re = /<loc>([^<]+)<\/loc>/g;
  let m;
  while ((m = re.exec(xml)) !== null) urls.push(m[1].trim());
}

if (!isLive || !INDEXABLE || !key) {
  console.log(
    JSON.stringify(
      {
        mode: 'dry-run',
        host: HOST,
        indexable: INDEXABLE,
        keyConfigured: Boolean(key),
        candidateUrls: urls.length,
        sampleUrls: urls.slice(0, 5),
        note: '默认 dry-run 模式，不向外部搜索引擎提交任何请求；正式提交请传入 INDEXNOW_KEY=<key> 并附加 --live。',
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (urls.length === 0) {
  console.error(JSON.stringify({ mode: 'live', status: 'FAIL', reason: 'sitemap.xml 中无有效 URL，请先运行 npm run build' }, null, 2));
  process.exit(1);
}

const keyLocation = `https://${HOST}/${key}.txt`;
const payload = {
  host: HOST,
  key,
  keyLocation,
  urlList: urls,
};

const resp = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

const respText = await resp.text();
const ok = resp.status === 200 || resp.status === 202;

console.log(
  JSON.stringify(
    {
      mode: 'live',
      endpoint: 'https://api.indexnow.org/indexnow',
      host: HOST,
      keyLocation,
      submittedUrlCount: urls.length,
      httpStatus: resp.status,
      status: ok ? 'PASS' : 'FAIL',
      responsePreview: respText.slice(0, 300),
    },
    null,
    2
  )
);

if (!ok) process.exit(1);
