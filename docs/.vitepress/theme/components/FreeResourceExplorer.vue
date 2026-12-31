<script setup lang="ts">
import { ref, computed } from 'vue';
import freeRaw from '@approved/free-resources.json';

const query = ref('');
const selectedCategory = ref('全部');
const selectedType = ref('全部');

const categories = computed(() => ['全部', ...new Set(freeRaw.map((x) => x.category).filter(Boolean))]);
const freeTypes = computed(() => ['全部', ...new Set(freeRaw.map((x) => x.freeType).filter(Boolean))]);

function formatSourceHost(url: string): string {
  if (!url) return '待核验';
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const p = u.pathname.replace(/\/$/, '');
    return p && p.length <= 22 ? `${host}${p}` : host;
  } catch {
    return url;
  }
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return freeRaw.filter((item) => {
    if (selectedCategory.value !== '全部' && item.category !== selectedCategory.value) return false;
    if (selectedType.value !== '全部' && item.freeType !== selectedType.value) return false;
    if (q) {
      const hay = `${item.resourceId} ${item.name} ${item.provider} ${item.category} ${item.freeType} ${item.answerFirst}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});
</script>

<template>
  <section aria-labelledby="free-explorer-heading">
    <div class="rr-panel rr-panel--tinted">
      <h2 id="free-explorer-heading" style="margin-top: 0; border: none; padding: 0;">免费与开源资源目录（共 {{ freeRaw.length }} 项）</h2>
      <div class="rr-form-grid">
        <div class="rr-field">
          <label for="fr-q">检索资源名称、提供方或用途</label>
          <input id="fr-q" v-model="query" type="search" placeholder="如：Cloudflare、RIPEstat、DNS、开源..." />
        </div>
        <div class="rr-field">
          <label for="fr-cat">资源分类</label>
          <select id="fr-cat" v-model="selectedCategory">
            <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div class="rr-field">
          <label for="fr-type">免费与授权类型</label>
          <select id="fr-type" v-model="selectedType">
            <option v-for="t in freeTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
      </div>
      <p style="font-size: 13px; color: #555; margin: 10px 0 0;">
        当前匹配 <strong>{{ filtered.length }}</strong> / {{ freeRaw.length }} 项。严格区分长期开源、免费公共服务、有限额度与限时试用；资料核验基准日 2026-12-09。
      </p>
    </div>

    <div class="rr-table-scroll" tabindex="0" role="region" aria-label="免费资源清单">
      <table class="rr-route-table" style="font-size: 14px;">
        <thead>
          <tr>
            <th scope="col">编号与名称</th>
            <th scope="col">分类与授权类型</th>
            <th scope="col">核心用途与适用限制</th>
            <th scope="col">官方来源（2026-12-09 核验）</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in filtered" :key="r.resourceId">
            <th scope="row" style="font-size: 15px;">
              <div><code>{{ r.resourceId }}</code> {{ r.name }}</div>
              <div style="font-family: var(--rr-font-body); font-size: 12px; color: #666; font-weight: 400;">提供方：{{ r.provider }}</div>
            </th>
            <td>
              <span class="rr-badge rr-badge--accent" style="margin-bottom: 4px;">{{ r.freeType }}</span>
              <div style="font-size: 12.5px; color: #555;">{{ r.category }}</div>
            </td>
            <td style="text-align: left;">
              <div>{{ r.answerFirst }}</div>
              <div style="font-size: 12.5px; color: #555; margin-top: 4px;"><strong>限制：</strong>{{ r.limitations }}</div>
            </td>
            <td>
              <a
                v-if="r.officialUrl"
                :href="r.officialUrl"
                target="_blank"
                rel="noopener noreferrer"
                style="color: #950421; text-decoration: underline; font-size: 13px; word-break: break-all;"
              >
                {{ formatSourceHost(r.officialUrl) }}
              </a>
              <span v-else>待核验</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
