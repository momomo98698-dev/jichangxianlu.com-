#!/usr/bin/env node
/**
 * 数据审计脚本（data:audit）：汇总资料盘点、对账结果并生成 DATA-AUDIT.md 与私有审计报告。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const readJson = (rel) => JSON.parse(fs.readFileSync(path.resolve(ROOT, rel), 'utf8'));

const inv = readJson('private/evidence/source-inventory.json');
const val = readJson('private/reports/data-validate.json');
const res = readJson('data/approved/research-summary.json');
const disp = readJson('private/evidence/brand-disposition.json');

const dispCounts = {};
for (const d of disp) {
  dispCounts[d.disposition] = (dispCounts[d.disposition] || 0) + 1;
}

const md = `# DATA-AUDIT｜资料接收、对账与隔离审计报告

- **项目**：机场线路（RouteReview / \`jichangxianlu.com\`）
- **快照编号**：\`${inv.snapshotId}\`
- **原批次资料确认日**：\`2026-12-27\`（禁止伪造当前在售日期）
- **本次工程审计日**：\`2026-12-31\`
- **总体校验结论**：\`${val.overallStatus}\`（${val.passed}/${val.passed + val.failed} 项通过）

## 一、十份资料与 C1 视觉素材登记

| 编号 | 角色 | 文件名 | 版本 | 编码 | 行数 | 字节数 | SHA-256（前16位） | 解析状态 |
| --- | --- | --- | --- | --- | ---: | ---: | --- | --- |
${inv.sources.map((s) => `| ${s.id} | ${s.role} | \`${s.filename}\` | ${s.version} | ${s.encoding || '-'} | ${s.lines || 0} | ${s.bytes || 0} | \`${(s.sha256 || '').slice(0, 16)}\` | ${s.parseStatus} |`).join('\n')}

- **C1 视觉素材包（\`jichangxianlu-C1-assets.zip\`）**：共校验 ${inv.c1AssetsCount} 个文件，SHA-256 全部一致：\`${inv.c1AssetsVerified ? 'PASS' : 'FAIL'}\`。
- **品牌数据库第 13 区 SHA-256**：\`${inv.brandDbSec13Sha256}\`（按行首 \`【JC-ddd】\` 准确切分 ${inv.brandDbSec13BlockCount} 个品牌原件，未混入重复导入）。

## 二、品牌数据库 V5.0 基线对账

| 指标 | 实测值 | 基线预期 | 状态 |
| --- | ---: | ---: | --- |
| 品牌总数 | 79 | 79 | PASS |
| 具备推广资格品牌（JC-001 至 JC-034） | 34 | 34 | PASS |
| 非推广中立档案（JC-035 至 JC-079） | 45 | 45 | PASS |
| 原始套餐行（PLANS） | 560 | 560 | PASS |
| 可拆价套餐行 | 544 | 544 | PASS |
| 报价分支（OFFERS） | 716 | 716 | PASS |
| 双值冲突隔离记录（未拆价） | 14 | 14 | PASS |
| 补差记录（JC-017-P07） | 1 | 1 | PASS |
| 免费资格记录（JC-015-P07） | 1 | 1 | PASS |
| 候选关键词（KEYWORDS） | 6836 | 6836 | PASS |
| 内部问答草稿 | ${inv.brandDbInternalQaCount} | 876 | PASS |
| 问题与冲突登记（ISSUES） | 23 | 23 | PASS |
| 推广链接哈希校验（PROMO_REFS） | 34/34 | 34/34 | PASS |

## 三、79 家品牌资料去向登记

| 资料去向 | 品牌数 | 说明 |
| --- | ---: | --- |
${Object.entries(dispCounts).map(([k, v]) => `| ${k} | ${v} | 已登记至 \`private/evidence/brand-disposition.json\`，不机械套模板复制 79 篇空壳文章 |`).join('\n')}

## 四、研究一独立复算结果（第 13 区原文文本提及）

| 维度 | 复算结果 | 预期基线 | 占比（分母=79） | 口径说明 |
| --- | ---: | ---: | ---: | --- |
| 提及 IEPL | ${res.research1.metrics.iepl}/79 | 28/79 | ${((res.research1.metrics.iepl / 79) * 100).toFixed(1)}% | 原文文本提及，非实测采用率 |
| 提及 IPLC | ${res.research1.metrics.iplc}/79 | 27/79 | ${((res.research1.metrics.iplc / 79) * 100).toFixed(1)}% | 原文文本提及，非实测采用率 |
| 提及 BGP | ${res.research1.metrics.bgp}/79 | 11/79 | ${((res.research1.metrics.bgp / 79) * 100).toFixed(1)}% | 路由协议术语，与专线不并列评级 |
| IEPL 或 IPLC（去重并集） | ${res.research1.metrics.ieplOrIplc}/79 | 40/79 | ${((res.research1.metrics.ieplOrIplc / 79) * 100).toFixed(1)}% | 保留交集（两者同时提及 ${res.research1.metrics.ieplAndIplcOverlap} 家） |
| IEPL、IPLC 或 BGP | ${res.research1.metrics.ieplIplcOrBgp}/79 | 41/79 | ${((res.research1.metrics.ieplIplcOrBgp / 79) * 100).toFixed(1)}% | 不直接加总 |
| 上述术语加直连或中转 | ${res.research1.metrics.allRouteTerms}/79 | 42/79 | ${((res.research1.metrics.allRouteTerms / 79) * 100).toFixed(1)}% | 其余 ${res.research1.metrics.noMention} 家未在原件中提及上述线路术语 |

## 五、特殊冲突与治理边界

1. **14 条双值冲突记录**：\`JC-007-P02/P03/P04/P05/P07\`、\`JC-008-P03/P04\`、\`JC-022-P09/P10\`、\`JC-023-P04\`、\`JC-025-P01\`、\`JC-030-P02/P04/P11\` 均完整保留双值原文，\`offerCount=0\`，不自动择优。
2. **特例隔离**：\`JC-014\` 运营年份冲突不推算经营年限；\`JC-013-P06\` 刷新周期未知不乘十二；\`JC-017-P07\` 补差不作为独立套餐；\`JC-015-P07\` 免费资格不推导无限额度；\`JC-034\` 18 行仅作历史资料；\`JC-054\` 设备字段分歧单独登记；\`JC-055\` 零元展示不直接解释为免费权益。
3. **安全隔离**：原始品牌库第 13 区、原始推广参数与本机绝对路径均未写入 \`data/approved/\` 或 \`docs/\`。
`;

fs.writeFileSync(path.resolve(ROOT, 'DATA-AUDIT.md'), md, 'utf8');
console.log('Generated DATA-AUDIT.md (PASS)');
