<script setup lang="ts">
import { ref, computed } from 'vue';
import brandsRaw from '@approved/brands.json';
import plansRaw from '@approved/plans.json';
import offersRaw from '@approved/offers.json';
import issuesRaw from '@approved/issues.json';
import promoData from '@approved/promo-entries.json';
import { sortBrandsObjectively } from '@lib/domain';

const promoEnabled = typeof __RR_PROMO_ENABLED__ !== 'undefined' ? __RR_PROMO_ENABLED__ : true;
const promoEntries = (promoData.entries || {}) as Record<string, string>;

const query = ref('');
const selectedRoute = ref('全部');
const selectedPeriod = ref('全部');
const selectedGroup = ref('全部');
const sortBy = ref<'brandId' | 'planCountDesc' | 'name'>('brandId');
const expandedBrandId = ref<string | null>(null);

const routeOptions = ['全部', 'IEPL', 'IPLC', 'BGP', '直连', '中转', '资料未标注'];
const periodOptions = ['全部', '月', '季', '半年', '年', '次'];

const plansByBrand = new Map<string, typeof plansRaw>();
for (const p of plansRaw) {
  if (!plansByBrand.has(p.brandId)) plansByBrand.set(p.brandId, []);
  plansByBrand.get(p.brandId)!.push(p);
}

const offersByPlan = new Map<string, typeof offersRaw>();
for (const o of offersRaw) {
  if (!offersByPlan.has(o.planRowId)) offersByPlan.set(o.planRowId, []);
  offersByPlan.get(o.planRowId)!.push(o);
}

const filteredBrands = computed(() => {
  const q = query.value.trim().toLowerCase();
  const base = brandsRaw.filter((b) => {
    if (q) {
      const hay = `${b.brandId} ${b.name} ${b.researchTopic} ${b.routeTags.join(' ')} ${b.summary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (selectedRoute.value !== '全部' && !b.routeTags.includes(selectedRoute.value)) return false;
    if (selectedPeriod.value !== '全部' && !b.periods.includes(selectedPeriod.value)) return false;
    if (selectedGroup.value === '推广资料组' && !b.promoEligible) return false;
    if (selectedGroup.value === '中立收录组' && !b.nonPromotional) return false;
    if (selectedGroup.value === '含冲突待补证' && b.conflictPlanCount === 0) return false;
    return true;
  });
  return sortBrandsObjectively(base, sortBy.value, false);
});

function getRegisterUrl(b: { brandId: string; promoEligible: boolean; nonPromotional: boolean }): string {
  if (!promoEnabled || !b.promoEligible || b.nonPromotional) return '';
  return promoEntries[b.brandId] || '';
}

function toggleDetail(brandId: string) {
  expandedBrandId.value = expandedBrandId.value === brandId ? null : brandId;
}

function getBrandPlans(brandId: string) {
  return (plansByBrand.get(brandId) || []).map((p) => ({
    ...p,
    offers: offersByPlan.get(p.planRowId) || [],
  }));
}

function getBrandIssues(brandId: string) {
  return issuesRaw.filter((i) => i.subject === brandId || i.subject.startsWith(`${brandId}-`));
}

function buildPlanCalcHref(brandName: string, p: any): string {
  const first = p.offers?.[0];
  if (!first) return '/tools/cost/';
  const sp = new URLSearchParams();
  sp.set('nameA', `${brandName}·${p.name}`);
  sp.set('priceA', String(first.amount));
  sp.set('currencyA', first.unitRaw === 'USD' ? 'USD' : '元');
  sp.set('periodA', first.period);
  const tbM = /(\d+(?:\.\d+)?)\s*TB/i.exec(p.quotaRaw || '');
  const gbM = /(\d+(?:\.\d+)?)\s*GB/i.exec(p.quotaRaw || '');
  if (tbM) sp.set('quotaA', String(Math.round(Number(tbM[1]) * 1024)));
  else if (gbM) sp.set('quotaA', String(Math.round(Number(gbM[1]))));
  const isOneTime = first.period === '次' || /不限时|总计|用完即止/.test(p.quotaRaw || '');
  sp.set('resetA', isOneTime ? '0' : '1');
  sp.set('singleA', first.period === '月' ? '1' : '0');
  sp.set('planRowIdA', p.planRowId);
  return `/tools/cost/?${sp.toString()}`;
}

function resetFilters() {
  query.value = '';
  selectedRoute.value = '全部';
  selectedPeriod.value = '全部';
  selectedGroup.value = '全部';
  sortBy.value = 'brandId';
  expandedBrandId.value = null;
}
</script>

<template>
  <section aria-labelledby="brand-explorer-heading">
    <div class="rr-panel rr-panel--tinted">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
        <h2 id="brand-explorer-heading" style="margin: 0; border: none; padding: 0;">79 家品牌中立资料检索与套餐展开核对</h2>
        <button type="button" class="rr-btn" @click="resetFilters">重置筛选</button>
      </div>
      <div class="rr-form-grid">
        <div class="rr-field">
          <label for="br-q">搜索品牌名 / 编号 / 主题</label>
          <input id="br-q" v-model="query" type="search" placeholder="如：光速云、JC-001、IEPL、不限时..." />
        </div>
        <div class="rr-field">
          <label for="br-route">原文线路标签（非实测结论）</label>
          <select id="br-route" v-model="selectedRoute">
            <option v-for="opt in routeOptions" :key="opt" :value="opt">{{ opt }}</option>
          </select>
        </div>
        <div class="rr-field">
          <label for="br-period">资料可拆付款周期</label>
          <select id="br-period" v-model="selectedPeriod">
            <option v-for="opt in periodOptions" :key="opt" :value="opt">{{ opt }}</option>
          </select>
        </div>
        <div class="rr-field">
          <label for="br-grp">资料来源分组</label>
          <select id="br-grp" v-model="selectedGroup">
            <option value="全部">全部（79 家）</option>
            <option value="推广资料组">已开放注册入口（34 家推广资格组）</option>
            <option value="中立收录组">非推广中立收录组（45 家，无注册导流）</option>
            <option value="含冲突待补证">含双值冲突待补证</option>
          </select>
        </div>
        <div class="rr-field">
          <label for="br-sort">客观排序（不受商业展示影响）</label>
          <select id="br-sort" v-model="sortBy">
            <option value="brandId">按原始编号（JC-001 至 JC-079）</option>
            <option value="planCountDesc">按收录套餐行数（多到少）</option>
            <option value="name">按品牌中文拼音</option>
          </select>
        </div>
      </div>
      <p style="font-size: 13px; color: #555; margin: 12px 0 0;">
        当前匹配 <strong>{{ filteredBrands.length }}</strong> / 79 家品牌（资料确认日 2026-12-27；全部品牌独立实测状态均为「未测试」；点击任意品牌的「展开套餐明细」即可查看对应原始套餐行、折算月均与冲突标注）。
        <span v-if="promoEnabled">
          商业披露：标有「注册入口」的 34 家推广资格组（JC-001 至 JC-034）经来源哈希核验，含推广链接，通过链接注册可能为本站带来佣金；排序与参数保持中立，45 家非推广品牌（JC-035 至 JC-079）不设注册导流。
        </span>
      </p>
    </div>

    <div class="rr-table-scroll" tabindex="0" role="region" aria-label="79家品牌资料总表">
      <table class="rr-route-table" style="font-size: 14px;">
        <thead>
          <tr>
            <th scope="col">编号</th>
            <th scope="col">品牌名称</th>
            <th scope="col">原文线路标签</th>
            <th scope="col">套餐 / 报价</th>
            <th scope="col">付款周期</th>
            <th scope="col">资料去向与状态</th>
            <th scope="col" style="text-align: center; white-space: nowrap;">档案 / 注册入口</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="b in filteredBrands" :key="b.brandId">
            <tr :id="b.brandId.toLowerCase()">
              <td><code>{{ b.brandId }}</code></td>
              <th scope="row" style="font-size: 15px;">
                <a v-if="b.hasDedicatedPage" :href="b.candidatePath">{{ b.name }}</a>
                <span v-else>{{ b.name }}</span>
                <div style="font-family: var(--rr-font-body); font-size: 12px; font-weight: 400; color: #666; margin-top: 2px;">
                  {{ b.researchTopic }}
                </div>
                <button
                  type="button"
                  :aria-expanded="expandedBrandId === b.brandId ? 'true' : 'false'"
                  style="margin-top: 6px; border: 1px solid #BDBDBD; background: #FFFFFF; color: #101010; font-size: 12px; padding: 3px 8px; cursor: pointer;"
                  @click="toggleDetail(b.brandId)"
                >
                  {{ expandedBrandId === b.brandId ? '收起套餐明细 ▲' : `展开 ${b.planRowCount} 条套餐明细 ▼` }}
                </button>
              </th>
              <td>
                <span v-for="tag in b.routeTags" :key="tag" class="rr-badge" style="margin: 0 4px 4px 0;">{{ tag }}</span>
                <div style="font-size: 11.5px; color: #666;">{{ b.routeEvidenceTier }}</div>
              </td>
              <td>
                {{ b.planRowCount }} 行 / {{ b.offerCount }} 报价
                <div v-if="b.conflictPlanCount > 0" style="font-size: 11.5px; color: #950421; font-weight: 600;">
                  含 {{ b.conflictPlanCount }} 条双值冲突隔离
                </div>
              </td>
              <td>{{ b.periods.length ? b.periods.join('、') : '待确认' }}</td>
              <td>
                <span class="rr-badge rr-badge--muted">{{ b.disposition }}</span>
                <div style="font-size: 11.5px; color: #666; margin-top: 2px;">
                  {{ b.nonPromotional ? '非推广中立收录' : (getRegisterUrl(b) ? '推广资料组（含推广链接）' : '推广资料组（未启用外链）') }} · 未测试
                </div>
              </td>
              <td style="text-align: center; white-space: nowrap;">
                <div style="display: flex; flex-direction: column; align-items: center; gap: 6px;">
                  <a v-if="b.hasDedicatedPage" :href="b.candidatePath" style="color: #101010; font-weight: 700; text-decoration: underline;">
                    查看主档 &gt;
                  </a>
                  <a
                    v-if="getRegisterUrl(b)"
                    :href="getRegisterUrl(b)"
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    class="rr-promo-cta"
                    style="padding: 5px 12px; font-size: 13px; text-decoration: none; color: #FFFFFF;"
                  >
                    注册入口 &gt;
                  </a>
                  <span v-if="b.brandId === 'JC-034' && getRegisterUrl(b)" style="font-size: 11px; color: #666;">
                    历史资料，需核在售
                  </span>
                  <span v-if="!b.hasDedicatedPage && !getRegisterUrl(b)" style="color: #666; font-size: 12.5px;">
                    目录收录
                  </span>
                </div>
              </td>
            </tr>

            <!-- Expandable Brand Plan & Issue Detail Row -->
            <tr v-if="expandedBrandId === b.brandId" style="background: #FAFAFA;">
              <td colspan="7" style="padding: 16px 18px; text-align: left;">
                <div style="display: grid; gap: 10px;">
                  <div v-if="b.summary" style="font-size: 13.5px; color: #222;"><strong>核心摘要：</strong>{{ b.summary }}</div>
                  <div v-if="b.routeExcerpt" style="font-size: 13px; color: #444;"><strong>线路与协议摘录（仅来源记录，未实测）：</strong>{{ b.routeExcerpt }}</div>
                  <div v-if="b.deviceExcerpt" style="font-size: 13px; color: #444;"><strong>设备与倍率摘录：</strong>{{ b.deviceExcerpt }}</div>
                  <div v-if="b.regionExcerpt" style="font-size: 13px; color: #444;"><strong>地区摘录：</strong>{{ b.regionExcerpt }}</div>

                  <div v-if="getBrandIssues(b.brandId).length > 0" class="rr-panel rr-panel--notice" style="margin: 4px 0; padding: 10px 14px; font-size: 13px;">
                    <strong>冲突与特殊规则提醒（共 {{ getBrandIssues(b.brandId).length }} 项）：</strong>
                    <ul style="margin: 6px 0 0; padding-left: 18px;">
                      <li v-for="iss in getBrandIssues(b.brandId)" :key="iss.issueId">
                        <code>{{ iss.subject }}</code>：{{ iss.reason }}（{{ iss.resolution || '保留原文待核实' }}）
                      </li>
                    </ul>
                  </div>

                  <table class="rr-route-table" style="font-size: 13px; background: #FFFFFF; border: 1px solid #BDBDBD;">
                    <thead>
                      <tr>
                        <th scope="col">套餐行编号</th>
                        <th scope="col">套餐名称</th>
                        <th scope="col">原始标价</th>
                        <th scope="col">原始流量额度</th>
                        <th scope="col" style="text-align: left;">报价拆解与状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-for="p in getBrandPlans(b.brandId)" :key="p.planRowId">
                        <td><code>{{ p.planRowId }}</code></td>
                        <th scope="row" style="font-size: 13px;">{{ p.name }}</th>
                        <td>{{ p.priceRaw }}</td>
                        <td>{{ p.quotaRaw }}</td>
                        <td style="text-align: left;">
                          <span v-if="p.offerCount === 0" style="color: #950421; font-weight: 600;">已隔离（不自动拆价：{{ p.factStatus }}）</span>
                          <span v-else>
                            {{ p.offers.map((o) => `${o.amount}${o.unitRaw}/${o.period}${o.monthlyEquivalent ? `（折合${o.monthlyEquivalent}${o.unitRaw}/月）` : ''}`).join('；') }}
                            <a
                              :href="buildPlanCalcHref(b.name, p)"
                              style="margin-left: 8px; color: #950421; text-decoration: underline; white-space: nowrap;"
                            >
                              代入精算 &gt;
                            </a>
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
  </section>
</template>
