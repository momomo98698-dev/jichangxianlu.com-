#!/usr/bin/env node
/**
 * 使用 sharp 为全站重点落地页批量生成定制 1200x630 C1.0 简白编辑部风格 OG 分享图：
 * - 背景 #FFFFFF、黑墨标题 #101010、深红强调 #950421、细灰线 #BDBDBD
 * - 右侧合成裁剪后的真实深红光纤主视觉（docs/public/images/fiber.png）
 * - 输出至 docs/public/images/og/*.png，并校验每一张图片严格为 1200x630 PNG
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'docs/public/images/og');
const FIBER_PATH = path.resolve(ROOT, 'docs/public/images/fiber.png');
fs.mkdirSync(OUT_DIR, { recursive: true });

export const OG_SPECS = [
  { file: 'default.png', badge: '独立线路研究平台', line1: '机场线路 · RouteReview', line2: '看懂线路差异，选对适合自己的机场', sub: '直连 / 公网中转 / IEPL / IPLC / BGP 证据与成本核验' },
  { file: 'home.png', badge: '主编专题 · C1.0', line1: '专线，值得多花钱吗？', line2: '机场线路评测与消费决策指南', sub: 'jichangxianlu.com · 客观证据、费用精算与 79 品牌中立档案' },
  { file: 'guide-airport-lines.png', badge: 'S++ 万字核心支柱', line1: '机场线路怎么选？', line2: '直连、中转、IEPL、IPLC 与 BGP', sub: '15 章 23,000+ 汉字完整框架 · 涵盖晚高峰、倍率与证据核验' },
  { file: 'prices.png', badge: '核心决策枢纽 · 核价库', line1: '套餐价格与实际支出核对', line2: '79 品牌 / 560 套餐 / 716 报价', sub: '区分真实单月资格与年付折算，强制隔离 16 条冲突与非标项' },
  { file: 'methodology.png', badge: '核心方法论', line1: '评测方法与证据分级规范', line2: '可复算公式与零造假红线', sub: '六档证据状态、三态成功率分母与商业零干预铁律' },
  { file: 'research-route-mentions.png', badge: '原创数据集研究 · Dataset', line1: '79 家品牌线路术语分布', line2: '第 13 区独立复算与报价反例', sub: 'IEPL 28 / IPLC 27 / BGP 11 / 并集 40-42（实测均标未测试）' },
  { file: 'brands.png', badge: '常设频道 02 · 品牌库', line1: '79 家机场品牌中立档案', line2: '逐行可展开 560 条原始套餐', sub: '34 推广资料组 + 45 非推广中立组（严格零导流隔离）' },
  { file: 'brands-guangsuyun.png', badge: '品牌主档 · JC-001', line1: '光速云套餐与条款核对', line2: '轻量 B 版 99元/年 · 永久 C 版', sub: '明确披露 AMM 优惠排除规则与真实首付边界（实测：未测试）' },
  { file: 'brands-conflicts.png', badge: '品牌治理 · 透明披露', line1: '14 条双值冲突与 9 项特例', line2: '拒绝自动择低价或高额度', sub: '完整公示 16 条零报价隔离行与下单前 6 步客服结算页核对法' },
  { file: 'clients.png', badge: '常设频道 01 · 客户端', line1: '机场代理客户端大全', line2: '28 款独立档案与六大系统', sub: 'Windows / macOS / Android / iOS / Linux / OpenWrt 官方核验' },
  { file: 'free.png', badge: '常设频道 03 · 开源免费', line1: '免费资源与网络诊断工具', line2: '48 项开源与公共服务清单', sub: '严格区分长期免费、有限额度与试用，附官方域名与复核基准日' },
  { file: 'software.png', badge: '常设频道 04 · 教程库', line1: '软件与实用教程大全', line2: '50 项 SW 原编号排障任务', sub: 'Chrome DevTools 瀑布流定位、日志脱敏与可逆回退验收框架' },
  { file: 'ai.png', badge: '常设频道 05 · 研究辅助', line1: 'AI 工具与研究笔记整理', line2: '45 项官方入口与隐私边界', sub: '聚焦文档摘要、脱敏清洗与跨语种对照，绝不承诺线路永久解锁' },
  { file: 'tools.png', badge: '纯本地原创工具箱', line1: '线路核对与成本计算工具', line2: '零隐私上传 · 无脚本可读', sub: '线路证据核对表 / 专线价值计算器 / 流量倍率 / 晚高峰记录器' },
  { file: 'tools-check.png', badge: '原创工具 A · 证据核验', line1: '线路证据核对表', line2: '11 字段拆解专线宣传范围', sub: '输出六档客观证据状态，不以缺证直接定性商家造假' },
  { file: 'tools-cost.png', badge: '原创工具 B / C · 费用精算', line1: '专线价值计算器与倍率', line2: '真实首付、折算与扣量换算', sub: '防已计费流量二次乘倍率、防跨币种错减、零倍率防除零' },
  { file: 'tools-peak-log.png', badge: '原创工具 D · 晚高峰复测', line1: '晚高峰测试记录器', line2: '同条件白天与晚高峰对照', sub: '三态成功率（成功/失败/未执行单列），主动拦截高敏订阅凭据' },
  { file: 'article-latency-vs-speed.png', badge: '研究文章 01', line1: '低延迟就一定更快吗？', line2: '延迟、BDP 与真实吞吐拆解', sub: '结合 IETF RFC 9293/5681/8290 解析空载 Ping 与体感落差' },
  { file: 'article-annual-vs-volume.png', badge: '研究文章 02', line1: '年付与总量包，怎么算？', line2: '首付、有效期与闲置额度核算', sub: '按预计使用月数与节点倍率定量比较两类方案真实总支出' },
  { file: 'article-choose-protocol.png', badge: '研究文章 03', line1: '线路协议，应该怎么选？', line2: '兼容、加密开销与传输效率', sub: '结合 RFC 9000/8446 对比 VLESS、Trojan、SS 与 Hysteria 2' },
  { file: 'topic-iepl-vs-iplc.png', badge: '高意图专题 · 专线辨析', line1: 'IEPL 与 IPLC 有什么区别？', line2: 'L2 以太网 vs L1 物理电路', sub: '拆解超售机制、79 家提及分布与 7 项核验清单' },
  { file: 'topic-direct-vs-relay.png', badge: '高意图专题 · 架构对比', line1: '直连和中转机场哪个好？', line2: '入口跳数、晚高峰与成本边界', sub: '详解劣质中转晚高峰反不如优质直连的 5 大反例与选型决策树' },
  { file: 'topic-isp-guide.png', badge: '高意图专题 · 运营商选型', line1: '电信、联通、移动怎么选线？', line2: '国际出口特征与同网就近匹配', sub: '涵盖 163/CN2、4837/9929、CMI 与校园网/蜂窝 8 步自查清单' },
  { file: 'topic-node-regions.png', badge: '高意图专题 · 地区选型', line1: '港日新台美节点怎么选？', line2: '光纤时延底线、海缆与用途边界', sub: '剖析目标服务 CDN 就近性防折返跑、地区倍率与动态风控' },
  { file: 'topic-dedicated.png', badge: '核心专题 · XL03', line1: '专线机场价值与溢价核验', line2: '识别全程专线与局部中转边界', sub: '拒绝把线路名词当质量结论，按适用套餐与覆盖区段逐项核证' },
  { file: 'topic-peak.png', badge: '核心专题 · XL18', line1: '晚高峰测速与白天对照规范', line2: '20:00–23:00 配对采样模板', sub: '固定运营商与目标源，用 P50/P95 与三态成功率评估真实承压' },
  { file: 'topic-is-dedicated-worth-it.png', badge: 'P1 战略专题 · 决策边界', line1: '专线机场值得买吗？', line2: '溢价边界与 79 家报价反例', sub: '拆解何时值得多花钱、何时不必买专线，附不建议购买清单' },
  { file: 'topic-peak-congestion-causes.png', badge: 'P1 战略专题 · 拥塞诊断', line1: '机场晚高峰为什么卡？', line2: '六大拥塞成因与逐层排查', sub: '从本地缓存膨胀到国际出口排队与超售重传，6 步定位瓶颈层' },
  { file: 'topic-dedicated-vs-regular.png', badge: 'P1 战略专题 · 架构对比', line1: '专线与普通线路有什么区别？', line2: '六维结构与证据边界全对比', sub: '厘清公网直连/中转与私有 IEPL/IPLC 过境机制及 4 类混淆话术' },
  { file: 'topic-plan-value-guide.png', badge: 'P1 战略专题 · 成本精算', line1: '机场套餐性价比怎么算？', line2: '扣减倍率、闲置与 716 报价', sub: '建立单 GB 有效成本模型，识别低月均假性价比与冲突陷阱' },
  { file: 'topic-monthly-vs-annual.png', badge: 'P1 战略专题 · 周期决策', line1: '月付机场与年付机场怎么选？', line2: '按使用月数核算盈亏与风险', sub: '量化首付现金流锁定、线路变更风险与单月先测分阶策略' },
  { file: 'topic-route-verification.png', badge: 'P1 战略专题 · 自查核验', line1: '机场线路怎么判断与测试？', line2: '入口解析、跳数与物理时延', sub: '6 步自有环境合法自查路径，用客观证据替代主观宣传标签' },
  { file: 'brands-jilianyun.png', badge: '品牌主档 · JC-007', line1: '极连云套餐与冲突核对档案', line2: '8 档条款与 5 条双值冲突隔离', sub: '逐条披露卡片与详情分歧、限时 96 元年付边界与下单复核法' },
  { file: 'brands-huanqiuti.png', badge: '品牌主档 · JC-030', line1: '环球梯套餐与反向冲突核对', line2: '全档报价与 3 条额度双值剖析', sub: '拆解双向不对称图文分歧、单次重置费与非冲突档位精算口径' },
  { file: 'brands-sogoyun.png', badge: '品牌主档 · JC-022', line1: 'SOGO云不限时与双重冲突核对', line2: '全库唯一价格+额度双重冲突', sub: '透视不限时总量包阶梯、手动重置条款与高风险档位隔离规则' },
  { file: 'brands-ermaoyun.png', badge: '品牌主档 · JC-014', line1: '二猫云 IEPL 月付条款核对', line2: '四档 30 天刷新与年份特例说明', sub: '拆解 20–160 元月付单 GB 梯度，透明披露 2023/2022 年份并存' },
];

function escXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildOverlaySvg(spec) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect x="0" y="0" width="1200" height="630" fill="#FFFFFF" />
  <rect x="0" y="0" width="1200" height="10" fill="#950421" />
  <rect x="852" y="0" width="348" height="630" fill="#180408" />

  <!-- Top brand row -->
  <g transform="translate(64, 52)">
    <path d="M4 34 C14 10, 38 10, 48 34" fill="none" stroke="#101010" stroke-width="5" stroke-linecap="round" />
    <circle cx="48" cy="34" r="4.5" fill="#950421" />
    <text x="64" y="25" font-family="Songti SC, Noto Serif SC, PingFang SC, serif" font-size="26" font-weight="700" fill="#101010">机场线路</text>
    <text x="64" y="47" font-family="PingFang SC, Helvetica Neue, sans-serif" font-size="16" font-weight="500" fill="#555555">RouteReview · jichangxianlu.com</text>
  </g>

  <!-- Hairline divider -->
  <line x1="64" y1="126" x2="808" y2="126" stroke="#BDBDBD" stroke-width="1.5" />

  <!-- Crimson editorial badge -->
  <rect x="64" y="160" width="8" height="30" fill="#950421" />
  <text x="86" y="183" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="22" font-weight="700" fill="#950421">${escXml(spec.badge)}</text>

  <!-- Main editorial title -->
  <text x="64" y="276" font-family="Songti SC, Noto Serif SC, PingFang SC, serif" font-size="54" font-weight="700" fill="#101010">${escXml(spec.line1)}</text>
  <text x="64" y="352" font-family="Songti SC, Noto Serif SC, PingFang SC, serif" font-size="40" font-weight="700" fill="#2A2A2A">${escXml(spec.line2)}</text>

  <!-- Subtitle -->
  <text x="64" y="432" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="23" font-weight="400" fill="#4A4A4A">${escXml(spec.sub)}</text>

  <!-- Bottom rule and editorial metadata -->
  <line x1="64" y1="534" x2="808" y2="534" stroke="#BDBDBD" stroke-width="1.5" />
  <text x="64" y="576" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="19" font-weight="500" fill="#555555">独立网络代理线路研究 · 证据核对与成本核算（与航空机场无关）</text>
</svg>`);
}

async function main() {
  // Prepare crisp 348x630 right-panel fiber photo from existing C1 fiber.png
  const fiberPanel = await sharp(FIBER_PATH)
    .resize(348, 630, { fit: 'cover', position: 'center' })
    .modulate({ brightness: 0.92, saturation: 1.05 })
    .toBuffer();

  // Subtle crimson left border on the fiber panel
  const accentEdge = await sharp({
    create: { width: 4, height: 630, channels: 4, background: { r: 149, g: 4, b: 33, alpha: 1 } },
  }).png().toBuffer();

  const generated = [];
  for (const spec of OG_SPECS) {
    const outPath = path.join(OUT_DIR, spec.file);
    const svgBuf = buildOverlaySvg(spec);
    await sharp(svgBuf)
      .composite([
        { input: fiberPanel, left: 852, top: 0 },
        { input: accentEdge, left: 852, top: 0 },
      ])
      .png({ compressionLevel: 9, palette: true, quality: 90, effort: 9 })
      .toFile(outPath);

    const meta = await sharp(outPath).metadata();
    if (meta.width !== 1200 || meta.height !== 630) {
      throw new Error(`Invalid OG dimensions for ${spec.file}: ${meta.width}x${meta.height}`);
    }
    generated.push({ file: `docs/public/images/og/${spec.file}`, width: meta.width, height: meta.height });
  }

  console.log(JSON.stringify({ status: 'PASS', count: generated.length, sample: generated.slice(0, 5) }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
