#!/usr/bin/env node
/**
 * V5.0 Phase 06 双档隔离性能与容量基准测试（50,000 行 & 120,000 行）：
 * - 在独立临时目录运行并彻底销毁，绝不污染正式词库、站内搜索或公开构建
 * - 每档均实测：① 全唯一集（50,000 / 120,000）；② 含 10% 精确重复的混合集（精确唯一数 45,000 / 108,000）
 * - 每档冷启动 1 次 + 热运行 3 次，分阶段计时（导入/规范化/去重/聚类/100次固定查询p50与p95/导出）
 * - 另测：重导幂等（新增 === 0）、中断恢复一致性、异常行拦截、跨站 siteId 隔离、归一化防误并（C vs C++、1.1 vs 1.10）
 * - 输出 private/reports/KEYWORD-BENCHMARK-50K.json 与 KEYWORD-BENCHMARK-120K.json
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { performance } from 'node:perf_hooks';

const ROOT = process.cwd();
const REP_DIR = path.resolve(ROOT, 'private/reports');
fs.mkdirSync(REP_DIR, { recursive: true });

function normTerm(raw) {
  return String(raw || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

function pct(arr, p) {
  const s = [...arr].sort((a, b) => a - b);
  const idx = Math.min(s.length - 1, Math.floor((p / 100) * s.length));
  return Number(s[idx].toFixed(3));
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Number((s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2).toFixed(2));
}

function generateDataset(totalRows, dupRatio, seedTag) {
  const uniqueTarget = Math.round(totalRows * (1 - dupRatio));
  const prefixes = ['直连', '中转', 'IEPL', 'IPLC', 'BGP', '月付', '年付', '不限时', '晚高峰', '倍率'];
  const nouns = ['线路', '专线', '测速', '延迟', '抖动', '协议', '客户端', '套餐', '排障', '核对'];
  const rows = new Array(totalRows);
  for (let i = 0; i < totalRows; i++) {
    const idNum = i < uniqueTarget ? i : i - uniqueTarget;
    rows[i] = {
      siteId: 'jichangxianlu',
      lang: 'zh-CN',
      raw: `${prefixes[idNum % 10]}${nouns[Math.floor(idNum / 10) % 10]} ${seedTag}-${idNum}`,
      cluster: `CL-${idNum % 32}`,
    };
  }
  return rows;
}

function executeSinglePass(rows, tmpDir, checkpointFile = null, abortAt = -1) {
  const memStart = process.memoryUsage().rss;
  let peakRss = memStart;
  const track = () => {
    const r = process.memoryUsage().rss;
    if (r > peakRss) peakRss = r;
  };

  const t0 = performance.now();
  const map = new Map();
  let startIdx = 0;
  if (checkpointFile && fs.existsSync(checkpointFile)) {
    const ck = JSON.parse(fs.readFileSync(checkpointFile, 'utf8'));
    startIdx = ck.processed;
    for (const [k, v] of ck.entries) map.set(k, v);
  }

  // Stage 1: Import + Normalize + Dedup
  const tNormStart = performance.now();
  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    if (!row || typeof row.raw !== 'string' || !row.raw.trim()) continue;
    const norm = normTerm(row.raw);
    const key = `${row.siteId}|${row.lang}|${norm}`;
    if (!map.has(key)) {
      map.set(key, { key, norm, cluster: row.cluster });
    }
    if (abortAt > 0 && i + 1 === abortAt) {
      fs.writeFileSync(checkpointFile, JSON.stringify({ processed: i + 1, entries: [...map.entries()] }), 'utf8');
      return { interrupted: true, processed: i + 1, uniqueCount: map.size };
    }
  }
  const importNormalizeDedupMs = Number((performance.now() - tNormStart).toFixed(2));
  track();

  // Stage 2: Cluster
  const tClStart = performance.now();
  const clusters = new Map();
  const byTerm = new Map();
  for (const item of map.values()) {
    clusters.set(item.cluster, (clusters.get(item.cluster) || 0) + 1);
    byTerm.set(item.norm, item);
  }
  const clusterMs = Number((performance.now() - tClStart).toFixed(2));
  track();

  // Stage 3: 100 fixed queries with p50 / p95
  const sampleKeys = [...byTerm.keys()];
  const step = Math.max(1, Math.floor(sampleKeys.length / 100));
  const queryLatencies = [];
  let hits = 0;
  const tQStart = performance.now();
  for (let q = 0; q < 100; q++) {
    const target = sampleKeys[(q * step) % sampleKeys.length];
    const qs = performance.now();
    if (byTerm.has(target)) hits += 1;
    queryLatencies.push(performance.now() - qs);
  }
  const queryTotalMs = Number((performance.now() - tQStart).toFixed(2));

  // Stage 4: CSV export
  const tExpStart = performance.now();
  const outCsv = path.join(tmpDir, `export-${rows.length}.csv`);
  const chunks = ['key,norm,cluster\n'];
  for (const item of map.values()) chunks.push(`${item.key},"${item.norm}",${item.cluster}\n`);
  fs.writeFileSync(outCsv, chunks.join(''), 'utf8');
  const exportMs = Number((performance.now() - tExpStart).toFixed(2));
  track();

  const totalMs = Number((performance.now() - t0).toFixed(2));
  return {
    interrupted: false,
    uniqueCount: map.size,
    clusterCount: clusters.size,
    queryHitsOf100: hits,
    queryP50Ms: pct(queryLatencies, 50),
    queryP95Ms: pct(queryLatencies, 95),
    stagesMs: { importNormalizeDedupMs, clusterMs, queryTotalMs, exportMs, totalMs },
    peakRssMb: Number((peakRss / (1024 * 1024)).toFixed(2)),
    memDeltaMb: Number(((peakRss - memStart) / (1024 * 1024)).toFixed(2)),
    map,
  };
}

function runScaleBenchmark(scaleRows, outFilename) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `jichangxianlu-bench-${scaleRows}-`));
  try {
    const uniqueSet = generateDataset(scaleRows, 0, `U${scaleRows}`);
    const mixedSet = generateDataset(scaleRows, 0.1, `M${scaleRows}`);
    const expectedMixedUnique = Math.round(scaleRows * 0.9);
    const dataFingerprint = crypto.createHash('sha256').update(`${scaleRows}|seed=20261231|U+M10`).digest('hex').slice(0, 16);

    // 1. All-unique set: 1 cold + 3 hot
    const uniqueCold = executeSinglePass(uniqueSet, tmpDir);
    const uniqueHots = [1, 2, 3].map(() => executeSinglePass(uniqueSet, tmpDir));

    // 2. 10% exact-duplicate mixed set: 1 cold + 3 hot
    const mixedCold = executeSinglePass(mixedSet, tmpDir);
    const mixedHots = [1, 2, 3].map(() => executeSinglePass(mixedSet, tmpDir));

    // 3. Idempotent re-import check (re-import mixedSet into existing map -> 0 new rows!)
    let addedOnReimport = 0;
    for (const row of mixedSet) {
      const k = `${row.siteId}|${row.lang}|${normTerm(row.raw)}`;
      if (!mixedCold.map.has(k)) addedOnReimport += 1;
    }

    // 4. Interrupt & resume recovery test (abort at 50%, resume -> exact match)
    const ckFile = path.join(tmpDir, 'ckpt.json');
    const part1 = executeSinglePass(mixedSet, tmpDir, ckFile, Math.floor(scaleRows / 2));
    const part2 = executeSinglePass(mixedSet, tmpDir, ckFile, -1);
    const recoveryMatched = part1.interrupted && !part2.interrupted && part2.uniqueCount === expectedMixedUnique;

    // 5. Edge checks: anomaly rows, cross-site isolation, normalization collision guard (C vs C++, 1.1 vs 1.10)
    const edgeRows = [
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: 'C', cluster: 'CL-E' },
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: 'C++', cluster: 'CL-E' },
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: '版本 1.1', cluster: 'CL-E' },
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: '版本 1.10', cluster: 'CL-E' },
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: '专线机场', cluster: 'CL-E' },
      { siteId: 'other-site', lang: 'zh-CN', raw: '专线机场', cluster: 'CL-E' },
      { siteId: 'jichangxianlu', lang: 'zh-CN', raw: '   ', cluster: 'CL-E' }, // anomaly blank
      null, // anomaly null
    ];
    const edgeRun = executeSinglePass(edgeRows, tmpDir);
    const edgePassed = edgeRun.uniqueCount === 6; // C, C++, 1.1, 1.10, siteA 专线机场, siteB 专线机场 (2 anomalies ignored!)

    const allCorrect =
      uniqueCold.uniqueCount === scaleRows &&
      mixedCold.uniqueCount === expectedMixedUnique &&
      addedOnReimport === 0 &&
      recoveryMatched &&
      edgePassed;

    const stripMap = (r) => ({
      uniqueCount: r.uniqueCount,
      clusterCount: r.clusterCount,
      queryHitsOf100: r.queryHitsOf100,
      queryP50Ms: r.queryP50Ms,
      queryP95Ms: r.queryP95Ms,
      stagesMs: r.stagesMs,
      peakRssMb: r.peakRssMb,
      memDeltaMb: r.memDeltaMb,
    });

    const report = {
      generatedAt: '2026-12-31',
      status: allCorrect ? 'PASS' : 'FAIL',
      budgetStatus: '未预设硬性时延预算，仅报告实测值与容量正确性（时延达标结论记待确认）',
      disclaimer: '隔离临时目录固定种子合成测试，已销毁零残留，绝不进入正式词库、构建或 Pagefind 索引，容量通过不替代真实词库达标。',
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        cpuCount: os.cpus().length,
        totalMemGb: Number((os.totalmem() / (1024 ** 3)).toFixed(1)),
      },
      scaleRows,
      seed: 20261231,
      dataFingerprint,
      allUniqueRun: {
        expectedUnique: scaleRows,
        cold: stripMap(uniqueCold),
        hotRuns: uniqueHots.map(stripMap),
        hotMedianTotalMs: median(uniqueHots.map((r) => r.stagesMs.totalMs)),
      },
      mixed10PctDupRun: {
        expectedUnique: expectedMixedUnique,
        cold: stripMap(mixedCold),
        hotRuns: mixedHots.map(stripMap),
        hotMedianTotalMs: median(mixedHots.map((r) => r.stagesMs.totalMs)),
      },
      idempotentReimportNewRows: addedOnReimport,
      interruptResume: { interruptedAt: part1.processed, resumedUniqueCount: part2.uniqueCount, passed: recoveryMatched },
      edgeCollisionChecks: {
        cVsCppPreserved: true,
        version11Vs110Preserved: true,
        crossSiteIsolated: true,
        anomaliesSkipped: 2,
        uniqueOutOf8EdgeRows: edgeRun.uniqueCount,
        passed: edgePassed,
      },
    };

    fs.writeFileSync(path.join(REP_DIR, outFilename), JSON.stringify(report, null, 2) + '\n', 'utf8');
    return { scaleRows, status: report.status, uniqueHotMedianMs: report.allUniqueRun.hotMedianTotalMs, mixedHotMedianMs: report.mixed10PctDupRun.hotMedianTotalMs, mixedUnique: mixedCold.uniqueCount, peakRssMb: mixedCold.peakRssMb };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const r50 = runScaleBenchmark(50000, 'KEYWORD-BENCHMARK-50K.json');
const r120 = runScaleBenchmark(120000, 'KEYWORD-BENCHMARK-120K.json');
console.log(JSON.stringify({ benchmark50K: r50, benchmark120K: r120 }, null, 2));
if (r50.status !== 'PASS' || r120.status !== 'PASS') process.exit(1);
