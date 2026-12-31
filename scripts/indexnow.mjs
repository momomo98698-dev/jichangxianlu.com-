#!/usr/bin/env node
/**
 * IndexNow 提交脚本（默认安全 --dry-run 模式，严禁未经授权联网提交索引）。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const INDEXABLE = process.env.INDEXABLE !== 'false';
const isLive = process.argv.includes('--live');
const sitemapPath = path.resolve(ROOT, 'docs/.vitepress/dist/sitemap.xml');

const urls = [];
if (fs.existsSync(sitemapPath)) {
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const re = /<loc>([^<]+)<\/loc>/g;
  let m;
  while ((m = re.exec(xml)) !== null) urls.push(m[1]);
}

if (!isLive || !INDEXABLE || !process.env.INDEXNOW_KEY) {
  console.log(JSON.stringify({
    mode: 'dry-run',
    indexable: INDEXABLE,
    keyConfigured: Boolean(process.env.INDEXNOW_KEY),
    candidateUrls: urls.length,
    sampleUrls: urls.slice(0, 5),
    note: '默认 dry-run 模式，不向外部搜索引擎提交任何请求；正式上线获授权后须传入 --live 与 INDEXNOW_KEY。',
  }, null, 2));
  process.exit(0);
}

console.log(JSON.stringify({
  mode: 'blocked_no_live_auth',
  note: '当前处于私有交付工程，正式索引提交需另行明确人工授权。',
}, null, 2));
process.exit(2);
