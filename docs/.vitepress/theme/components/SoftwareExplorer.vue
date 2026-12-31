<script setup lang="ts">
import { ref, computed } from 'vue';
import swRaw from '@approved/software-tutorials.json';

const query = ref('');
const selectedDomain = ref('全部');

const domains = computed(() => ['全部', ...new Set(swRaw.map((x) => x.domain).filter(Boolean))]);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return swRaw.filter((item) => {
    if (selectedDomain.value !== '全部' && item.domain !== selectedDomain.value) return false;
    if (q) {
      const hay = `${item.taskId} ${item.softwareName} ${item.domain} ${item.h1} ${item.summary} ${item.steps}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});
</script>

<template>
  <section aria-labelledby="sw-explorer-heading">
    <div class="rr-panel rr-panel--tinted">
      <h2 id="sw-explorer-heading" style="margin-top: 0; border: none; padding: 0;">软件与实用教程任务库（保留全部 {{ swRaw.length }} 项 SW 原编号）</h2>
      <div class="rr-form-grid">
        <div class="rr-field">
          <label for="sw-q">检索 SW 编号、软件或故障关键词</label>
          <input id="sw-q" v-model="query" type="search" placeholder="如：SW-C1、Mihomo、DevTools、DNS、同步..." />
        </div>
        <div class="rr-field">
          <label for="sw-dom">按系统与任务领域筛选</label>
          <select id="sw-dom" v-model="selectedDomain">
            <option v-for="d in domains" :key="d" :value="d">{{ d }}</option>
          </select>
        </div>
      </div>
      <p style="font-size: 13px; color: #555; margin: 10px 0 0;">
        当前显示 <strong>{{ filtered.length }}</strong> / {{ swRaw.length }} 项任务。涉及代理客户端主实体的规范档案统一归属 <a href="/clients/" style="color: #950421; text-decoration: underline;">/clients/</a>，本频道聚焦具体操作步骤与排障验证。
      </p>
    </div>

    <div class="rr-table-scroll" tabindex="0" role="region" aria-label="软件与教程任务表">
      <table class="rr-route-table" style="font-size: 14px;">
        <thead>
          <tr>
            <th scope="col">SW 编号与软件</th>
            <th scope="col">领域与问题任务</th>
            <th scope="col">操作路径与验收样本</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.taskId" :id="item.taskId.toLowerCase()">
            <th scope="row" style="font-size: 14.5px;">
              <div><code>{{ item.taskId }}</code></div>
              <div>{{ item.softwareName }}</div>
              <div style="font-family: var(--rr-font-body); font-size: 12px; font-weight: 400; color: #666;">{{ item.domain }}</div>
            </th>
            <td>
              <strong>{{ item.h1 }}</strong>
              <div style="font-size: 13px; color: #444; margin-top: 4px;">{{ item.summary }}</div>
            </td>
            <td style="text-align: left;">
              <div style="font-size: 13px;"><strong>步骤：</strong>{{ item.steps }}</div>
              <div style="font-size: 12.5px; color: #555; margin-top: 4px;"><strong>验收样本：</strong>{{ item.sampleCheck }}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
