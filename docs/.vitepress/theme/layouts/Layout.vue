<script setup lang="ts">
import { useData } from 'vitepress';
import SiteHeader from '../components/SiteHeader.vue';
import SiteFooter from '../components/SiteFooter.vue';
import HomeLayout from './HomeLayout.vue';
import DocLayout from './DocLayout.vue';

const { frontmatter, page } = useData();
</script>

<template>
  <div class="rr-shell">
    <SiteHeader />
    <main v-if="page.isNotFound" id="main-content" class="rr-container rr-page">
      <header class="rr-page-header">
        <div class="rr-eyebrow">
          <span class="rr-eyebrow-badge">HTTP 404</span>
          <span class="rr-eyebrow-line" aria-hidden="true"></span>
        </div>
        <h1 class="rr-page-title">页面不存在或路径已变更</h1>
        <p class="rr-page-deck">
          你访问的地址在机场线路（jichangxianlu.com）当前静态产物中不存在。请检查网址拼写，或从下方核心入口继续浏览。
        </p>
      </header>
      <div class="rr-panel">
        <p><strong>建议前往：</strong></p>
        <ul>
          <li><a href="/" style="color: #950421; text-decoration: underline;">返回首页（机场线路）</a></li>
          <li><a href="/guides/airport-lines/" style="color: #950421; text-decoration: underline;">选购指南（直连、中转、IEPL、IPLC、BGP 完整指南）</a></li>
          <li><a href="/tools/check/" style="color: #950421; text-decoration: underline;">线路证据核对表</a></li>
          <li><a href="/brands/" style="color: #950421; text-decoration: underline;">机场品牌库（79 家资料档案）</a></li>
          <li><a href="/sitemap/" style="color: #950421; text-decoration: underline;">HTML 网站地图</a></li>
        </ul>
      </div>
    </main>
    <HomeLayout v-else-if="frontmatter.layout === 'home'" />
    <DocLayout v-else />
    <SiteFooter />
  </div>
</template>
