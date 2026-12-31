<script setup lang="ts">
import { ref, computed } from 'vue';
import brandsRaw from '@approved/brands.json';
import plansRaw from '@approved/plans.json';
import offersRaw from '@approved/offers.json';
import issuesRaw from '@approved/issues.json';
import promoData from '@approved/promo-entries.json';

const promoEnabled = typeof __RR_PROMO_ENABLED__ !== 'undefined' ? __RR_PROMO_ENABLED__ : true;
const promoEntries = (promoData.entries || {}) as Record<string, string>;

const activeTab = ref<'offers' | 'conflicts'>('offers');
const billingMode = ref<'periodic' | 'onetime'>('periodic');
const query = ref('');
const currency = ref('元');
const period = ref('全部');
const onlyRealMonthly = ref(false);
const excludeHistorical = ref(true);
const maxPrice = ref<number | null>(null);
const sortBy = ref<'amountAsc' | 'amountDesc' | 'monthlyAsc' | 'brandId'>('amountAsc');
const pageLimit = ref(60);

const brandMap = new Map(brandsRaw.map((b) => [b.brandId, b]));
const planMap = new Map(plansRaw.map((p) => [p.planRowId, p]));

const enrichedOffers = offersRaw.map((o) => {
  const plan = planMap.get(o.planRowId);
  const brand = plan ? brandMap.get(plan.brandId) : undefined;
  const amountNum = Number(o.amount);
  const monthlyNum = o.monthlyEquivalent ? Number(o.monthlyEquivalent) : null;
  const isRealMonthly = o.period === '月' && o.priceStatus !== 'display_only';
  return {
    ...o,
    amountNum: Number.isNaN(amountNum) ? null : amountNum,
    monthlyNum: monthlyNum !== null && !Number.isNaN(monthlyNum) ? monthlyNum : null,
    isRealMonthly,
    planName: plan?.name || o.planRowId,
    quotaRaw: plan?.quotaRaw || '未知',
    brandId: plan?.brandId || '',
    brandName: brand?.name || '',
    routeTags: brand?.routeTags || [],
    promoEligible: Boolean(brand?.promoEligible && !brand?.nonPromotional),
    isHistorical: plan?.brandId === 'JC-034',
  };
});

// 单币种切换，严禁无汇率依据跨币种混排；周期刷新套餐与按次一次性总量包严格分视图
const currencies = [...new Set(enrichedOffers.map((x) => x.unitRaw).filter(Boolean))];
const periodicPeriods = ['全部', '月', '季', '半年', '年', '两年', '三年'];

const filteredOffers = computed(() => {
  const q = query.value.trim().toLowerCase();
  const list = enrichedOffers.filter((o) => {
    if (excludeHistorical.value && o.isHistorical) return false;
    if (o.unitRaw !== currency.value) return false;
    const isOneTimeOffer = o.period === '次';
    if (billingMode.value === 'onetime' && !isOneTimeOffer) return false;
    if (billingMode.value === 'periodic' && isOneTimeOffer) return false;
    if (billingMode.value === 'periodic') {
      if (onlyRealMonthly.value && !o.isRealMonthly) return false;
      if (!onlyRealMonthly.value && period.value !== '全部' && o.period !== period.value) return false;
    }
    if (maxPrice.value !== null && !Number.isNaN(maxPrice.value) && maxPrice.value > 0) {
      if (o.amountNum === null || o.amountNum > maxPrice.value) return false;
    }
    if (q) {
      const hay = `${o.brandId} ${o.brandName} ${o.planName} ${o.quotaRaw} ${o.routeTags.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...list];
  if (sortBy.value === 'amountAsc') {
    sorted.sort((a, b) => (a.amountNum ?? 999999) - (b.amountNum ?? 999999) || a.offerId.localeCompare(b.offerId));
  } else if (sortBy.value === 'amountDesc') {
    sorted.sort((a, b) => (b.amountNum ?? -1) - (a.amountNum ?? -1) || a.offerId.localeCompare(b.offerId));
  } else if (sortBy.value === 'monthlyAsc') {
    sorted.sort((a, b) => (a.monthlyNum ?? 999999) - (b.monthlyNum ?? 999999) || a.offerId.localeCompare(b.offerId));
  } else {
    sorted.sort((a, b) => a.offerId.localeCompare(b.offerId));
  }
  return sorted;
});

const visibleOffers = computed(() => filteredOffers.value.slice(0, pageLimit.value));

const isolatedPlans = computed(() =>
  plansRaw
    .filter((p) => p.offerCount === 0)
    .map((p) => {
      const brand = brandMap.get(p.brandId);
      const iss = issuesRaw.find((i) => i.subject === p.planRowId);
      return {
        ...p,
        brandName: brand?.name || p.brandId,
        issueReason: iss?.reason || '特殊非标条款已隔离',
        issueResolution: iss?.resolution || '不拆入自动比价，保留原文供核对',
      };
    })
);

function getRegUrl(brandId: string, promoEligible: boolean): string {
  if (!promoEnabled || !promoEligible) return '';
  return promoEntries[brandId] || '';
}

function parseQuotaGb(raw: string): string {
  if (!raw) return '';
  const tbM = /(\d+(?:\.\d+)?)\s*TB/i.exec(raw);
  if (tbM) return String(Math.round(Number(tbM[1]) * 1024));
  const gbM = /(\d+(?:\.\d+)?)\s*GB/i.exec(raw);
  if (gbM) return String(Math.round(Number(gbM[1])));
  return '';
}

function buildCalcHref(o: {
  brandName: string;
  planName: string;
  amount: string | number;
  unitRaw: string;
  period: string;
  quotaRaw: string;
  isRealMonthly: boolean;
  planRowId: string;
}): string {
  const sp = new URLSearchParams();
  sp.set('nameA', `${o.brandName}·${o.planName}`);
  sp.set('priceA', String(o.amount));
  sp.set('currencyA', o.unitRaw === 'USD' ? 'USD' : '元');
  sp.set('periodA', o.period);
  const q = parseQuotaGb(o.quotaRaw);
  if (q) sp.set('quotaA', q);
  const isOneTime = o.period === '次' || /不限时|总计|用完即止/.test(o.quotaRaw);
  sp.set('resetA', isOneTime ? '0' : '1');
  sp.set('singleA', o.isRealMonthly ? '1' : '0');
  sp.set('planRowIdA', o.planRowId);
  return `/tools/cost/?${sp.toString()}`;
}

function resetFilters() {
  billingMode.value = 'periodic';
  query.value = '';
  currency.value = '元';
  period.value = '全部';
  onlyRealMonthly.value = false;
  excludeHistorical.value = true;
  maxPrice.value = null;
  sortBy.value = 'amountAsc';
  pageLimit.value = 60;
}
</script>

<template>
  <section class="rr-panel" aria-labelledby="price-explorer-heading">
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;">
      <h2 id="price-explorer-heading" style="margin: 0; border: none; padding: 0;">全库 716 个报价分支与 16 条隔离记录实时检索</h2>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button
          type="button"
          :class="['rr-btn', activeTab === 'offers' ? 'rr-btn--primary' : '']"
          @click="activeTab = 'offers'"
        >
          可拆价报价库（{{ enrichedOffers.length }}）
        </button>
        <button
          type="button"
          :class="['rr-btn', activeTab === 'conflicts' ? 'rr-btn--primary' : '']"
          @click="activeTab = 'conflicts'"
        >
          双值冲突与非标隔离（{{ isolatedPlans.length }}）
        </button>
      </div>
    </div>

    <div v-if="activeTab === 'offers'">
      <div class="rr-panel rr-panel--tinted" style="margin-top: 0;">
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 12px;">
          <span style="font-size: 13px; font-weight: 700; color: #101010;">计费形态（严禁混排）：</span>
          <button
            type="button"
            :class="['rr-btn', billingMode === 'periodic' ? 'rr-btn--primary' : '']"
            @click="billingMode = 'periodic'; period = '全部';"
          >
            周期刷新套餐（月 / 季 / 半年 / 年）
          </button>
          <button
            type="button"
            :class="['rr-btn', billingMode === 'onetime' ? 'rr-btn--primary' : '']"
            @click="billingMode = 'onetime'; onlyRealMonthly = false; period = '次';"
          >
            一次性总量包（按次）
          </button>
        </div>

        <div class="rr-form-grid">
          <div class="rr-field">
            <label for="pr-q">关键词筛选（品牌 / 套餐名 / 线路标签）</label>
            <input id="pr-q" v-model="query" type="search" placeholder="如：光速云、IEPL、不限时、100GB..." />
          </div>
          <div class="rr-field">
            <label for="pr-cur">原币种（单币种独立核算，严禁无汇率混排）</label>
            <select id="pr-cur" v-model="currency">
              <option v-for="c in currencies" :key="c" :value="c">{{ c === '元' ? '人民币（元）' : c }}</option>
            </select>
          </div>
          <div v-if="billingMode === 'periodic'" class="rr-field">
            <label for="pr-period">付款周期</label>
            <select id="pr-period" v-model="period" :disabled="onlyRealMonthly">
              <option v-for="p in periodicPeriods" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="pr-max">首付金额上限（留空不限）</label>
            <input id="pr-max" v-model.number="maxPrice" type="number" step="1" placeholder="例如：100" />
          </div>
          <div class="rr-field">
            <label for="pr-sort">客观排序</label>
            <select id="pr-sort" v-model="sortBy">
              <option value="amountAsc">按实际首付（低到高）</option>
              <option value="amountDesc">按实际首付（高到低）</option>
              <option v-if="billingMode === 'periodic'" value="monthlyAsc">按折算月均（低到高，不含按次）</option>
              <option value="brandId">按品牌编号顺序</option>
            </select>
          </div>
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 16px; align-items: center; justify-content: space-between; margin-top: 12px; font-size: 13.5px;">
          <div style="display: flex; flex-wrap: wrap; gap: 16px;">
            <label v-if="billingMode === 'periodic'">
              <input v-model="onlyRealMonthly" type="checkbox" />
              <strong>仅看具备单月购买资格</strong>（严格排除年付 96/99 元等折算月均）
            </label>
            <label>
              <input v-model="excludeHistorical" type="checkbox" />
              排除 JC-034 历史资料行（18 行）
            </label>
          </div>
          <button type="button" class="rr-btn" @click="resetFilters">重置条件</button>
        </div>

        <p style="font-size: 13px; color: #555; margin: 10px 0 0;">
          当前匹配 <strong>{{ filteredOffers.length }}</strong> 条报价（显示前 {{ visibleOffers.length }} 条；原批次资料确认日 2026-12-27；全部品牌实测状态均为「未测试」）。
        </p>
        <p v-if="promoEnabled" style="font-size: 12.5px; color: #543238; background: #FBE7EA; border-left: 3px solid #950421; padding: 8px 12px; margin: 10px 0 0;">
          <strong>商业披露：</strong>表格「入口」列中 34 家推广资格组（JC-001 至 JC-034）的注册按钮<strong>含推广链接，通过链接注册可能为本站带来佣金</strong>；所有排序、单月资格筛选与 45 家非推广品牌（无外链导流）均保持完全中立，详见 <a href="/disclosure/" style="color: #950421; text-decoration: underline;">商业合作披露</a>。
        </p>
      </div>

      <div class="rr-table-scroll" tabindex="0" role="region" aria-label="报价分支筛选结果表">
        <table class="rr-route-table" style="font-size: 13.5px;">
          <thead>
            <tr>
              <th scope="col">品牌与套餐</th>
              <th scope="col">标示首付 / 周期</th>
              <th scope="col">折算月均</th>
              <th scope="col">单月资格</th>
              <th scope="col">原始流量额度</th>
              <th scope="col">线路原文标签</th>
              <th scope="col" style="text-align: center;">入口</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in visibleOffers" :key="o.offerId">
              <th scope="row" style="font-size: 14px;">
                <div><code>{{ o.brandId }}</code> {{ o.brandName }}</div>
                <div style="font-family: var(--rr-font-body); font-size: 12.5px; font-weight: 400; color: #333;">{{ o.planName }}</div>
              </th>
              <td style="white-space: nowrap;">
                <strong>{{ o.amount }} {{ o.unitRaw }}</strong> / {{ o.period }}
                <div v-if="o.priceStatus === 'display_only'" style="font-size: 11px; color: #950421;">定制展示价</div>
              </td>
              <td style="white-space: nowrap;">{{ o.monthlyEquivalent ? `${o.monthlyEquivalent} ${o.unitRaw}/月` : '不换算' }}</td>
              <td style="white-space: nowrap;">{{ o.isRealMonthly ? '是' : '否' }}</td>
              <td>{{ o.quotaRaw }}</td>
              <td>{{ o.routeTags.join('、') }}</td>
              <td style="text-align: center; white-space: nowrap;">
                <div style="display: flex; flex-direction: column; align-items: center; gap: 4px;">
                  <a
                    v-if="getRegUrl(o.brandId, o.promoEligible)"
                    :href="getRegUrl(o.brandId, o.promoEligible)"
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    style="color: #950421; font-weight: 700; text-decoration: underline;"
                  >
                    {{ o.brandName }} 注册
                  </a>
                  <a v-else :href="`/brands/#${o.brandId.toLowerCase()}`" style="color: #555; text-decoration: underline;">{{ o.brandName }} 档案</a>
                  <a
                    :href="buildCalcHref(o)"
                    :aria-label="`将${o.brandName}${o.planName}代入专线价值计算器精算`"
                    style="font-size: 12px; color: #333; text-decoration: underline;"
                  >
                    代入精算
                  </a>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="filteredOffers.length > visibleOffers.length" style="margin-top: 14px; text-align: center;">
        <button type="button" class="rr-btn" @click="pageLimit += 80">
          加载更多报价（剩余 {{ filteredOffers.length - visibleOffers.length }} 条）
        </button>
      </div>
    </div>

    <div v-else>
      <p style="font-size: 14px; color: #444; margin-top: 0;">
        以下 <strong>{{ isolatedPlans.length }}</strong> 条原始套餐行（14 条双值冲突 + 1 条补差 <code>JC-017-P07</code> + 1 条免费资格 <code>JC-015-P07</code>）按数据治理纪律保持 <code>offerCount = 0</code>，保留原始文本字段供人工核对，严禁自动取低价或高额度参与比价。
      </p>
      <div class="rr-table-scroll" tabindex="0" role="region" aria-label="双值冲突与非标隔离表">
        <table class="rr-route-table" style="font-size: 13.5px;">
          <thead>
            <tr>
              <th scope="col">套餐编号与品牌</th>
              <th scope="col">原始标价字段（原样保留）</th>
              <th scope="col">原始流量字段（原样保留）</th>
              <th scope="col">隔离原因与处置口径</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in isolatedPlans" :key="p.planRowId">
              <th scope="row" style="font-size: 13.5px;">
                <div><code>{{ p.planRowId }}</code></div>
                <div>{{ p.brandName }} · {{ p.name }}</div>
              </th>
              <td>{{ p.priceRaw }}</td>
              <td>{{ p.quotaRaw }}</td>
              <td style="text-align: left;">
                <strong>{{ p.issueReason }}</strong>
                <div style="font-size: 12.5px; color: #555; margin-top: 3px;">{{ p.issueResolution }}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
