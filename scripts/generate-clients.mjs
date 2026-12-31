#!/usr/bin/env node
/**
 * 依据 data/approved/clients.json 生成：
 * 1. 六大平台专题入口（/clients/windows/, /macos/, /android/, /ios/, /linux/, /openwrt/）
 * 2. 全部 28 份独立客户端规范详情页（/clients/<clientId>/）
 * 3. 全站 HTML 网站地图（/sitemap/）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const clients = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'data/approved/clients.json'), 'utf8'));
const topics = JSON.parse(fs.readFileSync(path.resolve(ROOT, 'data/approved/topics.json'), 'utf8'));

function writeMd(relPath, content) {
  const full = path.resolve(ROOT, 'docs', relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

const PLATFORMS = [
  {
    id: 'windows',
    title: 'Windows 机场代理客户端大全与选型指南',
    name: 'Windows',
    focus: '区分 x64/ARM64 架构、数字签名、系统代理与 TUN 虚拟网卡权限，避免误把已停止维护的旧 Clash for Windows 当成 Clash Verge Rev。',
    steps: '1. 在系统设置中确认 Windows 10/11 版本与 CPU 架构（x64 或 ARM64）；2. 仅从对应开源项目的官方 Releases 页面获取安装包并核对校验值；3. 首次运行先采用「系统代理」验证本地规则，需要接管非代理感知应用（如终端或游戏客户端）时再按需评估 TUN 模式与管理员服务权限；4. 若出现断网，先关闭系统代理与 TUN 开关并核查 Windows 代理设置是否已清空。',
    pitfalls: '常见排查重点包括：安全软件误拦截内核二进制文件、同时开启多个代理工具导致本地端口冲突、以及未关闭系统代理直接退出导致浏览器无法直连。',
  },
  {
    id: 'macos',
    title: 'macOS 机场代理客户端大全与选型指南',
    name: 'macOS',
    focus: '区分 Apple Silicon（arm64）与 Intel（x86_64）及 Universal 安装包，尊重 macOS Gatekeeper 安全机制与网络扩展授权。',
    steps: '1. 点击左上角「关于本机」确认芯片架构与 macOS 主版本；2. 优先下载对应架构的官方 DMG/PKG 安装包或 App Store 官方正版；3. 授权系统代理或 Network Extension 时，明确核对开发者签名，不随意运行来历不明的提权脚本；4. 异常时在「系统设置 > 网络 > 代理」检查并关闭残留 HTTP/SOCKS 代理配置即可回退。',
    pitfalls: '部分终端工具（curl、git、brew）不自动读取 macOS 系统代理设置，需要显式设置环境变量或启用合规的增强/TUN 接管。',
  },
  {
    id: 'android',
    title: 'Android 机场代理客户端大全与选型指南',
    name: 'Android',
    focus: '核对 Android 系统版本、CPU ABI（arm64-v8a / armeabi-v7a）、官方包名签名与系统 VPNService 权限，严禁安装不明来源 APK。',
    steps: '1. 确认手机处理器架构（绝大多数现代安卓设备为 arm64-v8a）；2. 从 GitHub 官方 Releases、F-Droid 或 Google Play 官方开发者页面获取应用；3. 授权系统级 VPN 通道后，关闭系统激进省电策略对后台连接的误杀；4. 排障或回退时直接断开客户端连接并在系统「设置 > 网络与互联网 > VPN」移除无效配置。',
    pitfalls: '安卓系统同一时刻通常只允许一个应用占用系统 VPN 通道；同时开启两个代理客户端会互相顶掉连接。',
  },
  {
    id: 'ios',
    title: 'iOS / iPadOS 机场代理客户端大全与选型指南',
    name: 'iOS / iPadOS',
    focus: '仅通过 Apple App Store 官方页面核对软件开发者、商店地区、一次性买断或内购条款及最低系统版本，严禁使用来历不明的共享 Apple ID 或未知企业证书。',
    steps: '1. 核对目标客户端在当前合法 App Store 地区的上架状态与开发者名称；2. 确认机场提供的订阅格式（Clash YAML、Surge 配置或标准节点 URI）与所选 iOS 客户端匹配；3. 首次连接时仅允许生成本机 VPN 描述文件，按需选择规则分流模式；4. 回退时在 iOS「设置 > 通用 > VPN 与设备管理」关闭或删除对应配置即可。',
    pitfalls: 'iOS 后台内存对代理扩展进程（Network Extension）存在严格上限，过大的分流规则集容易触发内存溢出断连，建议精简规则并核对客户端版本说明。',
  },
  {
    id: 'linux',
    title: 'Linux 机场代理客户端大全与选型指南',
    name: 'Linux',
    focus: '区分桌面图形环境（DEB/RPM/AppImage）与无头服务器/守护进程（systemd），核对发行版依赖库与网络命名空间权限。',
    steps: '1. 执行 `uname -m` 与 `/etc/os-release` 确认架构与发行版；2. 桌面环境优先按官方发布的 DEB/RPM 或 AppImage 安装，服务器或网关环境评估 sing-box/Mihomo/v2rayA 守护进程；3. 使用 TUN 模式时核查 `tun` 内核模块与 `CAP_NET_ADMIN` 权限边界；4. 回退时停止对应 systemd 服务并恢复原路由表与 `/etc/resolv.conf` DNS 配置。',
    pitfalls: '不要把适用于某一发行版的安装脚本机械套用到所有 Linux 系统，更不要在不了解路由影响的前提下直接覆盖远程 SSH 服务器的默认网关。',
  },
  {
    id: 'openwrt',
    title: '路由器与 OpenWrt 代理客户端大全与兼容指南',
    name: 'OpenWrt / 软路由',
    focus: '安装前必须逐项核对 OpenWrt 固件主版本、CPU 架构、firewall4（nftables）与 firewall3（iptables）差异、可用闪存与内存空间，并提前完整备份配置。',
    steps: '1. 在 LuCI 或终端备份当前完整配置压缩包，并留好直连网线回退方案；2. 核对固件版本（如 23.05/24.10）、包管理器（opkg 或 apk）及 CPU 架构；3. 明确区分传统插件（OpenClash / PassWall2）与面向 nftables/sing-box 的轻量方案（Nikki / HomeProxy），避免同时启用多套透明代理互相抢占防火墙规则；4. 故障时立即停用插件服务并恢复备份配置，切勿盲目执行未知远程一键脚本。',
    pitfalls: '透明代理在 DNS 劫持与分流环路上极易影响局域网内全部设备，变更前务必保留单机直连排查路径，并在受控测试设备上先验证。',
  },
];

for (const plat of PLATFORMS) {
  const platClients = clients.filter((c) => c.platforms.includes(plat.id));
  const md = `---
title: ${plat.title}
seoTitle: ${plat.title}｜机场线路
h1: ${plat.title}
category: 客户端大全 · ${plat.name}
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（按实际设备与版本复核）
answerId: ANS-CLIENT-PLAT-${plat.id.toUpperCase()}-V50
schemaType: CollectionPage
wide: true
description: 汇总适用于 ${plat.name} 系统的 ${platClients.length} 款主流代理客户端档案，涵盖官方来源核对、架构与权限前提、操作步骤、排障思路与安全回退方法。
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
  - { name: ${plat.name}, path: '/clients/${plat.id}/' }
faq:
  - q: 在 ${plat.name} 上选择客户端时，最容易忽略的前提是什么？
    a: ${plat.focus}
  - q: 配置 ${plat.name} 客户端后出现断网或无法访问局域网，怎样安全回退？
    a: 优先关闭客户端内的代理或 TUN 接管开关，确认系统网络代理与 DNS 已恢复默认，必要时彻底退出客户端或恢复修改前的配置备份。
---

本页汇总授权客户端知识库中适用于 <strong>${plat.name}</strong> 的全部 <strong>${platClients.length} 款</strong>独立客户端档案。所有客户端均为独立软件实体，安装前请先确认你的设备架构、系统版本以及机场提供的配置格式。

## 一、${plat.name} 平台核对重点

${plat.focus}

## 二、适用客户端目录

<ClientExplorer platform-filter="${plat.id}" />

## 三、标准安装核对、验收与回退步骤

${plat.steps}

## 四、常见故障与排查边界

${plat.pitfalls}

延伸阅读：<a href="/clients/">返回全平台 28 款客户端索引</a>｜<a href="/topics/timeout/">节点超时排障流程</a>｜<a href="/articles/choose-protocol/">线路协议选型指南</a>｜<a href="/software/">软件与实用教程频道</a>。
`;
  writeMd(`clients/${plat.id}/index.md`, md);
}

// Generate all 28 dedicated client pages
function sanitizeBareUrlsInText(str) {
  return String(str || '').replace(/(https?:\/\/[^\s，。；！？、（）]+)([，。；！？、（）])/g, ' $1 $2').replace(/\s+/g, ' ').trim();
}

for (const c of clients) {
  const faqYaml = (c.qa || [])
    .map((item) => {
      const q = sanitizeBareUrlsInText(item.q).replace(/'/g, "''");
      const a = sanitizeBareUrlsInText(item.a).replace(/'/g, "''");
      return `  - q: '${q}'\n    a: '${a}'`;
    })
    .join('\n');

  const platLinks = (c.platforms || [])
    .map((pid) => {
      const found = PLATFORMS.find((p) => p.id === pid);
      return found ? `<a href="/clients/${found.id}/">${found.name} 平台指南</a>` : '';
    })
    .filter(Boolean)
    .join('｜');

  const descSafe = (c.description || c.answerFirst).replace(/'/g, "''");
  const titleSafe = (c.seoTitle || `${c.name} 客户端档案与使用指南`).replace(/'/g, "''");
  const h1Safe = (c.h1 || `${c.name} 客户端详解与核对指南`).replace(/'/g, "''");

  const md = `---
title: '${titleSafe}'
seoTitle: '${titleSafe}'
h1: '${h1Safe}'
category: 客户端档案 · ${c.clientId}
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（具体版本与实机兼容待按环境复核）
answerId: ANS-CLIENT-${c.clientId.toUpperCase()}-V50
schemaType: SoftwareApplication
description: '${descSafe}'
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
  - { name: '${c.name.replace(/'/g, "''")}', path: '/clients/${c.clientId}/' }
${faqYaml ? `faq:\n${faqYaml}` : ''}
---

${c.answerFirst}

## 一、基础实体档案与官方来源

| 核对字段 | 当前归档信息 | 核验边界 |
| --- | --- | --- |
| 客户端标识 / 名称 | <code>${c.clientId}</code> / <strong>${c.name}</strong> | 独立客户端实体，不含任何机场节点服务 |
| 适用系统平台 | ${c.platformsRaw} | 具体最低系统版本与芯片架构以官方发行页为准 |
| 核心研究方向 | ${c.researchFocus} | 协议与订阅格式须与所用内核版本逐一对应 |
| 官方项目 / 商店入口 | ${c.officialUrl ? `[官方项目/产品入口](${c.officialUrl})` : '待官方核验'} | 本站不提供第三方镜像、破解包或共享账号 |
| 资料核查记录 | ${c.checkedNote} | 未知不等于不支持，商店隐私声明不等于独立安全审计 |

## 二、核心功能事实与兼容限制

${c.facts}

在实际将 <strong>${c.name}</strong> 与机场线路搭配使用时，必须同步核实四个独立条件：

1. **订阅与配置格式**：核对机场是否提供标准 Clash YAML、sing-box JSON 或通用节点 URI，单一协议支持不等于特定机场套餐一定兼容。
2. **内核与协议对齐**：客户端图形界面与底层代理内核（如 Mihomo、sing-box、Xray）可能独立升级，排查连接异常时需同时记录界面版本与内核版本。
3. **系统权限与网络接管**：区分应用级系统代理与系统级 TUN / VPN 虚拟网卡模式，按最小权限原则启用。
4. **平台分布入口**：${platLinks || '<a href="/clients/">查看全部六大系统入口</a>'}。

## 三、标准核对、成功标志与安全回退

1. **安装前准备**：从上方官方来源确认发布者、目标系统架构与校验值；若从旧客户端迁移，先备份现有本地配置文件。
2. **最小导入验证**：导入经核实的脱敏配置或测试节点后，先开启基础规则模式观察本地日志与分流命中情况，确认国内常规站点仍走直连、代理目标按规则转发。
3. **成功标志**：客户端日志无证书或端口冲突报错、目标测试请求状态正常且未破坏局域网访问。
4. **故障排查与回退**：如遇节点超时或全部断网，按 <a href="/topics/timeout/">节点超时排障流程</a> 逐步定位 DNS、系统时间、本地代理端口与内核版本；需要立即恢复网络时，关闭代理/TUN 开关并确认操作系统网络代理已清空即可回退。

延伸阅读：<a href="/clients/">返回客户端大全（28 款）</a>｜<a href="/articles/choose-protocol/">线路协议选型指南</a>｜<a href="/topics/protocols/">线路协议术语分类</a>｜<a href="/software/">软件与实用教程频道</a>。
`;
  writeMd(`clients/${c.clientId}/index.md`, md);
}

// Generate HTML Sitemap page (/sitemap/)
const g1 = topics.filter((t) => t.group === '线路选购');
const g2 = topics.filter((t) => t.group === '场景选购');
const g3 = topics.filter((t) => t.group === '线路技术');

const sitemapMd = `---
title: 全站 HTML 网站地图
seoTitle: 网站地图｜机场线路（jichangxianlu.com）全站目录索引
h1: 全站 HTML 网站地图
category: 站点索引
datePublished: '2026-12-27'
dateModified: '2026-12-31'
toc: false
wide: true
description: 机场线路（jichangxianlu.com）全部公开规范页面的结构化目录，涵盖核心支柱、研究文章、24 个专题、五大独立频道、四款原创工具与站点治理说明。
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 网站地图, path: '/sitemap/' }
---

本页列出机场线路（<code>jichangxianlu.com</code>）全部已建设并获准公开的规范 URL，同时提供自动生成的 <a href="/sitemap.xml">XML Sitemap（/sitemap.xml）</a> 供搜索引擎索引校验。

## 一、核心首页、支柱指南与研究报告

- <a href="/">首页｜机场线路（直连、中转与专线机场评测及选购指南）</a>
- <a href="/guides/airport-lines/">核心支柱（S++）｜机场线路怎么选？直连、中转、IEPL、IPLC、BGP与晚高峰网络表现完整指南</a>
- <a href="/prices/">套餐价格资料与实际支出核对</a>
- <a href="/methodology/">评测方法与证据分级规范</a>
- <a href="/research/">原创研究与独立复算索引</a>
- <a href="/research/route-mentions/">研究一：79 家机场品牌资料中的线路类型与技术术语分布</a>
- <a href="/articles/latency-vs-speed/">研究文章 01｜低延迟就一定更快吗？</a>
- <a href="/articles/annual-vs-volume/">研究文章 02｜年付与总量包，怎么算？</a>
- <a href="/articles/choose-protocol/">研究文章 03｜线路协议，应该怎么选？</a>

## 二、原创核对与核算工具

- <a href="/tools/">工具箱索引</a>
- <a href="/tools/check/">A｜线路证据核对表</a>
- <a href="/tools/cost/">B / C｜专线价值计算器与流量倍率换算</a>
- <a href="/tools/peak-log/">D｜晚高峰测试记录器</a>

## 三、24 个核心专题（三大分组）

### 第一组：线路选购（8 个专题）
${g1.map((t) => `- <a href="${t.path}">${t.topicId}｜${t.name}（${t.depth} / ${t.priority}）</a>`).join('\n')}

### 第二组：场景选购（8 个专题）
${g2.map((t) => `- <a href="${t.path}">${t.topicId}｜${t.name}（${t.depth} / ${t.priority}）</a>`).join('\n')}

### 第三组：线路技术（8 个专题）
${g3.map((t) => `- <a href="${t.path}">${t.topicId}｜${t.name}（${t.depth} / ${t.priority}）</a>`).join('\n')}

## 四、五大独立常设频道与下属档案

- <a href="/clients/">01｜客户端大全（28 款代理客户端总索引）</a>
  - 平台专题：${PLATFORMS.map((p) => `<a href="/clients/${p.id}/">${p.name}</a>`).join('｜')}
  - 独立客户端详情（28 份）：${clients.map((c) => `<a href="/clients/${c.clientId}/">${c.name}</a>`).join('、')}
- <a href="/brands/">02｜机场品牌库（79 家中立资料档案）</a>
  - 重点主档：<a href="/brands/guangsuyun/">光速云（JC-001）完整资料档案</a>
- <a href="/free/">03｜免费资源与开源网络诊断工具大全（48 项）</a>
- <a href="/software/">04｜软件与实用教程大全（50 项 SW 任务）</a>
- <a href="/ai/">05｜AI 工具与研究笔记整理大全（45 项）</a>

## 五、站点说明与治理文档

- <a href="/about/">关于我们</a>｜<a href="/editorial/">写作原则</a>｜<a href="/privacy/">隐私政策</a>｜<a href="/disclosure/">商业合作与利益披露</a>｜<a href="/contact/">联系我们（@XXFF555333）</a>｜<a href="/search/">站内搜索（noindex）</a>
`;

writeMd('sitemap/index.md', sitemapMd);
console.log(`Generated 6 platform pages, ${clients.length} client detail pages, and HTML sitemap.`);
