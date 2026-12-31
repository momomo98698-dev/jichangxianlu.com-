<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useData, useRoute } from 'vitepress';

const { frontmatter, page } = useData();
const route = useRoute();
const activeSlug = ref('');
const showBackTop = ref(false);
let observer: IntersectionObserver | null = null;

function setupScrollSpy() {
  if (typeof window === 'undefined') return;
  if (observer) {
    observer.disconnect();
    observer = null;
  }
  const headingEls = Array.from(document.querySelectorAll('article.rr-prose h2[id], #page-faq-heading')) as HTMLElement[];
  if (!headingEls.length) {
    activeSlug.value = '';
    return;
  }
  activeSlug.value = headingEls[0].id;
  observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0 && visible[0].target.id) {
        activeSlug.value = visible[0].target.id;
      }
    },
    { rootMargin: '-84px 0px -68% 0px', threshold: 0 }
  );
  for (const el of headingEls) observer.observe(el);
}

function handleScroll() {
  if (typeof window !== 'undefined') {
    showBackTop.value = window.scrollY > 420;
  }
}

function scrollToTop() {
  if (typeof window === 'undefined') return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
}

onMounted(() => {
  nextTick(setupScrollSpy);
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();
});

watch(
  () => route.path,
  () => {
    nextTick(setupScrollSpy);
  }
);

onUnmounted(() => {
  if (observer) observer.disconnect();
  if (typeof window !== 'undefined') window.removeEventListener('scroll', handleScroll);
});

const breadcrumbs = computed(() => {
  if (Array.isArray(frontmatter.value.breadcrumbs)) {
    return frontmatter.value.breadcrumbs as Array<{ name: string; path: string }>;
  }
  return [
    { name: '首页', path: '/' },
    { name: frontmatter.value.h1 || page.value.title || '页面', path: '' },
  ];
});

const headers = computed(() => {
  return (page.value.headers || []).filter((h: any) => h.level === 2);
});

const showToc = computed(() => {
  return frontmatter.value.toc !== false && headers.value.length >= 3;
});

const faqs = computed(() => {
  return Array.isArray(frontmatter.value.faq)
    ? (frontmatter.value.faq as Array<{ q: string; a: string }>)
    : [];
});

const isWide = computed(() => frontmatter.value.wide === true);
</script>

<template>
  <main id="main-content" :class="['rr-container', 'rr-page', !showToc && !isWide ? 'rr-page--single' : '']">
    <nav class="rr-breadcrumb" aria-label="面包屑导航" data-pagefind-ignore="all">
      <template v-for="(bc, idx) in breadcrumbs" :key="bc.name + idx">
        <a v-if="bc.path && idx < breadcrumbs.length - 1" :href="bc.path">{{ bc.name }}</a>
        <span v-else aria-current="page">{{ bc.name }}</span>
        <span v-if="idx < breadcrumbs.length - 1" aria-hidden="true">/</span>
      </template>
    </nav>

    <header class="rr-page-header">
      <div v-if="frontmatter.category" class="rr-eyebrow">
        <span class="rr-eyebrow-badge">{{ frontmatter.category }}</span>
        <span class="rr-eyebrow-line" aria-hidden="true"></span>
      </div>
      <h1 class="rr-page-title">{{ frontmatter.h1 || page.title }}</h1>
      <p v-if="frontmatter.deck || frontmatter.description" :class="['rr-page-deck', isWide ? 'rr-page-deck--wide' : '']">
        {{ frontmatter.deck || frontmatter.description }}
      </p>
      <div class="rr-page-meta">
        <span v-if="frontmatter.dateModified" class="rr-meta-tag">
          更新日期：{{ frontmatter.dateModified }}
        </span>
        <span v-if="frontmatter.confirmedOn" class="rr-meta-tag">
          资料确认日：{{ frontmatter.confirmedOn }}
        </span>
        <span v-if="frontmatter.testStatus" class="rr-meta-tag">
          实测状态：{{ frontmatter.testStatus }}
        </span>
        <span v-if="frontmatter.grade" class="rr-meta-tag">
          深度等级：{{ frontmatter.grade }}
        </span>
        <span v-if="frontmatter.answerId" class="rr-meta-tag rr-meta-tag--mono">
          {{ frontmatter.answerId }}
        </span>
      </div>
    </header>

    <nav v-if="showToc && isWide" class="rr-toc-inline" aria-label="本页章节目录" data-toc="true" data-pagefind-ignore="all">
      <span class="rr-toc-inline-label">本页目录</span>
      <ul class="rr-toc-inline-list">
        <li v-for="h in headers" :key="h.slug">
          <a :href="'#' + h.slug">{{ h.title }}</a>
        </li>
        <li v-if="faqs.length > 0">
          <a href="#page-faq-heading">常见问题与核对口径</a>
        </li>
      </ul>
    </nav>

    <div :class="['rr-page-grid', showToc && !isWide ? 'rr-page-grid--with-toc' : '']">
      <article :class="['rr-prose', isWide ? 'rr-prose--wide' : '']">
        <Content />

        <section v-if="faqs.length > 0" class="rr-faq-section" aria-labelledby="page-faq-heading">
          <h2 id="page-faq-heading">常见问题与核对口径</h2>
          <div v-for="(item, idx) in faqs" :key="idx" class="rr-faq-item">
            <h3 class="rr-faq-q" data-faq-question="true">{{ item.q }}</h3>
            <p class="rr-faq-a">{{ item.a }}</p>
          </div>
        </section>
      </article>

      <aside v-if="showToc && !isWide" class="rr-toc-rail" aria-label="本页章节目录与快捷核对" data-toc="true" data-pagefind-ignore="all">
        <nav class="rr-toc-box" aria-label="本页目录">
          <div class="rr-toc-title">本页目录</div>
          <ul class="rr-toc-list">
            <li v-for="h in headers" :key="h.slug">
              <a :href="'#' + h.slug" :class="{ 'is-active': activeSlug === h.slug }">{{ h.title }}</a>
            </li>
            <li v-if="faqs.length > 0">
              <a href="#page-faq-heading" :class="{ 'is-active': activeSlug === 'page-faq-heading' }">常见问题与核对口径</a>
            </li>
          </ul>
        </nav>

        <div class="rr-toc-quick">
          <div class="rr-toc-quick-title">快捷核对入口</div>
          <ul class="rr-toc-quick-list">
            <li><a href="/guides/airport-lines/">万字核心选购指南</a></li>
            <li><a href="/tools/check/">线路证据核对表</a></li>
            <li><a href="/tools/cost/">专线价值计算器</a></li>
            <li><a href="/prices/">716 报价资料库</a></li>
            <li><a href="#main-content">返回本页顶部 ↑</a></li>
          </ul>
        </div>
      </aside>
    </div>

    <button
      v-if="showBackTop"
      type="button"
      class="rr-back-top"
      aria-label="返回页面顶部"
      data-pagefind-ignore="all"
      @click="scrollToTop"
    >
      ↑ 顶部
    </button>
  </main>
</template>
