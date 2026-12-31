<script setup lang="ts">
const footerLinks = [
  { label: '关于我们', href: '/about/' },
  { label: '写作原则', href: '/editorial/' },
  { label: '隐私政策', href: '/privacy/' },
  { label: '商业合作', href: '/disclosure/' },
  { label: '联系我们', href: '/contact/' },
  { label: '网站地图', href: '/sitemap/' },
];
</script>

<template>
  <footer class="rr-footer-wrap" data-pagefind-ignore="all">
    <div class="rr-container">
      <div class="rr-footer">
        <div class="rr-footer-left">
          <a href="/" class="rr-footer-brand" aria-label="机场线路首页">
            <img src="/icons/mark.svg" alt="" width="36" height="36" class="rr-footer-mark" />
            <span class="rr-footer-sep" aria-hidden="true"></span>
            <span class="rr-brand-text">
              <span class="rr-footer-name">机场线路</span>
              <span class="rr-footer-domain">jichangxianlu.com</span>
            </span>
          </a>

          <ul class="rr-footer-links" aria-label="页脚链接">
            <li v-for="link in footerLinks" :key="link.href">
              <a :href="link.href">{{ link.label }}</a>
            </li>
          </ul>
        </div>

        <div class="rr-footer-right">
          <div>专注互联网线路研究、评测与使用指南。</div>
          <div class="rr-footer-tg">站长 TG：@XXFF555333（仅用于本站联系与纠错）</div>
        </div>
      </div>
    </div>
  </footer>
</template>
