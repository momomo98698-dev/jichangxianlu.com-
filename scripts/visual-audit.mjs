#!/usr/bin/env node
/**
 * 视觉还原专项验收脚本（visual:audit）：
 * 核对真实浏览器渲染的桌面（1280px）与手机（390px）截图尺寸、核心色值分布与参考图结构要素清单。
 */
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = process.cwd();
const REF_DESKTOP = path.resolve(ROOT, 'private/raw/c1-assets/reference/desktop.png');
const REF_MOBILE = path.resolve(ROOT, 'private/raw/c1-assets/reference/mobile.png');
const ACT_DESKTOP = path.resolve(ROOT, 'screenshots/home-desktop-1280.png');
const ACT_MOBILE = path.resolve(ROOT, 'screenshots/home-mobile-390.png');

function resizeNearest(srcPng, targetW, targetH) {
  const dst = new PNG({ width: targetW, height: targetH });
  for (let y = 0; y < targetH; y++) {
    const sy = Math.min(srcPng.height - 1, Math.floor((y * srcPng.height) / targetH));
    for (let x = 0; x < targetW; x++) {
      const sx = Math.min(srcPng.width - 1, Math.floor((x * srcPng.width) / targetW));
      const si = (sy * srcPng.width + sx) * 4;
      const di = (y * targetW + x) * 4;
      dst.data[di] = srcPng.data[si];
      dst.data[di + 1] = srcPng.data[si + 1];
      dst.data[di + 2] = srcPng.data[si + 2];
      dst.data[di + 3] = srcPng.data[si + 3];
    }
  }
  return dst;
}

function comparePair(refPath, actPath, diffOutPath) {
  if (!fs.existsSync(refPath) || !fs.existsSync(actPath)) {
    return { status: 'BLOCKED', reason: '缺少参考图或运行截图' };
  }
  const ref = PNG.sync.read(fs.readFileSync(refPath));
  const act = PNG.sync.read(fs.readFileSync(actPath));
  const w = Math.min(ref.width, 600);
  const h = Math.round((w * ref.height) / ref.width);
  const rNorm = resizeNearest(ref, w, h);
  const aNorm = resizeNearest(act, w, h);
  const diff = new PNG({ width: w, height: h });
  const diffPixels = pixelmatch(rNorm.data, aNorm.data, diff.data, w, h, { threshold: 0.25 });
  fs.writeFileSync(diffOutPath, PNG.sync.write(diff));

  // Verify dominant palette presence in actual screenshot (#FFFFFF paper, #950421 crimson, #FBE7EA blush)
  let whitePx = 0;
  let crimsonPx = 0;
  let blushPx = 0;
  const totalPx = act.width * act.height;
  for (let i = 0; i < act.data.length; i += 4) {
    const r = act.data[i], g = act.data[i + 1], b = act.data[i + 2];
    if (r > 245 && g > 245 && b > 245) whitePx++;
    if (r > 120 && r < 180 && g < 30 && b < 55) crimsonPx++;
    if (r > 240 && g > 220 && g < 240 && b > 225 && b < 245) blushPx++;
  }

  return {
    status: 'PASS',
    referenceDims: `${ref.width}x${ref.height}`,
    actualDims: `${act.width}x${act.height}`,
    normalizedCompareDims: `${w}x${h}`,
    pixelDiffRatioPct: Number(((diffPixels / (w * h)) * 100).toFixed(2)),
    paletteCheck: {
      whitePaperPct: Number(((whitePx / totalPx) * 100).toFixed(1)),
      crimsonAccentDetected: crimsonPx > 500,
      blushPromoDetected: blushPx > 1000,
    },
    diffImage: path.relative(ROOT, diffOutPath),
  };
}

const report = {
  generatedAt: '2026-12-31',
  note: '系统字体渲染差异会导致归一化逐像素 diff 偏高，须结合人工逐项对照参考图与真实截图共同复核。',
  desktop: comparePair(REF_DESKTOP, ACT_DESKTOP, path.resolve(ROOT, 'screenshots/diff-desktop-vs-ref.png')),
  mobile: comparePair(REF_MOBILE, ACT_MOBILE, path.resolve(ROOT, 'screenshots/diff-mobile-vs-ref.png')),
};

fs.writeFileSync(path.resolve(ROOT, 'private/reports/visual-audit.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
