<script setup lang="ts">
import promoData from '@approved/promo-entries.json';

const props = defineProps<{
  brandId: string;
  label?: string;
}>();

const promoEnabled = typeof __RR_PROMO_ENABLED__ !== 'undefined' ? __RR_PROMO_ENABLED__ : true;
const entries = promoData.entries as Record<string, string>;
const registerUrl = promoEnabled ? entries[props.brandId] || '' : '';
</script>

<template>
  <div v-if="registerUrl" style="margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px;">
    <a
      :href="registerUrl"
      target="_blank"
      rel="nofollow sponsored noopener noreferrer"
      class="rr-promo-cta"
      style="text-decoration: none; color: #FFFFFF;"
    >
      <span>{{ label || '前往官方注册入口' }}</span>
      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 5L16 12L9 19" />
      </svg>
    </a>
    <span style="font-size: 12.5px; color: #543238;">
      含推广链接，通过链接注册可能为本站带来佣金（已核验来源哈希；下单前请核对实时条款与优惠排除说明）。
    </span>
  </div>
</template>
