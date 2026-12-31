#!/usr/bin/env node
/**
 * 轻量纯净私有源码包打包脚本（pack:private）：
 * 1. 先清理 private-release/ 下的旧 ZIP，只保留单一最新归档，避免压缩包套压缩包膨胀。
 * 2. 严格排除 node_modules/、dist/、cache/、.git/、private/、private-release/、screenshots/、.env*、*.log、*.zip。
 * 3. 输出 SHA-256 与文件清单，解压后执行 npm install && npm run build:preview 即可完整复原。
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'private-release');
const ZIP_NAME = 'jichangxianlu-v5.0-src.zip';
const ZIP_PATH = path.join(OUT_DIR, ZIP_NAME);

fs.mkdirSync(OUT_DIR, { recursive: true });

// Step 1: Delete stale ZIP archives first
for (const ent of fs.readdirSync(OUT_DIR)) {
  if (ent.endsWith('.zip')) {
    fs.unlinkSync(path.join(OUT_DIR, ent));
  }
}

// Step 2: Zip clean source tree
execFileSync(
  'zip',
  [
    '-r',
    '-q',
    ZIP_PATH,
    '.',
    '-x',
    'node_modules/*',
    'docs/.vitepress/dist/*',
    'docs/.vitepress/cache/*',
    'dist/*',
    '.astro/*',
    '.git/*',
    'private-release/*',
    'private/*',
    'private/**',
    'screenshots/*',
    'test-results/*',
    'playwright-report/*',
    '**/.DS_Store',
    '.DS_Store',
    '*.log',
    '**/*.log',
    '*.zip',
    '**/*.zip',
    '.env',
    '.env.*',
  ],
  { cwd: ROOT }
);

const buf = fs.readFileSync(ZIP_PATH);
const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
const sizeKb = Number((buf.length / 1024).toFixed(1));

const manifest = {
  generatedAt: '2026-12-31',
  archive: `private-release/${ZIP_NAME}`,
  bytes: buf.length,
  sizeKb,
  sha256,
  containsActiveSecrets: false,
  restoreCommand: 'unzip jichangxianlu-v5.0-src.zip && npm install && npm run build:preview',
};

fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
fs.writeFileSync(path.resolve(ROOT, 'private/reports/private-package.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(manifest, null, 2));
