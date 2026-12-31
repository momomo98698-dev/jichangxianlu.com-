---
title: 客户端大全（28 款代理客户端与六大平台索引）
seoTitle: 机场代理客户端大全｜Windows、macOS、Android、iOS、Linux与OpenWrt指南
h1: 机场代理客户端大全（28 款客户端与六大系统入口）
category: 常设频道 · 01
grade: A
datePublished: '2026-12-27'
dateModified: '2026-12-31'
confirmedOn: '2026-12-09'
testStatus: 官方入口已核验（具体安装包与实机运行待按版本复核）
answerId: ANS-CHANNEL-CLIENTS-V50
schemaType: CollectionPage
wide: true
description: 覆盖 Windows、macOS、Android、iOS/iPadOS、Linux 与路由器 OpenWrt 六大系统，整理 Clash 生态、Mihomo、sing-box、Xray 与官方商店等 28 款独立客户端档案。
breadcrumbs:
  - { name: 首页, path: '/' }
  - { name: 客户端大全, path: '/clients/' }
faq:
  - q: 下载了开源代理客户端（如 Clash Verge Rev 或 v2rayN）就可以直接上网吗？
    a: 不可以。第三方通用客户端只负责本地代理规则、内核调度与连接管理，本身不包含任何网络节点或机场订阅；软件授权与机场节点服务属于两个独立实体。
  - q: 支持某个协议（如 VLESS 或 Hysteria 2）就一定兼容所有机场订阅吗？
    a: 不一定。除了客户端与内核版本支持该协议外，还必须同时确认机场套餐是否提供第三方标准订阅格式（Clash YAML、sing-box JSON 或节点 URI）以及是否限制客户端版本。
---

本频道汇总覆盖六大操作系统的 <strong>28 款主流代理客户端独立档案（官方入口核验基准日 2026-12-09）</strong>，严格区分<strong>客户端 GUI 软件</strong>、<strong>代理核心内核（Mihomo / sing-box / Xray）</strong>、<strong>传输协议</strong>与<strong>机场节点服务</strong>四类实体。本站仅链接合法官方代码仓库或官方应用商店入口，绝不提供来历不明的镜像站、破解汉化整合包或共享苹果账号。

## 六大操作系统快速入口

| 操作系统平台 | 重点整理软件与内核方向 | 安装前核对重点 | 入口 |
| --- | --- | --- | --- |
| <strong>Windows</strong> | Clash Verge Rev、v2rayN、FlClash、Clash Nyanpasu、Hiddify、Karing、Clash Mi、Clash Party | 区分 x64/ARM64、数字签名、系统代理与 TUN 权限，避免混淆已停维旧客户端 | <a href="/clients/windows/">进入 Windows 专题 &gt;</a> |
| <strong>macOS</strong> | Clash Verge Rev、Surge Mac、sing-box for macOS、FlClash、Clash Nyanpasu、v2rayN | 区分 Apple Silicon（arm64）与 Intel（x86_64），保持 Gatekeeper 安全校验 | <a href="/clients/macos/">进入 macOS 专题 &gt;</a> |
| <strong>Android</strong> | v2rayNG、FlClash、Clash Meta for Android、NekoBox、sing-box for Android、Hiddify、Karing | 核对 Android 版本、CPU ABI（arm64-v8a）与官方包名签名，拒装不明 APK | <a href="/clients/android/">进入 Android 专题 &gt;</a> |
| <strong>iOS / iPadOS</strong> | Shadowrocket、Stash、Quantumult X、Surge 5、sing-box for iOS、Streisand、Potatso、OneClick | 核对 App Store 商店地区、付费/内购说明与系统版本，拒用共享账号 | <a href="/clients/ios/">进入 iOS 专题 &gt;</a> |
| <strong>Linux</strong> | v2rayA、sing-box for Desktop、Clash Verge Rev、v2rayN、FlClash、Hiddify | 区分桌面版与无头服务端、发行版包格式（DEB/RPM/AppImage）与权限 | <a href="/clients/linux/">进入 Linux 专题 &gt;</a> |
| <strong>路由器与 OpenWrt</strong> | OpenClash、PassWall2、Nikki、HomeProxy | 核对固件版本、CPU 架构、firewall4（nftables）、剩余闪存与配置备份回滚 | <a href="/clients/openwrt/">进入 OpenWrt 专题 &gt;</a> |

<ClientExplorer />

## 四层解耦模型：GUI 外壳、代理内核、传输协议与订阅格式

大量连接失败、导入报错与“换了一个软件依然连不上”的排障困境，根源在于把完全独立的四个技术层级混为一谈。只有把这四层拆开逐一核对，才能快速定位问题究竟卡在本地软件、配置文件还是远端节点：

1. <strong>第一层：GUI 客户端外壳</strong>。它是你直接点击和操作的图形界面，负责托管订阅链接、切换代理模式、编辑覆写规则、控制开机自启与查看脱敏日志，例如桌面端的 <a href="/clients/clash-verge-rev/">Clash Verge Rev</a>、<a href="/clients/v2rayn/">v2rayN</a>、<a href="/clients/flclash/">FlClash</a>、移动端的 <a href="/clients/v2rayng/">v2rayNG</a> 与 iOS 端的 <a href="/clients/stash/">Stash</a>。很多跨平台 GUI 本身并不亲自完成底层数据包加解密，而是通过进程通信调度第二层的代理内核。
2. <strong>第二层：底层代理核心内核</strong>。真正负责解析路由规则、处理 DNS 分流与建立跨境加密隧道的引擎，当前主要有三条主线：<strong>Mihomo</strong>（延续 Clash Meta 规则语法与代理组生态，广泛内置于 Clash 系桌面端及路由器组件）、<strong>sing-box</strong>（统一多协议与轻量架构的通用代理平台，适配官方客户端、Hiddify、Karing 以及 OpenWrt 的 HomeProxy）与 <strong>Xray</strong>（在 VLESS、XTLS 与 Reality 等传输组合上沉淀深厚，常见于 v2rayN 与 v2rayNG）。即使两款软件界面截然不同，只要底层调用同版本内核，其协议兼容边界基本一致；反之，同一款壳子若未同步升级内核，就可能无法解析新协议字段。
3. <strong>第三层：传输协议与加密封装</strong>。包括 Shadowsocks、VMess、VLESS、Trojan、Hysteria 2、TUIC 等，负责认证方式、握手开销、TCP 或基于 QUIC 的 UDP 传输机制。协议是否可用取决于“机场节点端已部署”与“本地客户端内核已实现”同时成立，缺一不可。
4. <strong>第四层：订阅下发格式</strong>。即便协议与内核完全匹配，如果机场仅下发传统节点 URI 列表或私有客户端配置，而你的客户端期待标准 Clash YAML 或 sing-box JSON 结构，依然会在导入阶段报错或丢失分流策略组。选客户端前先看清机场实际提供的订阅格式，比盲目追新更稳妥。

## 系统代理与 TUN 虚拟网卡的权限边界与排障差异

在同一台桌面或移动设备上，流量进入代理内核主要依赖<strong>系统代理（System Proxy）</strong>与<strong>TUN 虚拟网卡</strong>两种接管机制，二者在权限要求、接管范围与排障路径上差异极大：

- <strong>系统代理的工作方式与局限</strong>：本质上是在操作系统网络设置中写入本地 HTTP 或 SOCKS5 监听地址（例如本地回环端口），不需要管理员或 Root 提权，对系统路由表改动极小。绝大多数浏览器和遵循系统环境变量的常规应用会自动走代理，但许多终端命令行工具、游戏客户端、容器服务以及硬编码直连的桌面程序会直接忽略系统代理，导致“浏览器能访问、命令行却超时”的割裂现象。此外，若软件异常闪退且未清理系统代理开关，系统可能残留失效代理端口，造成全机网页无法打开，此时手动关闭系统网络设置中的代理开关即可立即恢复。
- <strong>TUN 虚拟网卡的能力与风险</strong>：TUN 会在操作系统中注册一张三层虚拟网卡并接管默认路由与 DNS 查询（常配合虚拟地址映射或重定向机制），能够把绝大多数基于 TCP、UDP 与 QUIC 的应用流量统一收拢到代理内核，因此在 Windows 需启用服务模式或管理员权限，在 macOS 需授权系统网络扩展，在 Linux 涉及 <code>CAP_NET_ADMIN</code> 能力，在 Android 与 iOS 则分别依托系统原生 VPN 接口。相应地，TUN 的排障复杂度更高：一旦分流规则把本地局域网段、打印机、企业内网 VPN 或 Docker 网桥误吞进代理，就会触发路由回环、内网失联或 DNS 泄漏。
- <strong>标准化隔离排障顺序</strong>：遇到全机断网或局域网异常时，不要急着重装软件或反复切换节点，应按固定顺序收敛变量——第一步立即关闭 TUN 虚拟网卡；第二步核对操作系统系统代理是否已彻底复位；第三步在直连状态下测试普通国内域名与本地 DNS 解析是否正常；第四步仅开启单一系统代理验证浏览器链路，并结合代理核心日志判断究竟是规则分流错位还是节点握手超时。

## 跨平台配置迁移原则与安全下载校验流程

很多用户同时使用笔记本、手机与软路由，习惯把某台电脑上调通的整份配置文件直接复制到另一台设备，结果频繁遭遇启动崩溃或内存溢出。跨平台迁移必须坚持<strong>配置与宿主环境解耦</strong>：

1. <strong>保留订阅与规则源，剥离宿主硬编码参数</strong>：不要直接跨系统搬运包含本地监听端口、特定网卡名、绝对文件路径或桌面端专用 TUN 栈参数的完整配置文件；正确做法是只迁移订阅地址、通用分流规则集引用以及精简后的自定义覆写规则（Mixin / Override），让每台设备的客户端自行生成适配当前系统的入站与 TUN 参数。
2. <strong>尊重移动端与路由器的硬资源上限</strong>：iOS 系统的网络扩展进程存在严格内存上限，盲目堆叠几十万条超长明文域名规则极易触发扩展频繁闪退；路由器与 OpenWrt 环境则受限于闪存空间、内存与防火墙版本（特别是 <code>firewall4</code> / <code>nftables</code> 与旧版 <code>iptables</code> 的差异），部署或升级前务必导出当前可用配置备份，确保随时可以一键回滚。
3. <strong>四步安全下载与完整性校验流程</strong>：第一，只通过本频道各客户端档案页核验过的官方 GitHub Releases 或官方应用商店获取安装包，绝不从搜索引擎广告位、网盘转载或所谓“免配置中文整合包”下载；第二，下载前核对发布者仓库归属与版本号，确认与本机 CPU 架构（如 <code>x64</code>、<code>arm64</code>、<code>arm64-v8a</code>）一一对应；第三，对桌面开源安装包核验发布页提供的 SHA-256 校验值与系统代码签名，保留 macOS Gatekeeper 与 Windows 安全校验提示，切勿为了安装不明来源程序而全局关闭系统防护；第四，iOS 付费客户端只通过本人合规账号在官方商店购买，严禁登录来历不明的共享 Apple ID，以免引发设备被远端锁定或云端同步数据泄露。

## 选择客户端前的核对清单与技术联动

1. <strong>先查订阅格式再定生态</strong>：机场以 Clash YAML 规则组为主时，优先评估内置 Mihomo 内核的 <a href="/clients/clash-verge-rev/">Clash Verge Rev</a>、<a href="/clients/flclash/">FlClash</a>、<a href="/clients/clash-mi/">Clash Mi</a> 或 <a href="/clients/stash/">Stash</a>；若以标准节点 URI 或 sing-box JSON 为主，可重点查看 <a href="/clients/v2rayn/">v2rayN</a>、<a href="/clients/v2rayng/">v2rayNG</a>、<a href="/clients/hiddify/">Hiddify</a>、<a href="/clients/karing/">Karing</a> 与官方 <a href="/clients/sing-box-android/">sing-box</a> 系列。
2. <strong>牢记软件兼容不等于线路质量保证</strong>：升级客户端或更换核心可以修复协议不支持、DNS 泄漏或规则死循环，但绝无法突破跨境物理带宽上限或消除晚高峰拥塞。
3. <strong>相关技术与排障延伸入口</strong>：理解协议层级与选型依据请参阅 <a href="/topics/protocols/">线路协议术语分类</a> 与 <a href="/articles/choose-protocol/">线路协议选型指南</a>；遇到节点导入报错或测速超时请转至 <a href="/topics/timeout/">节点超时排障流程</a> 与 <a href="/software/">软件与实用教程频道</a>；厘清第三方客户端与传统商业 VPN 的边界请阅读 <a href="/topics/vpn/">VPN 与机场代理区别</a>。
