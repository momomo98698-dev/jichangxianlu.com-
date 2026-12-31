<script setup lang="ts">
import { reactive, computed, ref } from 'vue';
import { evaluateRouteEvidence, type RouteEvidenceInput } from '@lib/domain';

const defaultForm = (): RouteEvidenceInput => ({
  routeClaim: '',
  planName: '',
  isp: '',
  region: '',
  entryInfo: '',
  transportDesc: '',
  multiplier: '',
  speedLimit: '',
  timeWindow: '',
  evidenceSource: 'merchant_only',
  statusHistory: 'unknown',
});

const form = reactive<RouteEvidenceInput>(defaultForm());
const exportedText = ref('');

const evaluation = computed(() => evaluateRouteEvidence(form));

function loadSample() {
  Object.assign(form, {
    routeClaim: '全 IPLC 专线',
    planName: '轻量B版（99元/年，69GB/月）',
    isp: '中国电信家庭宽带',
    region: '香港 / 日本 / 新加坡',
    entryInfo: '资料未单列具体国内入口城市',
    transportDesc: '商家页面标注全 IPLC、单节点标称峰值 2.5 Gbps，未附第三方路由与授权实测',
    multiplier: '全节点 1 倍计费（资料记录）',
    speedLimit: '页面标注晚高峰不限速（未实测）',
    timeWindow: '未执行晚高峰对照测试',
    evidenceSource: 'merchant_only',
    statusHistory: 'unknown',
  } satisfies RouteEvidenceInput);
  exportedText.value = '';
}

function resetForm() {
  Object.assign(form, defaultForm());
  exportedText.value = '';
}

function exportDesensitized() {
  const payload = {
    tool: 'jichangxianlu-route-evidence-checklist',
    version: '5.0',
    exportedOn: new Date().toISOString().slice(0, 10),
    privacyNotice: '本导出已脱敏，不含订阅链接、账号或密码。',
    input: { ...form },
    verdicts: evaluation.value.items,
    summaryNote: evaluation.value.summaryNote,
  };
  exportedText.value = JSON.stringify(payload, null, 2);
  if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
    const blob = new Blob([exportedText.value], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'route-evidence-checklist.json';
    a.click();
    URL.revokeObjectURL(url);
  }
}

function badgeClass(verdict: string) {
  if (verdict === '有来源') return 'rr-badge rr-badge--accent';
  if (verdict === '来源冲突' || verdict === '仅商家声明') return 'rr-badge rr-badge--warn';
  return 'rr-badge rr-badge--muted';
}
</script>

<template>
  <section class="rr-panel" aria-labelledby="tool-check-heading">
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 16px;">
      <h2 id="tool-check-heading" style="margin: 0; border: none; padding: 0;">在线线路证据核对器（本地运行，不上传任何资料）</h2>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="rr-btn" @click="loadSample">载入资料示例</button>
        <button type="button" class="rr-btn" @click="resetForm">清空表单</button>
        <button type="button" class="rr-btn rr-btn--primary" @click="exportDesensitized">导出脱敏核对 JSON</button>
      </div>
    </div>

    <div class="rr-form-grid">
      <div class="rr-field">
        <label for="ev-claim">线路宣传类型（直连/中转/IEPL/IPLC/BGP）</label>
        <input id="ev-claim" v-model="form.routeClaim" type="text" placeholder="例如：全 IEPL / 公网中转 / BGP 入口" />
      </div>
      <div class="rr-field">
        <label for="ev-plan">适用套餐名称</label>
        <input id="ev-plan" v-model="form.planName" type="text" placeholder="例如：基础月付版 / 轻量B版" />
      </div>
      <div class="rr-field">
        <label for="ev-isp">本地运营商与宽带类型</label>
        <input id="ev-isp" v-model="form.isp" type="text" placeholder="例如：电信家宽 / 联通 / 移动" />
      </div>
      <div class="rr-field">
        <label for="ev-region">目标节点地区</label>
        <input id="ev-region" v-model="form.region" type="text" placeholder="例如：香港、日本、新加坡、美国" />
      </div>
      <div class="rr-field">
        <label for="ev-entry">入口信息（如有）</label>
        <input id="ev-entry" v-model="form.entryInfo" type="text" placeholder="例如：深港入口 / 沪日入口 / 未注明" />
      </div>
      <div class="rr-field">
        <label for="ev-transport">传输区段说明</label>
        <input id="ev-transport" v-model="form.transportDesc" type="text" placeholder="注明是否仅覆盖核心跨境段或全节点适用" />
      </div>
      <div class="rr-field">
        <label for="ev-mult">流量倍率规则</label>
        <input id="ev-mult" v-model="form.multiplier" type="text" placeholder="例如：1x / 专线节点 2x / 未知" />
      </div>
      <div class="rr-field">
        <label for="ev-speed">速率限制与峰值口径</label>
        <input id="ev-speed" v-model="form.speedLimit" type="text" placeholder="例如：限速 200Mbps / 标称不限速" />
      </div>
      <div class="rr-field">
        <label for="ev-window">适用时段与观测窗口</label>
        <input id="ev-window" v-model="form.timeWindow" type="text" placeholder="例如：晚高峰 20:00-23:00 / 未测试" />
      </div>
      <div class="rr-field">
        <label for="ev-source">当前证据来源等级</label>
        <select id="ev-source" v-model="form.evidenceSource">
          <option value="none">无外部可核查来源</option>
          <option value="merchant_only">仅商家宣传页面或工单声明</option>
          <option value="public_doc">有公开条款原文或技术文档佐证</option>
          <option value="authorized_test">具备明确授权与条件的实测样本</option>
          <option value="conflict">不同页面或历史快照存在描述冲突</option>
        </select>
      </div>
      <div class="rr-field">
        <label for="ev-history">历史与当前状态一致性</label>
        <select id="ev-history" v-model="form.statusHistory">
          <option value="unknown">未知（无历史快照对照）</option>
          <option value="unchanged">核对期内口径一致</option>
          <option value="changed">存在历史变更或前后不一致</option>
        </select>
      </div>
    </div>

    <div style="margin-top: 22px;">
      <h3 style="margin-top: 0;">逐项核对结果</h3>
      <div class="rr-table-scroll">
        <table class="rr-route-table" style="font-size: 14.5px;">
          <thead>
            <tr>
              <th scope="col" style="width: 24%;">核对维度</th>
              <th scope="col" style="width: 18%;">当前状态</th>
              <th scope="col">判定依据与后续核验建议</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in evaluation.items" :key="item.field">
              <th scope="row" style="font-size: 15px;">{{ item.field }}</th>
              <td><span :class="badgeClass(item.verdict)">{{ item.verdict }}</span></td>
              <td style="text-align: left;">{{ item.detail }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="rr-panel rr-panel--notice" style="margin-top: 14px; font-size: 14px;">
        <strong>口径说明：</strong>{{ evaluation.summaryNote }}
      </p>
      <div v-if="exportedText" style="margin-top: 12px;">
        <label for="ev-export-preview" style="font-size: 13px; font-weight: 700;">已生成的脱敏导出内容预览：</label>
        <pre id="ev-export-preview" style="max-height: 220px; overflow: auto;">{{ exportedText }}</pre>
      </div>
    </div>
  </section>
</template>
