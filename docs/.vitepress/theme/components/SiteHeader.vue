<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vitepress';
import SearchModal from './SearchModal.vue';

const route = useRoute();
const searchOpen = ref(false);
const mobileMenuRef = ref<HTMLDialogElement | null>(null);

const navItems = [
  { label: '客户端大全', href: '/clients/' },
  { label: '机场品牌库', href: '/brands/' },
  { label: '免费资源', href: '/free/' },
  { label: '软件与教程', href: '/software/' },
  { label: 'AI 工具', href: '/ai/' },
];

function isActive(href: string): boolean {
  return route.path.startsWith(href);
}

function openSearch() {
  searchOpen.value = true;
}

function openMobileMenu() {
  if (mobileMenuRef.value && !mobileMenuRef.value.open) {
    mobileMenuRef.value.showModal();
  }
}

function closeMobileMenu() {
  if (mobileMenuRef.value?.open) {
    mobileMenuRef.value.close();
  }
}

function handleKeyShortcut(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    searchOpen.value = true;
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyShortcut);
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyShortcut);
});
</script>

<template>
  <header class="rr-header-wrap" data-pagefind-ignore="all">
    <a href="#main-content" class="rr-skip-link">跳至正文内容</a>
    <div class="rr-container">
      <div class="rr-header">
        <a href="/" class="rr-brand" aria-label="机场线路 jichangxianlu.com 首页">
          <img
            src="/icons/mark.svg"
            alt=""
            width="52"
            height="52"
            class="rr-brand-mark"
          />
          <span class="rr-brand-sep" aria-hidden="true"></span>
          <span class="rr-brand-text">
            <span class="rr-brand-name">机场线路</span>
            <span class="rr-brand-domain">jichangxianlu.com</span>
          </span>
        </a>

        <nav class="rr-desktop-nav" aria-label="全站主导航">
          <a
            v-for="item in navItems"
            :key="item.href"
            :href="item.href"
            :aria-current="isActive(item.href) ? 'page' : undefined"
          >
            {{ item.label }}
          </a>
        </nav>

        <div class="rr-desktop-actions">
          <button
            type="button"
            class="rr-search-btn"
            aria-label="打开全站搜索"
            aria-haspopup="dialog"
            title="打开站内搜索（快捷键 ⌘K / Ctrl+K）"
            @click="openSearch"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17 17L22 22 M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11" />
            </svg>
            <span>搜索</span>
          </button>
          <span class="rr-action-pipe" aria-hidden="true"></span>
          <a href="/tools/check/" class="rr-check-link">证据核对表</a>
        </div>

        <div class="rr-mobile-actions">
          <button
            type="button"
            class="rr-icon-btn"
            aria-label="打开站内搜索"
            aria-haspopup="dialog"
            @click="openSearch"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M17 17L22 22 M19 11A8 8 0 1 1 3 11A8 8 0 1 1 19 11" />
            </svg>
          </button>
          <button
            type="button"
            class="rr-icon-btn"
            aria-label="打开频道导航菜单"
            aria-haspopup="dialog"
            @click="openMobileMenu"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 5H21 M3 12H21 M3 19H21" />
            </svg>
          </button>
        </div>
      </div>
    </div>

    <SearchModal :open="searchOpen" @close="searchOpen = false" />

    <dialog ref="mobileMenuRef" class="rr-dialog" aria-labelledby="mobile-nav-title">
      <div class="rr-dialog-head">
        <h2 id="mobile-nav-title" class="rr-dialog-title">站点导航</h2>
        <button type="button" class="rr-icon-btn" aria-label="关闭导航菜单" @click="closeMobileMenu">
          ✕
        </button>
      </div>
      <div class="rr-dialog-body">
        <nav aria-label="移动端主导航">
          <ul style="list-style: none; padding: 0; margin: 0;">
            <li v-for="item in navItems" :key="item.href" style="border-bottom: 1px solid #BDBDBD;">
              <a
                :href="item.href"
                style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600; font-size: 16px;"
                @click="closeMobileMenu"
              >
                <span>{{ item.label }}</span>
                <span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li style="border-bottom: 1px solid #BDBDBD;">
              <a href="/guides/airport-lines/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>选购指南（万字支柱）</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li style="border-bottom: 1px solid #BDBDBD;">
              <a href="/prices/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>套餐价格资料</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li style="border-bottom: 1px solid #BDBDBD;">
              <a href="/methodology/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>评测方法</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li style="border-bottom: 1px solid #BDBDBD;">
              <a href="/tools/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>原创工具箱（核对表/费用试算/晚高峰记录）</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li style="border-bottom: 1px solid #BDBDBD;">
              <a href="/research/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>原创研究与复算</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
            <li>
              <a href="/search/" style="display: flex; align-items: center; justify-content: space-between; min-height: 48px; font-weight: 600;" @click="closeMobileMenu">
                <span>完整站内搜索页</span><span style="color: #950421;">&gt;</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </dialog>
  </header>
</template>
