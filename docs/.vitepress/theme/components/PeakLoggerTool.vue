<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { computePeakStats, type PeakSampleRecord } from '@lib/domain';

const records = ref<PeakSampleRecord[]>([]);
const importError = ref('');

const draft = reactive({
  isp: '中国电信',
  region: '香港',
  timeWindow: 'peak' as 'peak' | 'off_peak',
  status: 'success' as 'success' | 'fail' | 'not_executed',
  latencyMs: 42 as number | null,
  jitterMs: 3.5 as number | null,
  lossPct: 0 as number | null,
  throughputMbps: 120 as number | null,
});

function addRecord() {
  importError.value = '';
  const id = `REC-${Date.now().toString(36)}-${records.value.length + 1}`;
  records.value.push({
    id,
    isp: draft.isp.trim() || '未知运营商',
    region: draft.region.trim() || '未知地区',
    timeWindow: draft.timeWindow,
    timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
    status: draft.status,
    latencyMs: draft.status === 'success' ? draft.latencyMs : null,
    jitterMs: draft.status === 'success' ? draft.jitterMs : null,
    lossPct: draft.status === 'success' ? draft.lossPct : null,
    throughputMbps: draft.status === 'success' ? draft.throughputMbps : null,
  });
}

function loadIsolatedExample() {
  importError.value = '';
  records.value = [
    { id: 'EX-01', isp: '示例运营商', region: '示例节点A', timeWindow: 'peak', timestamp: '2026-12-30 21:00', status: 'success', latencyMs: 48, jitterMs: 4.1, lossPct: 0, throughputMbps: 95 },
    { id: 'EX-02', isp: '示例运营商', region: '示例节点A', timeWindow: 'peak', timestamp: '2026-12-30 21:15', status: 'success', latencyMs: 56, jitterMs: 6.2, lossPct: 0.5, throughputMbps: 82 },
    { id: 'EX-03', isp: '示例运营商', region: '示例节点A', timeWindow: 'peak', timestamp: '2026-12-30 21:30', status: 'fail', latencyMs: null, jitterMs: null, lossPct: 100, throughputMbps: null },
    { id: 'EX-04', isp: '示例运营商', region: '示例节点A', timeWindow: 'peak', timestamp: '2026-12-30 21:45', status: 'not_executed', latencyMs: null, jitterMs: null, lossPct: null, throughputMbps: null },
    { id: 'EX-05', isp: '示例运营商', region: '示例节点A', timeWindow: 'off_peak', timestamp: '2026-12-30 10:00', status: 'success', latencyMs: 36, jitterMs: 1.8, lossPct: 0, throughputMbps: 168 },
  ];
}

function clearRecords() {
  records.value = [];
  importError.value = '';
}

function handleFileUpload(e: Event) {
  importError.value = '';
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const text = String(reader.result || '');
      if (/sub=|token=|password=|ss:\/\/|vmess:\/\/|vless:\/\/|trojan:\/\//i.test(text)) {
        importError.value = '安全拦截：检测到疑似订阅链接、令牌或节点凭据，严禁导入！请先脱敏后再录入。';
        return;
      }
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        importError.value = 'JSON 格式需为记录数组。';
        return;
      }
      records.value = parsed.map((r: any, idx: number) => ({
        id: String(r.id || `IMP-${idx + 1}`),
        isp: String(r.isp || '未知运营商'),
        region: String(r.region || '未知地区'),
        timeWindow: r.timeWindow === 'off_peak' ? 'off_peak' : 'peak',
        timestamp: String(r.timestamp || '2026-12-31 00:00'),
        status: r.status === 'fail' ? 'fail' : r.status === 'not_executed' ? 'not_executed' : 'success',
        latencyMs: typeof r.latencyMs === 'number' ? r.latencyMs : null,
        jitterMs: typeof r.jitterMs === 'number' ? r.jitterMs : null,
        lossPct: typeof r.lossPct === 'number' ? r.lossPct : null,
        throughputMbps: typeof r.throughputMbps === 'number' ? r.throughputMbps : null,
      }));
    } catch {
      importError.value = '文件解析失败，请确认上传的是合法 JSON 样本文件。';
    }
  };
  reader.readAsText(file, 'utf-8');
}

const groupedStats = computed(() => {
  const map = new Map<string, PeakSampleRecord[]>();
  for (const r of records.value) {
    const key = `${r.isp}｜${r.region}｜${r.timeWindow === 'peak' ? '晚高峰' : '非高峰'}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(r);
  }
  return [...map.entries()].map(([groupKey, list]) => ({
    groupKey,
    stats: computePeakStats(list),
  }));
});

function exportJson() {
  const blob = new Blob([JSON.stringify(records.value, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'peak-log-records.json';
  a.click();
  URL.revokeObjectURL(url);
}

function exportCsv() {
  const headers = ['id', 'isp', 'region', 'timeWindow', 'timestamp', 'status', 'latencyMs', 'jitterMs', 'lossPct', 'throughputMbps'];
  const rows = records.value.map((r) => headers.map((h) => (r as any)[h] ?? '').join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'peak-log-records.csv';
  a.click();
  URL.revokeObjectURL(url);
}
</script>

<template>
  <section class="rr-panel" aria-labelledby="peak-tool-heading">
    <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;">
      <h2 id="peak-tool-heading" style="margin: 0; border: none; padding: 0;">本地晚高峰对照记录器（纯本地计算，零网络探测）</h2>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button type="button" class="rr-btn" @click="loadIsolatedExample">载入隔离演示样本</button>
        <button type="button" class="rr-btn" @click="clearRecords">清空记录</button>
        <button type="button" class="rr-btn" :disabled="records.length === 0" @click="exportCsv">导出 CSV</button>
        <button type="button" class="rr-btn rr-btn--primary" :disabled="records.length === 0" @click="exportJson">导出 JSON</button>
      </div>
    </div>

    <p style="font-size: 13.5px; color: #555; margin-top: 0;">
      隐私边界：本工具仅在浏览器本地整理你手动输入或上传的脱敏记录，绝不自动向第三方节点发包，严禁输入订阅链接、账号或密码。成功率按 <code>成功次数 ÷ 有效执行次数（成功+失败）</code> 计算，未执行单列；有效执行为 0 时显示 <code>null</code>。
    </p>

    <div class="rr-form-grid">
      <div class="rr-field">
        <label for="pk-isp">本地运营商</label>
        <input id="pk-isp" v-model="draft.isp" type="text" />
      </div>
      <div class="rr-field">
        <label for="pk-region">节点地区 / 标签（脱敏）</label>
        <input id="pk-region" v-model="draft.region" type="text" />
      </div>
      <div class="rr-field">
        <label for="pk-win">时段分组</label>
        <select id="pk-win" v-model="draft.timeWindow">
          <option value="peak">晚高峰（20:00–23:00）</option>
          <option value="off_peak">非高峰（日间基准）</option>
        </select>
      </div>
      <div class="rr-field">
        <label for="pk-status">本次执行状态</label>
        <select id="pk-status" v-model="draft.status">
          <option value="success">成功</option>
          <option value="fail">失败（计入分母）</option>
          <option value="not_executed">未执行（单独列示，不计入分母）</option>
        </select>
      </div>
      <div class="rr-field">
        <label for="pk-lat">延迟（ms）</label>
        <input id="pk-lat" v-model.number="draft.latencyMs" type="number" step="0.1" :disabled="draft.status !== 'success'" />
      </div>
      <div class="rr-field">
        <label for="pk-jit">抖动（ms）</label>
        <input id="pk-jit" v-model.number="draft.jitterMs" type="number" step="0.1" :disabled="draft.status !== 'success'" />
      </div>
      <div class="rr-field">
        <label for="pk-loss">丢包率（%）</label>
        <input id="pk-loss" v-model.number="draft.lossPct" type="number" step="0.1" :disabled="draft.status !== 'success'" />
      </div>
      <div class="rr-field">
        <label for="pk-tp">吞吐速率（Mbps）</label>
        <input id="pk-tp" v-model.number="draft.throughputMbps" type="number" step="0.1" :disabled="draft.status !== 'success'" />
      </div>
    </div>

    <div style="margin-top: 14px; display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <button type="button" class="rr-btn rr-btn--primary" @click="addRecord">添加一条记录</button>
      <label style="font-size: 13.5px;">
        或导入授权脱敏 JSON：
        <input type="file" accept=".json,application/json" @change="handleFileUpload" />
      </label>
    </div>

    <p v-if="importError" style="color: #950421; font-weight: 600; margin-top: 10px;">{{ importError }}</p>

    <div style="margin-top: 20px;">
      <h3 style="margin-top: 0;">同条件分组统计</h3>
      <p v-if="groupedStats.length === 0" style="color: #666; font-size: 14.5px;">
        当前无已录入样本（公开状态：未测试）。可点击上方「添加一条记录」或「载入隔离演示样本」验证分组与成功率算法。
      </p>
      <div v-else class="rr-table-scroll">
        <table class="rr-route-table" style="font-size: 14px;">
          <thead>
            <tr>
              <th scope="col">同条件分组</th>
              <th scope="col">计划</th>
              <th scope="col">成功</th>
              <th scope="col">失败</th>
              <th scope="col">未执行</th>
              <th scope="col">成功率</th>
              <th scope="col">延迟中位数</th>
              <th scope="col">吞吐中位数</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in groupedStats" :key="g.groupKey">
              <th scope="row" style="font-size: 14px;">{{ g.groupKey }}</th>
              <td>{{ g.stats.planned }}</td>
              <td>{{ g.stats.success }}</td>
              <td>{{ g.stats.fail }}</td>
              <td>{{ g.stats.notExecuted }}</td>
              <td>{{ g.stats.successRatePct === null ? 'null' : g.stats.successRatePct + '%' }}</td>
              <td>{{ g.stats.medianLatencyMs === null ? '—' : g.stats.medianLatencyMs + ' ms' }}</td>
              <td>{{ g.stats.medianThroughputMbps === null ? '—' : g.stats.medianThroughputMbps + ' Mbps' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
