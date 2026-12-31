<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

interface SearchResultItem {
  url: string;
  title: string;
  excerpt: string;
}

const dialogRef = ref<HTMLDialogElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const query = ref('');
const results = ref<SearchResultItem[]>([]);
const loading = ref(false);
const statusMessage = ref('输入中文、英文、协议名或品牌名称（如 IEPL、光速云、Clash、99元）。');
let pagefindApi: any = null;

async function ensurePagefind() {
  if (pagefindApi) return pagefindApi;
  try {
    const pfPath = '/pagefind/pagefind.js';
    const mod = await import(/* @vite-ignore */ pfPath);
    if (typeof mod.init === 'function') {
      await mod.init();
    }
    pagefindApi = mod;
    return pagefindApi;
  } catch {
    return null;
  }
}

const quickTerms = [
  '机场线路推荐',
  '专线机场值得买吗',
  'IEPL与IPLC的区别',
  '机场晚高峰为什么卡',
  '月付机场与年付机场',
  '机场套餐性价比',
  '机场节点倍率',
  'Clash Verge Rev',
];

function applyQuickTerm(term: string) {
  query.value = term;
  runSearch();
}

async function runSearch() {
  const q = query.value.trim();
  if (!q) {
    results.value = [];
    statusMessage.value = '请输入检索关键词，或点击下方常用核心主题直达。';
    return;
  }
  loading.value = true;
  const pf = await ensurePagefind();
  if (!pf) {
    loading.value = false;
    results.value = [];
    statusMessage.value = 'Pagefind 索引将在 build:preview / search:index 构建后激活；你也可以访问 /search/ 页面或浏览全站专题与五大频道。';
    return;
  }
  try {
    const res = await pf.search(q);
    const slice = res.results.slice(0, 20);
    const items = await Promise.all(slice.map((r: any) => r.data()));
    results.value = items.map((d: any) => ({
      url: d.url,
      title: d.meta?.title || d.url,
      excerpt: d.excerpt || '',
    }));
    statusMessage.value =
      results.value.length > 0
        ? `共找到 ${res.results.length} 条公开页面结果（显示前 ${results.value.length} 条）。`
        : `未找到与「${q}」匹配的公开页面，请尝试更短关键词或检查拼写。`;
  } catch {
    results.value = [];
    statusMessage.value = '检索过程出现异常，请尝试缩短查询词或移除特殊符号。';
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.open,
  async (val) => {
    await nextTick();
    if (val && dialogRef.value && !dialogRef.value.open) {
      dialogRef.value.showModal();
      inputRef.value?.focus();
    } else if (!val && dialogRef.value?.open) {
      dialogRef.value.close();
    }
  }
);

function handleDialogClose() {
  emit('close');
}
</script>

<template>
  <dialog
    ref="dialogRef"
    class="rr-dialog"
    aria-labelledby="rr-search-dialog-title"
    data-pagefind-ignore="all"
    @close="handleDialogClose"
  >
    <div class="rr-dialog-head">
      <h2 id="rr-search-dialog-title" class="rr-dialog-title">站内全文搜索（Pagefind）</h2>
      <button
        type="button"
        class="rr-icon-btn"
        aria-label="关闭搜索窗口"
        @click="emit('close')"
      >
        ✕
      </button>
    </div>
    <div class="rr-dialog-body">
      <form @submit.prevent="runSearch" style="display: flex; gap: 8px; margin-bottom: 12px;">
        <label for="rr-modal-search-input" class="rr-sr-only">搜索本站公开内容</label>
        <input
          id="rr-modal-search-input"
          ref="inputRef"
          v-model="query"
          type="search"
          placeholder="搜索线路、专题、客户端、品牌或术语..."
          style="flex: 1; min-width: 0; min-height: 42px; padding: 8px 12px; border: 1.5px solid #101010; font-size: 15px;"
          @input="runSearch"
        />
        <button type="submit" class="rr-btn rr-btn--primary" style="flex-shrink: 0;">搜索</button>
      </form>

      <div v-if="!query.trim()" style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px;">
        <button
          v-for="t in quickTerms"
          :key="t"
          type="button"
          class="rr-badge"
          style="cursor: pointer; padding: 4px 10px;"
          @click="applyQuickTerm(t)"
        >
          {{ t }}
        </button>
      </div>

      <div role="status" aria-live="polite" style="font-size: 13.5px; color: #555; margin-bottom: 12px;">
        {{ loading ? '正在检索...' : statusMessage }}
      </div>

      <ul v-if="results.length" style="list-style: none; padding: 0; margin: 0;">
        <li
          v-for="item in results"
          :key="item.url"
          style="padding: 12px 0; border-top: 1px solid #BDBDBD;"
        >
          <a
            :href="item.url"
            style="display: block; text-decoration: none; overflow-wrap: break-word; word-break: break-word;"
            @click="emit('close')"
          >
            <div style="font-family: var(--rr-font-heading); font-size: 17px; font-weight: 800; color: #101010; line-height: 1.4; margin-bottom: 4px;">
              {{ item.title }}
            </div>
            <div style="font-size: 12px; color: #950421; margin-bottom: 4px;">{{ item.url }}</div>
            <div style="font-size: 13.5px; color: #444; line-height: 1.6;" v-html="item.excerpt"></div>
          </a>
        </li>
      </ul>

      <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #E5E5E5; font-size: 13px; color: #666; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
        <span>检索范围仅限已获准公开页面，排除原始词库与私有资料。</span>
        <a :href="query.trim() ? `/search/?q=${encodeURIComponent(query.trim())}` : '/search/'" style="color: #950421; text-decoration: underline;" @click="emit('close')">前往完整搜索页 &gt;</a>
      </div>
    </div>
  </dialog>
</template>
