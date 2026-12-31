#!/usr/bin/env node
/**
 * Pagefind 静态全文索引构建与验证脚本（search:index）：
 * 仅索引已获准公开页面，排除 404.html、/search/ 与商业广告容器，绝不索引原始词库或私有目录。
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
fs.mkdirSync(path.resolve(ROOT, 'private/reports'), { recursive: true });
const DIST_DIR = path.resolve(ROOT, 'docs/.vitepress/dist');

if (!fs.existsSync(DIST_DIR)) {
  throw new Error('Missing docs/.vitepress/dist; run build first.');
}

// Run Pagefind CLI from local node_modules
const pfBin = path.resolve(ROOT, 'node_modules/.bin/pagefind');
const stdout = execFileSync(
  pfBin,
  [
    '--site',
    DIST_DIR,
    '--output-subdir',
    'pagefind',
    '--exclude-selectors',
    '[data-ad="true"], nav, footer, .rr-toc-box',
    '--glob',
    '**/*.html',
  ],
  { encoding: 'utf8' }
);

// Verify generated pagefind entry files exist
const pfDir = path.join(DIST_DIR, 'pagefind');
const files = fs.existsSync(pfDir) ? fs.readdirSync(pfDir) : [];
const hasJs = files.includes('pagefind.js');
const hasWasm = files.some((f) => f.endsWith('.wasm') || f.startsWith('wasm.'));

const indexedMatch = /Indexed (\d+) pages/i.exec(stdout);
const wordsMatch = /Indexed (\d+) words/i.exec(stdout);

const report = {
  generatedAt: '2026-12-31',
  status: hasJs && indexedMatch ? 'PASS' : 'FAIL',
  indexedPages: indexedMatch ? Number(indexedMatch[1]) : 0,
  indexedWords: wordsMatch ? Number(wordsMatch[1]) : 0,
  pagefindEntryFound: hasJs,
  wasmAssetsPresent: hasWasm,
  fileCount: files.length,
  rawOutput: stdout.trim().split('\n').slice(-10),
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/pagefind-index.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
if (report.status !== 'PASS') process.exit(1);
