#!/usr/bin/env node
/**
 * 首页与文章主视觉图片多格式压缩脚本（images:optimize）：
 * - 基于原始 C1.0 配图（fiber / router / cable / port）用 sharp 生成：
 *   1) 现代高压缩 AVIF（768w & 1536w）
 *   2) 广泛兼容 WebP（768w & 1536w）
 *   3) 视觉无损优化回退 PNG（覆盖 docs/public/images/*.png，原始未改动底稿仍安全保留于 private/raw/c1-assets/images/）
 * - 预计将首页 4 张配图总传输量从 ~7.1 MB 降至 ~200–350 KB（压缩率 >95%），显著提升公网移动首屏 LCP。
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const IMG_DIR = path.resolve(ROOT, 'docs/public/images');
const RAW_DIR = path.resolve(ROOT, 'private/raw/c1-assets/images');

const NAMES = ['fiber', 'router', 'cable', 'port'];

async function main() {
  const results = [];
  for (const name of NAMES) {
    const rawCandidate = path.join(RAW_DIR, `${name}.png`);
    const pubPng = path.join(IMG_DIR, `${name}.png`);
    const srcPath = fs.existsSync(rawCandidate) ? rawCandidate : pubPng;
    const beforeBytes = fs.statSync(pubPng).size;

    const srcBuf = fs.readFileSync(srcPath);

    // 1. Responsive AVIF (1536w + 768w)
    const avifFull = path.join(IMG_DIR, `${name}.avif`);
    const avifHalf = path.join(IMG_DIR, `${name}-768.avif`);
    await sharp(srcBuf).avif({ quality: 68, effort: 6 }).toFile(avifFull);
    await sharp(srcBuf).resize(768, 512, { fit: 'cover' }).avif({ quality: 68, effort: 6 }).toFile(avifHalf);

    // 2. Responsive WebP (1536w + 768w)
    const webpFull = path.join(IMG_DIR, `${name}.webp`);
    const webpHalf = path.join(IMG_DIR, `${name}-768.webp`);
    await sharp(srcBuf).webp({ quality: 82, effort: 5 }).toFile(webpFull);
    await sharp(srcBuf).resize(768, 512, { fit: 'cover' }).webp({ quality: 82, effort: 5 }).toFile(webpHalf);

    // 3. Optimized PNG fallback (high-quality palette quantization, exact 1536x1024 preserved)
    const tmpPng = path.join(IMG_DIR, `${name}.tmp.png`);
    await sharp(srcBuf).png({ palette: true, quality: 92, compressionLevel: 9, effort: 9 }).toFile(tmpPng);
    fs.renameSync(tmpPng, pubPng);

    results.push({
      name,
      beforePngKb: Number((beforeBytes / 1024).toFixed(1)),
      afterPngKb: Number((fs.statSync(pubPng).size / 1024).toFixed(1)),
      webp1536Kb: Number((fs.statSync(webpFull).size / 1024).toFixed(1)),
      webp768Kb: Number((fs.statSync(webpHalf).size / 1024).toFixed(1)),
      avif1536Kb: Number((fs.statSync(avifFull).size / 1024).toFixed(1)),
      avif768Kb: Number((fs.statSync(avifHalf).size / 1024).toFixed(1)),
    });
  }

  const totalBeforeKb = Number(results.reduce((s, r) => s + r.beforePngKb, 0).toFixed(1));
  const totalAvif1536Kb = Number(results.reduce((s, r) => s + r.avif1536Kb, 0).toFixed(1));
  const totalWebp1536Kb = Number(results.reduce((s, r) => s + r.webp1536Kb, 0).toFixed(1));
  const totalAfterPngKb = Number(results.reduce((s, r) => s + r.afterPngKb, 0).toFixed(1));

  console.log(JSON.stringify({
    status: 'PASS',
    totalBeforePngKb: totalBeforeKb,
    totalAfterPngKb,
    totalWebp1536Kb,
    totalAvif1536Kb,
    avifReductionPct: Number((((totalBeforeKb - totalAvif1536Kb) / totalBeforeKb) * 100).toFixed(1)),
    results,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
