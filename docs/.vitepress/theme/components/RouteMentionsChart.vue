<script setup lang="ts">
import researchSummary from '@approved/research-summary.json';

const m = researchSummary.research1.metrics;
const rows = [
  { label: '提及 IEPL', count: m.iepl, note: '28 / 79（35.4%）' },
  { label: '提及 IPLC', count: m.iplc, note: '27 / 79（34.2%）' },
  { label: '提及 BGP', count: m.bgp, note: '11 / 79（13.9%）' },
  { label: 'IEPL 或 IPLC（去重）', count: m.ieplOrIplc, note: '40 / 79（50.6%）' },
  { label: 'IEPL / IPLC / BGP', count: m.ieplIplcOrBgp, note: '41 / 79（51.9%）' },
  { label: '含直连或中转（总并集）', count: m.allRouteTerms, note: '42 / 79（53.2%）' },
  { label: '原件未提及上述术语', count: m.noMention, note: '37 / 79（46.8%）' },
];

const chartWidth = 740;
const barMaxW = 350;
const labelX = 16;
const barX = 216;
const rowH = 38;
const startY = 48;
const chartHeight = startY + rows.length * rowH + 34;

function barWidth(count: number): number {
  return Math.round((count / m.denominator) * barMaxW);
}
</script>

<template>
  <figure class="rr-panel" style="margin: 20px 0;">
    <svg
      :viewBox="`0 0 ${chartWidth} ${chartHeight}`"
      :width="chartWidth"
      :height="chartHeight"
      role="img"
      aria-label="79家机场品牌资料中线路术语原文提及分布条形图（分母固定79，保留交集不加总）"
      style="display: block; width: 100%; max-width: 740px; height: auto;"
    >
      <rect x="0" y="0" :width="chartWidth" :height="chartHeight" fill="#FFFFFF" />
      <text x="16" y="24" font-size="15" font-weight="700" fill="#101010">
        79 家品牌原件线路术语提及分布（V5.0 第13区复算｜仅文本提及，非实测采用率）
      </text>
      <line x1="16" y1="34" :x2="chartWidth - 16" y2="34" stroke="#BDBDBD" stroke-width="1" />

      <g v-for="(r, idx) in rows" :key="r.label">
        <text
          :x="labelX"
          :y="startY + idx * rowH + 20"
          font-size="13.5"
          font-weight="600"
          fill="#101010"
        >
          {{ r.label }}
        </text>
        <rect
          :x="barX"
          :y="startY + idx * rowH + 7"
          :width="barMaxW"
          height="18"
          fill="#F1F1F1"
        />
        <rect
          :x="barX"
          :y="startY + idx * rowH + 7"
          :width="barWidth(r.count)"
          height="18"
          :fill="idx === 6 ? '#7A7A7A' : '#950421'"
        />
        <text
          :x="barX + barMaxW + 14"
          :y="startY + idx * rowH + 20"
          font-size="13"
          font-weight="600"
          fill="#101010"
        >
          {{ r.note }}
        </text>
      </g>

      <text x="16" :y="chartHeight - 10" font-size="11.5" fill="#666666">
        来源：通用机场品牌数据库 V5.0 第13区独立复算（资料确认日 2026-12-27；保留交集，IEPL 与 IPLC 重叠 15 家）
      </text>
    </svg>
    <figcaption style="font-size: 13px; color: #555; margin-top: 8px;">
      图 1：79 家品牌原始资料中的线路术语文本提及频次。各分类存在交集，严禁将各行数值直接相加。
    </figcaption>
  </figure>
</template>
