<script setup lang="ts">
import { reactive, computed, ref, onMounted } from 'vue';
import {
  comparePlans,
  calculateBilledTraffic,
  type BillingPeriod,
  type PlanCostInput,
} from '@lib/domain';

const periods: BillingPeriod[] = ['月', '季', '半年', '年', '两年', '三年', '次', '天', '未知'];
const prefillNotice = ref('');
const copiedHint = ref('');

function makeDefaultA(): PlanCostInput {
  return {
    label: '方案 A（如年付轻量B版）',
    initialPrice: 99,
    currency: '元',
    period: '年',
    quotaGb: 69,
    recurringReset: true,
    multiplier: 1,
    expectedMonthlyGb: 40,
    expectedMonths: 12,
    alreadyBilled: false,
    supportsSingleMonth: false,
    couponStatus: 'none',
    couponCode: '',
    couponDiscountRate: 1,
    planRowId: 'JC-001-P02',
    hasConflict: false,
  };
}

function makeDefaultB(): PlanCostInput {
  return {
    label: '方案 B（如一次性总量包）',
    initialPrice: 147,
    currency: '元',
    period: '次',
    quotaGb: 247,
    recurringReset: false,
    multiplier: 1,
    expectedMonthlyGb: 40,
    expectedMonths: 12,
    alreadyBilled: false,
    supportsSingleMonth: false,
    couponStatus: 'none',
    couponCode: '',
    couponDiscountRate: 1,
    planRowId: 'JC-001-P01',
    hasConflict: false,
  };
}

const planA = reactive<PlanCostInput>(makeDefaultA());
const planB = reactive<PlanCostInput>(makeDefaultB());

const comparison = computed(() => comparePlans(planA, planB));

// 独立模块 C：流量倍率换算
const multTraffic = ref<number | null>(10);
const multRate = ref<number | null>(2);
const multAlreadyBilled = ref<boolean>(false);

const multResult = computed(() =>
  calculateBilledTraffic({
    trafficGb: multTraffic.value,
    multiplier: multRate.value,
    alreadyBilled: multAlreadyBilled.value,
  })
);

function loadAnnualVsVolumeSample() {
  Object.assign(planA, makeDefaultA());
  Object.assign(planB, makeDefaultB());
}

function loadMonthlyVsAnnualSample() {
  Object.assign(planA, {
    label: '方案 A（年付96元，无单月购）',
    initialPrice: 96,
    currency: '元',
    period: '年',
    quotaGb: 100,
    recurringReset: true,
    multiplier: 1,
    expectedMonthlyGb: 50,
    expectedMonths: 4,
    alreadyBilled: false,
    supportsSingleMonth: false,
    couponStatus: 'none',
    couponCode: '',
    planRowId: '',
    hasConflict: false,
  });
  Object.assign(planB, {
    label: '方案 B（常规月付 25元/月）',
    initialPrice: 25,
    currency: '元',
    period: '月',
    quotaGb: 168,
    recurringReset: true,
    multiplier: 1,
    expectedMonthlyGb: 50,
    expectedMonths: 4,
    alreadyBilled: false,
    supportsSingleMonth: true,
    couponStatus: 'none',
    couponCode: '',
    planRowId: 'JC-001-P03',
    hasConflict: false,
  });
}

function clearAll() {
  prefillNotice.value = '';
  Object.assign(planA, {
    ...makeDefaultA(),
    initialPrice: null,
    quotaGb: null,
    expectedMonthlyGb: null,
    expectedMonths: null,
    planRowId: '',
  });
  Object.assign(planB, {
    ...makeDefaultB(),
    initialPrice: null,
    quotaGb: null,
    expectedMonthlyGb: null,
    expectedMonths: null,
    planRowId: '',
  });
}

function applyQueryPlan(sp: URLSearchParams, suffix: 'A' | 'B', target: PlanCostInput): boolean {
  const name = sp.get(`name${suffix}`);
  const priceRaw = sp.get(`price${suffix}`);
  if (!name && !priceRaw) return false;
  if (name) target.label = name;
  if (priceRaw !== null && priceRaw !== '' && Number.isFinite(Number(priceRaw))) {
    target.initialPrice = Number(priceRaw);
  }
  const cur = sp.get(`currency${suffix}`);
  if (cur && ['元', 'USD', 'HKD'].includes(cur)) target.currency = cur;
  const per = sp.get(`period${suffix}`) as BillingPeriod | null;
  if (per && periods.includes(per)) {
    target.period = per;
    target.supportsSingleMonth = per === '月';
  }
  const single = sp.get(`single${suffix}`);
  if (single === '1' || single === 'true') target.supportsSingleMonth = true;
  else if (single === '0' || single === 'false') target.supportsSingleMonth = false;
  const quotaRaw = sp.get(`quota${suffix}`);
  if (quotaRaw !== null && quotaRaw !== '' && Number.isFinite(Number(quotaRaw))) {
    target.quotaGb = Number(quotaRaw);
  }
  const reset = sp.get(`reset${suffix}`);
  if (reset === '0' || reset === 'false') target.recurringReset = false;
  else if (reset === '1' || reset === 'true') target.recurringReset = true;
  const mult = sp.get(`mult${suffix}`);
  if (mult !== null && mult !== '' && Number.isFinite(Number(mult))) target.multiplier = Number(mult);
  const useGb = sp.get(`use${suffix}`);
  if (useGb !== null && useGb !== '' && Number.isFinite(Number(useGb))) target.expectedMonthlyGb = Number(useGb);
  const months = sp.get(`months${suffix}`);
  if (months !== null && months !== '' && Number.isFinite(Number(months))) target.expectedMonths = Number(months);
  const rowId = sp.get(`planRowId${suffix}`);
  if (rowId !== null) target.planRowId = rowId;
  return true;
}

async function copyShareUrl() {
  if (typeof window === 'undefined') return;
  const sp = new URLSearchParams();
  sp.set('nameA', planA.label);
  if (planA.initialPrice !== null) sp.set('priceA', String(planA.initialPrice));
  sp.set('currencyA', planA.currency);
  sp.set('periodA', planA.period);
  if (planA.quotaGb !== null) sp.set('quotaA', String(planA.quotaGb));
  sp.set('resetA', planA.recurringReset ? '1' : '0');
  if (planA.multiplier !== null) sp.set('multA', String(planA.multiplier));
  if (planA.expectedMonths !== null) sp.set('monthsA', String(planA.expectedMonths));
  const shareUrl = `${window.location.origin}${window.location.pathname}?${sp.toString()}`;
  try {
    await navigator.clipboard.writeText(shareUrl);
    copiedHint.value = '已复制本地参数链接';
    setTimeout(() => { copiedHint.value = ''; }, 2400);
  } catch {
    copiedHint.value = '请在浏览器地址栏复制参数链接';
  }
}

onMounted(() => {
  if (typeof window === 'undefined') return;
  const sp = new URLSearchParams(window.location.search);
  const loadedA = applyQueryPlan(sp, 'A', planA);
  const loadedB = applyQueryPlan(sp, 'B', planB);
  if (loadedA || loadedB) {
    const names = [loadedA ? `方案 A「${planA.label}」` : '', loadedB ? `方案 B「${planB.label}」` : ''].filter(Boolean).join(' 与 ');
    prefillNotice.value = `已从报价库/品牌档案自动代入 ${names}，请结合自身预计月用量、节点倍率与使用月数复核（仅本地运算，不上传）。`;
  }
});

function fmt(val: number | null, suffix = '') {
  if (val === null || Number.isNaN(val)) return '—（不可计算/不适用）';
  return `${val}${suffix}`;
}
</script>

<template>
  <div class="rr-panel">
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
      <h2 style="margin: 0; border: none; padding: 0;">专线与套餐费用试算（不附主观打分）</h2>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="rr-btn" @click="loadAnnualVsVolumeSample">示例：轻量B版 vs 永久总量</button>
        <button type="button" class="rr-btn" @click="loadMonthlyVsAnnualSample">示例：仅用4个月的年付 vs 月付</button>
        <button type="button" class="rr-btn" @click="copyShareUrl">{{ copiedHint || '复制试算参数链接' }}</button>
        <button type="button" class="rr-btn" @click="clearAll">清空数值</button>
      </div>
    </div>

    <div v-if="prefillNotice" class="rr-panel rr-panel--notice" role="status" style="margin: 0 0 16px; padding: 10px 14px; font-size: 13.5px;">
      {{ prefillNotice }}
    </div>

    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 18px;">
      <!-- Plan A -->
      <fieldset style="border: 1px solid #BDBDBD; padding: 14px; margin: 0;">
        <legend style="font-family: var(--rr-font-heading); font-weight: 800; padding: 0 6px;">方案 A 参数</legend>
        <div class="rr-form-grid">
          <div class="rr-field">
            <label for="a-label">方案名称</label>
            <input id="a-label" v-model="planA.label" type="text" />
          </div>
          <div class="rr-field">
            <label for="a-price">实际首付金额</label>
            <input id="a-price" v-model.number="planA.initialPrice" type="number" step="0.01" placeholder="未知请留空" />
          </div>
          <div class="rr-field">
            <label for="a-currency">币种单位</label>
            <select id="a-currency" v-model="planA.currency">
              <option value="元">元（人民币）</option>
              <option value="USD">USD（美元）</option>
              <option value="HKD">HKD（港元）</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="a-period">付款周期</label>
            <select id="a-period" v-model="planA.period">
              <option v-for="p in periods" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="a-quota">套餐流量额度（GB）</label>
            <input id="a-quota" v-model.number="planA.quotaGb" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label for="a-reset">刷新规则</label>
            <select id="a-reset" v-model="planA.recurringReset">
              <option :value="true">按周期刷新（如每月重置）</option>
              <option :value="false">一次性总量（不按月刷新）</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="a-mult">常用节点倍率</label>
            <input id="a-mult" v-model.number="planA.multiplier" type="number" step="0.1" />
          </div>
          <div class="rr-field">
            <label for="a-use">预计月均用量（GB）</label>
            <input id="a-use" v-model.number="planA.expectedMonthlyGb" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label for="a-months">预计实际使用月数</label>
            <input id="a-months" v-model.number="planA.expectedMonths" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label>
              <input v-model="planA.alreadyBilled" type="checkbox" />
              上方预计用量已是乘过倍率后的计费量
            </label>
          </div>
        </div>
      </fieldset>

      <!-- Plan B -->
      <fieldset style="border: 1px solid #BDBDBD; padding: 14px; margin: 0;">
        <legend style="font-family: var(--rr-font-heading); font-weight: 800; padding: 0 6px;">方案 B 参数</legend>
        <div class="rr-form-grid">
          <div class="rr-field">
            <label for="b-label">方案名称</label>
            <input id="b-label" v-model="planB.label" type="text" />
          </div>
          <div class="rr-field">
            <label for="b-price">实际首付金额</label>
            <input id="b-price" v-model.number="planB.initialPrice" type="number" step="0.01" placeholder="未知请留空" />
          </div>
          <div class="rr-field">
            <label for="b-currency">币种单位</label>
            <select id="b-currency" v-model="planB.currency">
              <option value="元">元（人民币）</option>
              <option value="USD">USD（美元）</option>
              <option value="HKD">HKD（港元）</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="b-period">付款周期</label>
            <select id="b-period" v-model="planB.period">
              <option v-for="p in periods" :key="p" :value="p">{{ p }}</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="b-quota">套餐流量额度（GB）</label>
            <input id="b-quota" v-model.number="planB.quotaGb" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label for="b-reset">刷新规则</label>
            <select id="b-reset" v-model="planB.recurringReset">
              <option :value="true">按周期刷新（如每月重置）</option>
              <option :value="false">一次性总量（不按月刷新）</option>
            </select>
          </div>
          <div class="rr-field">
            <label for="b-mult">常用节点倍率</label>
            <input id="b-mult" v-model.number="planB.multiplier" type="number" step="0.1" />
          </div>
          <div class="rr-field">
            <label for="b-use">预计月均用量（GB）</label>
            <input id="b-use" v-model.number="planB.expectedMonthlyGb" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label for="b-months">预计实际使用月数</label>
            <input id="b-months" v-model.number="planB.expectedMonths" type="number" step="1" />
          </div>
          <div class="rr-field">
            <label>
              <input v-model="planB.alreadyBilled" type="checkbox" />
              上方预计用量已是乘过倍率后的计费量
            </label>
          </div>
        </div>
      </fieldset>
    </div>

    <!-- Output Comparison Table -->
    <div style="margin-top: 20px;">
      <h3 style="margin-top: 0;">核算对比结果</h3>
      <div class="rr-table-scroll">
        <table class="rr-route-table" style="font-size: 14.5px;">
          <thead>
            <tr>
              <th scope="col">核算指标</th>
              <th scope="col">{{ comparison.planA.label }}</th>
              <th scope="col" style="text-align: left;">{{ comparison.planB.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row" style="font-size: 14.5px;">实际首付</th>
              <td>{{ fmt(comparison.planA.actualInitialPayment, ' ' + comparison.planA.currency) }}</td>
              <td style="text-align: left;">{{ fmt(comparison.planB.actualInitialPayment, ' ' + comparison.planB.currency) }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">同周期折算月均</th>
              <td>{{ fmt(comparison.planA.monthlyEquivalent, ' ' + comparison.planA.currency + '/月') }}</td>
              <td style="text-align: left;">{{ fmt(comparison.planB.monthlyEquivalent, ' ' + comparison.planB.currency + '/月') }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">具备单月付款资格</th>
              <td>{{ comparison.planA.monthlyEligible ? '是（可按单月结算）' : '否（不计入月付榜）' }}</td>
              <td style="text-align: left;">{{ comparison.planB.monthlyEligible ? '是（可按单月结算）' : '否（不计入月付榜）' }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">预计周期计费流量</th>
              <td>{{ fmt(comparison.planA.billedTrafficGb, ' GB') }}</td>
              <td style="text-align: left;">{{ fmt(comparison.planB.billedTrafficGb, ' GB') }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">折算可用实际流量</th>
              <td>{{ fmt(comparison.planA.effectiveUsableGb, ' GB') }}</td>
              <td style="text-align: left;">{{ fmt(comparison.planB.effectiveUsableGb, ' GB') }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">预计使用期总支出</th>
              <td>{{ fmt(comparison.planA.estimatedTotalCost, ' ' + comparison.planA.currency) }}</td>
              <td style="text-align: left;">{{ fmt(comparison.planB.estimatedTotalCost, ' ' + comparison.planB.currency) }}</td>
            </tr>
            <tr>
              <th scope="row" style="font-size: 14.5px;">预计未用额度 / 超额</th>
              <td>
                <span v-if="comparison.planA.willExceedQuota === true" style="color: #950421; font-weight: 700;">预计超额（需额外购买或升档）</span>
                <span v-else>{{ fmt(comparison.planA.unusedQuotaGb, ' GB 剩余') }}</span>
              </td>
              <td style="text-align: left;">
                <span v-if="comparison.planB.willExceedQuota === true" style="color: #950421; font-weight: 700;">预计超额（需额外购买或升档）</span>
                <span v-else>{{ fmt(comparison.planB.unusedQuotaGb, ' GB 剩余') }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="rr-panel rr-panel--notice" style="margin-top: 14px; font-size: 14.5px;">
        <div v-if="comparison.comparable">
          <strong>两方案预计支出差额（方案 B - 方案 A）：</strong>
          <code>{{ comparison.costDifference }} {{ comparison.planA.currency }}</code>
          <span v-if="(comparison.costDifference || 0) > 0">（在当前预计使用月数内，方案 B 预计多支出 {{ comparison.costDifference }} {{ comparison.planA.currency }}）</span>
          <span v-else-if="(comparison.costDifference || 0) < 0">（在当前预计使用月数内，方案 B 预计少支出 {{ Math.abs(comparison.costDifference || 0) }} {{ comparison.planA.currency }}）</span>
          <span v-else>（两方案预计支出持平）</span>
        </div>
        <div v-else style="color: #950421;">
          <strong>不适用差额比较：</strong>{{ comparison.incomparableReason }}
        </div>
        <ul v-if="comparison.planA.errors.length || comparison.planB.errors.length || comparison.planA.warnings.length || comparison.planB.warnings.length" style="margin: 8px 0 0; padding-left: 18px;">
          <li v-for="e in comparison.planA.errors" :key="'ae'+e" style="color: #950421;">方案 A 错误：{{ e }}</li>
          <li v-for="e in comparison.planB.errors" :key="'be'+e" style="color: #950421;">方案 B 错误：{{ e }}</li>
          <li v-for="w in comparison.planA.warnings" :key="'aw'+w">方案 A 提示：{{ w }}</li>
          <li v-for="w in comparison.planB.warnings" :key="'bw'+w">方案 B 提示：{{ w }}</li>
        </ul>
        <div style="margin-top: 8px; font-size: 13px; color: #555;">
          声明：缺乏真实性能与晚高峰实测样本时，本计算器严格只核算价格与流量边界，不对专线质量或性价比输出主观评分。
        </div>
      </div>
    </div>

    <!-- Module C: Traffic Multiplier -->
    <section id="multiplier" style="margin-top: 28px; padding-top: 22px; border-top: 1.5px solid #101010;">
      <h3 style="margin-top: 0;">模块 C｜节点流量倍率换算（防二次相乘与零倍率除零保护）</h3>
      <p style="font-size: 14px; color: #444;">
        核心公式：<code>计费流量 = 实际传输流量 × 节点倍率</code>。若输入数据本身已是后台面板导出的「已计费流量」，请勾选下方选项，系统将保持计费量不变，防止重复乘倍率。
      </p>
      <div class="rr-form-grid">
        <div class="rr-field">
          <label for="m-gb">输入流量数值（GB）</label>
          <input id="m-gb" v-model.number="multTraffic" type="number" step="0.1" />
        </div>
        <div class="rr-field">
          <label for="m-rate">节点倍率（例如 0、0.5、1、2、3）</label>
          <input id="m-rate" v-model.number="multRate" type="number" step="0.1" />
        </div>
        <div class="rr-field" style="justify-content: center;">
          <label>
            <input v-model="multAlreadyBilled" type="checkbox" />
            输入值已为计费流量（禁止二次乘倍率）
          </label>
        </div>
      </div>
      <div class="rr-panel rr-panel--tinted" style="margin-top: 12px; font-size: 14.5px;">
        <div><strong>计费流量：</strong><code>{{ fmt(multResult.billedGb, ' GB') }}</code></div>
        <div><strong>对应实际传输流量：</strong><code>{{ fmt(multResult.actualEquivalentGb, ' GB') }}</code></div>
        <div style="margin-top: 6px; color: #444;">{{ multResult.note }}</div>
      </div>
    </section>
  </div>
</template>
