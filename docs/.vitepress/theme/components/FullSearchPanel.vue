<script setup lang="ts">
import { ref, onMounted } from 'vue';

interface SearchResultItem {
  url: string;
  title: string;
  excerpt: string;
}

const query = ref('');
const results = ref<SearchResultItem[]>([]);
const totalCount = ref(0);
const status = ref('输入关键词开始检索（支持中文、英文、品牌名、客户端、线路协议与套餐参数）。');
const loading = ref(false);
let pf: any = null;

async function initPf() {
  if (pf) return pf;
  try {
    const pfPath = '/pagefind/pagefind.js';
    const mod = await import(/* @vite-ignore */ pfPath);
    if (typeof mod.init === 'function') await mod.init();
    pf = mod;
    return pf;
  } catch {
    return null;
  }
}

async function doSearch() {
  const q = query.value.trim();
  if (!q) {
    results.value = [];
    totalCount.value = 0;
    status.value = '请输入有效关键词。';
    return;
  }
  loading.value = true;
  const api = await initPf();
  if (!api) {
    loading.value = false;
    status.value = '当前处于开发模式或尚未生成 Pagefind 索引，请执行 build:preview / search:index 后重试。';
    return;
  }
  try {
    const res = await api.search(q);
    totalCount.value = res.results.length;
    const items = await Promise.all(res.results.slice(0, 25).map((r: any) => r.data()));
    results.value = items.map((d: any) => ({
      url: d.url,
      title: d.meta?.title || d.url,
      excerpt: d.excerpt || '',
    }));
    status.value =
      results.value.length > 0
        ? `共匹配 ${totalCount.value} 个公开页面，显示前 ${results.value.length} 条。`
        : `未找到与「${q}」相关的公开页面。`;
  } catch {
    results.value = [];
    totalCount.value = 0;
    status.value = '检索遇到特殊字符或索引异常，请简化查询词重试。';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get('q');
    if (q) {
      query.value = q;
      doSearch();
    }
  }
});
</script>

<template>
  <section class="rr-panel" aria-labelledby="full-search-heading">
    <h2 id="full-search-heading" style="margin-top: 0; border: none; padding: 0;">站内全文检索</h2>
    <form @submit.prevent="doSearch" style="display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap;">
      <label for="rr-full-search-input" class="rr-sr-only">输入搜索关键词</label>
      <input
        id="rr-full-search-input"
        v-model="query"
        type="search"
        placeholder="输入 IEPL、光速云、Clash Verge Rev、99元、晚高峰、BGP..."
        style="flex: 1; min-width: 240px; min-height: 44px; padding: 8px 12px; border: 1.5px solid #101010; font-size: 15.5px;"
        @input="doSearch"
      />
      <button type="submit" class="rr-btn rr-btn--primary">立即检索</button>
    </form>

    <div role="status" aria-live="polite" style="font-size: 14px; color: #555; margin-bottom: 14px;">
      {{ loading ? '检索中...' : status }}
    </div>

    <ol v-if="results.length" style="list-style: none; padding: 0; margin: 0;">
      <li v-for="item in results" :key="item.url" style="padding: 14px 0; border-top: 1px solid #BDBDBD;">
        <a :href="item.url" style="display: block; text-decoration: none;">
          <div style="font-family: var(--rr-font-heading); font-size: 19px; font-weight: 800; color: #101010; margin-bottom: 4px;">
            {{ item.title }}
          </div>
          <div style="font-size: 12.5px; color: #950421; margin-bottom: 6px;">{{ item.url }}</div>
          <div style="font-size: 14px; color: #333; line-height: 1.6;" v-html="item.excerpt"></div>
        </a>
      </li>
    </ol>
  </section>
</template>
