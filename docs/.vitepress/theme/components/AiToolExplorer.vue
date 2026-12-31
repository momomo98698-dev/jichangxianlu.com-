<script setup lang="ts">
import { ref, computed } from 'vue';
import aiRaw from '@approved/ai-tools.json';

const query = ref('');
const selectedCategory = ref('全部');

const categories = computed(() => ['全部', ...new Set(aiRaw.map((x) => x.category).filter(Boolean))]);

function formatHost(url: string): string {
  if (!url) return '待核验';
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const p = u.pathname.replace(/\/$/, '');
    if (host === 'github.com') {
      const segs = p.split('/').filter(Boolean).slice(0, 2);
      return segs.length ? `github.com/${segs.join('/')}` : host;
    }
    return p && p.length <= 22 ? `${host}${p}` : host;
  } catch {
    return url;
  }
}

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  return aiRaw.filter((item) => {
    if (selectedCategory.value !== '全部' && item.category !== selectedCategory.value) return false;
    if (q) {
      const hay = `${item.aiId} ${item.name} ${item.provider} ${item.category} ${item.description} ${item.researchTask}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
});
</script>

<template>
  <section aria-labelledby="ai-explorer-heading">
    <div class="rr-panel rr-panel--tinted">
      <h2 id="ai-explorer-heading" style="margin-top: 0; border: none; padding: 0;">AI 工具与研究整理目录（共 {{ aiRaw.length }} 项）</h2>
      <div class="rr-form-grid">
        <div class="rr-field">
          <label for="ai-q">检索工具名称、提供方或研究场景</label>
          <input id="ai-q" v-model="query" type="search" placeholder="如：Claude、Gemini、Ollama、Perplexity、文档..." />
        </div>
        <div class="rr-field">
          <label for="ai-cat">应用场景分类</label>
          <select id="ai-cat" v-model="selectedCategory">
            <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
      </div>
      <p style="font-size: 13px; color: #555; margin: 10px 0 0;">
        当前匹配 <strong>{{ filtered.length }}</strong> / {{ aiRaw.length }} 项。重要边界：任何 AI 服务的访问资格、地区限制与风控策略随时变动，本站<strong>绝不承诺</strong>特定机场线路可永久解锁任意 AI 工具。
      </p>
    </div>

    <div class="rr-table-scroll" tabindex="0" role="region" aria-label="AI工具目录表">
      <table class="rr-route-table" style="font-size: 14px;">
        <thead>
          <tr>
            <th scope="col">编号与工具</th>
            <th scope="col">类别与提供方</th>
            <th scope="col">研究任务与获取/使用限制</th>
            <th scope="col">官方入口</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filtered" :key="item.aiId" :id="item.aiId.toLowerCase()">
            <th scope="row" style="font-size: 15px;">
              <div><code>{{ item.aiId }}</code> {{ item.name }}</div>
              <div style="font-family: var(--rr-font-body); font-size: 11.5px; color: #666; font-weight: 400;">{{ item.status }}</div>
            </th>
            <td>
              <span class="rr-badge">{{ item.category }}</span>
              <div style="font-size: 12.5px; color: #555; margin-top: 4px;">{{ item.provider }}</div>
            </td>
            <td style="text-align: left;">
              <div><strong>任务验证：</strong>{{ item.researchTask }}</div>
              <div style="font-size: 12.5px; color: #555; margin-top: 4px;"><strong>限制与隐私：</strong>{{ item.limitations }}</div>
            </td>
            <td>
              <a
                v-if="item.officialUrl"
                :href="item.officialUrl"
                target="_blank"
                rel="noopener noreferrer"
                style="color: #950421; text-decoration: underline; font-size: 13px; word-break: break-all;"
              >
                {{ formatHost(item.officialUrl) }}
              </a>
              <span v-else>待核验</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
